using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using GithubExplorer.Api.Exceptions;
using GithubExplorer.Api.Models.Domain;
using GithubExplorer.Api.Models.GitHub;
using GithubExplorer.Api.Options;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace GithubExplorer.Api.Services;

/// <summary>
/// GitHub REST client.
///
/// Design notes:
/// 1. Sorting by stars: GitHub's <c>/users/{u}/repos</c> endpoint does NOT support
///    <c>sort=stars</c> — only created/updated/pushed/full_name. To honor the spec's
///    "sort by stars descending" requirement without fetching every repo, we use
///    <c>/search/repositories?q=user:{u}</c>, which DOES support star-sorted, paginated
///    results. Tradeoffs are documented in the README.
///
/// 2. Rate-limit surface: we look at both <c>X-RateLimit-Remaining</c> and the
///    <c>Retry-After</c> header (secondary limits) and raise a typed
///    <see cref="RateLimitedException"/> that carries the reset timestamp. The
///    exception handler turns that into a structured 429 with a <c>resetAt</c>
///    extension that the UI uses to render a real wait time.
///
/// 3. Caching: short-lived <see cref="IMemoryCache"/> entries (60s for users,
///    30s for repo pages) absorb refresh-spam without going stale enough to
///    matter for a profile-browsing UX. Same pattern we'd want when proxying a
///    rate-limited ERP feed.
/// </summary>
public sealed partial class GitHubService : IGitHubService
{
    // GitHub allows alphanumerics and single hyphens, max 39 chars, can't start/end with hyphen.
    [GeneratedRegex(@"^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$", RegexOptions.CultureInvariant)]
    private static partial Regex UsernameRegex();

    private readonly HttpClient _http;
    private readonly IMemoryCache _cache;
    private readonly ILogger<GitHubService> _logger;
    private readonly GitHubOptions _options;

    public GitHubService(
        HttpClient http,
        IMemoryCache cache,
        IOptions<GitHubOptions> options,
        ILogger<GitHubService> logger)
    {
        _http = http;
        _cache = cache;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<UserProfile> GetUserAsync(string username, CancellationToken cancellationToken)
    {
        var normalized = ValidateAndNormalize(username);
        var cacheKey = $"user::{normalized}";

        if (_cache.TryGetValue(cacheKey, out UserProfile? cached) && cached is not null)
        {
            _logger.LogDebug("Cache hit for user {Username}", normalized);
            return cached;
        }

        using var response = await _http.GetAsync(
            $"users/{Uri.EscapeDataString(normalized)}",
            cancellationToken);

        if (response.StatusCode == HttpStatusCode.NotFound)
        {
            throw new UserNotFoundException(normalized);
        }

        await EnsureSuccessOrThrowAsync(response, cancellationToken);

        var dto = await response.Content.ReadFromJsonAsync<GitHubUserDto>(cancellationToken)
            ?? throw new GitHubApiException("Empty user payload from GitHub.");

        var profile = dto.ToDomain();

        _cache.Set(cacheKey, profile, TimeSpan.FromSeconds(_options.UserCacheSeconds));
        return profile;
    }

    public async Task<PagedResult<Repository>> GetUserRepositoriesAsync(
        string username,
        int page,
        int perPage,
        CancellationToken cancellationToken)
    {
        var normalized = ValidateAndNormalize(username);
        page = Math.Max(page, 1);
        perPage = Math.Clamp(perPage, 1, _options.MaxPerPage);

        var cacheKey = $"repos::{normalized}::p{page}::n{perPage}";
        if (_cache.TryGetValue(cacheKey, out PagedResult<Repository>? cached) && cached is not null)
        {
            _logger.LogDebug("Cache hit for repos {Username} page={Page}", normalized, page);
            return cached;
        }

        // user:{login} fork:true → include forks alongside source repos (GitHub excludes them by default).
        // The "+" must remain literal (not URL-encoded as %2B) for the search qualifier syntax.
        var query =
            $"search/repositories" +
            $"?q={Uri.EscapeDataString($"user:{normalized}")}+fork:true" +
            $"&sort=stars&order=desc" +
            $"&page={page}&per_page={perPage}";

        using var response = await _http.GetAsync(query, cancellationToken);

        // Search API returns 422 if the user disappears between user-lookup and repo-search; treat as not-found.
        if (response.StatusCode == HttpStatusCode.UnprocessableEntity)
        {
            throw new UserNotFoundException(normalized);
        }

        await EnsureSuccessOrThrowAsync(response, cancellationToken);

        var dto = await response.Content.ReadFromJsonAsync<GitHubRepoSearchResultDto>(cancellationToken)
            ?? throw new GitHubApiException("Empty repo search payload from GitHub.");

        var items = dto.Items.Select(r => r.ToDomain()).ToList();

        // GitHub's search API caps results at 1,000 even if total_count is higher.
        // Reflect that in the pagination math so the UI can't try to navigate past the last reachable page.
        const int searchApiHardCap = 1000;
        var reachableTotal = Math.Min(dto.TotalCount, searchApiHardCap);
        var hasMore = page * perPage < reachableTotal;

        var result = new PagedResult<Repository>(
            Items: items,
            Page: page,
            PerPage: perPage,
            TotalCount: reachableTotal,
            HasMore: hasMore);

        _cache.Set(cacheKey, result, TimeSpan.FromSeconds(_options.RepoCacheSeconds));
        return result;
    }

    // ───────────────────────── helpers ─────────────────────────

    private static string ValidateAndNormalize(string username)
    {
        if (string.IsNullOrWhiteSpace(username))
        {
            throw new ArgumentException("Username is required.", nameof(username));
        }

        var trimmed = username.Trim();
        if (!UsernameRegex().IsMatch(trimmed))
        {
            // Fail fast locally rather than burning a rate-limited request on an obviously bad input.
            throw new UserNotFoundException(trimmed);
        }

        return trimmed;
    }

    private async Task EnsureSuccessOrThrowAsync(HttpResponseMessage response, CancellationToken ct)
    {
        if (response.IsSuccessStatusCode) return;

        // Primary rate limit: 403/429 with X-RateLimit-Remaining: 0.
        // Secondary rate limit (abuse detection): 403/429 with Retry-After.
        var remaining = TryGetHeaderInt(response, "X-RateLimit-Remaining");
        var resetEpoch = TryGetHeaderLong(response, "X-RateLimit-Reset");
        var retryAfter = response.Headers.RetryAfter?.Delta?.TotalSeconds is double d ? (int?)d : null;

        var isRateLimited =
            (response.StatusCode == HttpStatusCode.Forbidden ||
             response.StatusCode == HttpStatusCode.TooManyRequests) &&
            (remaining == 0 || retryAfter is not null);

        if (isRateLimited)
        {
            var resetAt = resetEpoch is long epoch
                ? DateTimeOffset.FromUnixTimeSeconds(epoch)
                : (DateTimeOffset?)null;

            _logger.LogWarning(
                "GitHub rate limit hit. Remaining={Remaining} ResetAt={ResetAt} RetryAfter={RetryAfter}s",
                remaining, resetAt, retryAfter);

            throw new RateLimitedException(resetAt, retryAfter);
        }

        // Read a snippet of the body for diagnostics, but cap it so we never log megabytes.
        string body;
        try
        {
            body = await response.Content.ReadAsStringAsync(ct);
            if (body.Length > 500) body = body[..500] + "…";
        }
        catch
        {
            body = "<unreadable>";
        }

        _logger.LogError(
            "GitHub returned {StatusCode} for {Url}. Body: {Body}",
            (int)response.StatusCode, response.RequestMessage?.RequestUri, body);

        throw new GitHubApiException(
            $"GitHub returned {(int)response.StatusCode} ({response.ReasonPhrase}).");
    }

    private static int? TryGetHeaderInt(HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues(name, out var values) &&
        int.TryParse(values.FirstOrDefault(), out var n)
            ? n : null;

    private static long? TryGetHeaderLong(HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues(name, out var values) &&
        long.TryParse(values.FirstOrDefault(), out var n)
            ? n : null;
}

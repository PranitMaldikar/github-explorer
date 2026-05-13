namespace GithubExplorer.Api.Exceptions;

/// <summary>
/// Thrown when GitHub responds with a primary or secondary rate-limit signal.
/// Carries the reset timestamp so the client can render a usable retry hint
/// instead of a vague "try again later".
/// </summary>
public sealed class RateLimitedException : GitHubApiException
{
    public DateTimeOffset? ResetAt { get; }
    public int? RetryAfterSeconds { get; }

    public RateLimitedException(DateTimeOffset? resetAt, int? retryAfterSeconds)
        : base("GitHub API rate limit exceeded.")
    {
        ResetAt = resetAt;
        RetryAfterSeconds = retryAfterSeconds;
    }
}

using System.Text.Json.Serialization;
using GithubExplorer.Api.Models.Domain;

namespace GithubExplorer.Api.Models.GitHub;

internal sealed class GitHubRepoDto
{
    [JsonPropertyName("id")] public long Id { get; init; }
    [JsonPropertyName("name")] public string Name { get; init; } = "";
    [JsonPropertyName("full_name")] public string FullName { get; init; } = "";
    [JsonPropertyName("description")] public string? Description { get; init; }
    [JsonPropertyName("html_url")] public string HtmlUrl { get; init; } = "";
    [JsonPropertyName("language")] public string? Language { get; init; }
    [JsonPropertyName("stargazers_count")] public int StargazersCount { get; init; }
    [JsonPropertyName("forks_count")] public int ForksCount { get; init; }
    [JsonPropertyName("open_issues_count")] public int OpenIssuesCount { get; init; }
    [JsonPropertyName("fork")] public bool IsFork { get; init; }
    [JsonPropertyName("archived")] public bool IsArchived { get; init; }
    [JsonPropertyName("pushed_at")] public DateTimeOffset? PushedAt { get; init; }
    [JsonPropertyName("updated_at")] public DateTimeOffset UpdatedAt { get; init; }

    public Repository ToDomain() => new(
        Id: Id,
        Name: Name,
        FullName: FullName,
        Description: string.IsNullOrWhiteSpace(Description) ? null : Description,
        HtmlUrl: HtmlUrl,
        Language: string.IsNullOrWhiteSpace(Language) ? null : Language,
        StargazersCount: StargazersCount,
        ForksCount: ForksCount,
        OpenIssuesCount: OpenIssuesCount,
        IsFork: IsFork,
        IsArchived: IsArchived,
        PushedAt: PushedAt,
        UpdatedAt: UpdatedAt);
}

/// <summary>
/// Envelope returned by /search/repositories. We use the search endpoint
/// (not /users/{u}/repos) because it natively supports sort=stars descending
/// with paginated results — see GitHubService for the full rationale.
/// </summary>
internal sealed class GitHubRepoSearchResultDto
{
    [JsonPropertyName("total_count")] public int TotalCount { get; init; }
    [JsonPropertyName("incomplete_results")] public bool IncompleteResults { get; init; }
    [JsonPropertyName("items")] public IReadOnlyList<GitHubRepoDto> Items { get; init; } = Array.Empty<GitHubRepoDto>();
}

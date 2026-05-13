namespace GithubExplorer.Api.Models.Domain;

public sealed record Repository(
    long Id,
    string Name,
    string FullName,
    string? Description,
    string HtmlUrl,
    string? Language,
    int StargazersCount,
    int ForksCount,
    int OpenIssuesCount,
    bool IsFork,
    bool IsArchived,
    DateTimeOffset? PushedAt,
    DateTimeOffset UpdatedAt);

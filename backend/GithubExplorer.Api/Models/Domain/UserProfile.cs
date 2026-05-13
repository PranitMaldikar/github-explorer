namespace GithubExplorer.Api.Models.Domain;

/// <summary>
/// Public profile projection exposed by the API. Deliberately narrower than the
/// raw GitHub user response so we can evolve the wire contract independently
/// of upstream changes — same pattern we'd use for an ERP-fed product DTO.
/// </summary>
public sealed record UserProfile(
    string Login,
    string? Name,
    string? Bio,
    string AvatarUrl,
    string HtmlUrl,
    int Followers,
    int Following,
    int PublicRepos,
    string? Company,
    string? Location,
    string? Blog,
    DateTimeOffset CreatedAt);

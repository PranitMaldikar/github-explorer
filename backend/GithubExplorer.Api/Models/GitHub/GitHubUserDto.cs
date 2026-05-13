using System.Text.Json.Serialization;
using GithubExplorer.Api.Models.Domain;

namespace GithubExplorer.Api.Models.GitHub;

/// <summary>
/// Wire-format DTO mirroring the GitHub /users/{username} response.
/// Only the fields we surface are bound; everything else is ignored by
/// System.Text.Json, which keeps the deserializer resilient to API additions.
/// </summary>
internal sealed class GitHubUserDto
{
    [JsonPropertyName("login")] public string Login { get; init; } = "";
    [JsonPropertyName("name")] public string? Name { get; init; }
    [JsonPropertyName("bio")] public string? Bio { get; init; }
    [JsonPropertyName("avatar_url")] public string AvatarUrl { get; init; } = "";
    [JsonPropertyName("html_url")] public string HtmlUrl { get; init; } = "";
    [JsonPropertyName("followers")] public int Followers { get; init; }
    [JsonPropertyName("following")] public int Following { get; init; }
    [JsonPropertyName("public_repos")] public int PublicRepos { get; init; }
    [JsonPropertyName("company")] public string? Company { get; init; }
    [JsonPropertyName("location")] public string? Location { get; init; }
    [JsonPropertyName("blog")] public string? Blog { get; init; }
    [JsonPropertyName("created_at")] public DateTimeOffset CreatedAt { get; init; }

    public UserProfile ToDomain() => new(
        Login: Login,
        Name: string.IsNullOrWhiteSpace(Name) ? null : Name,
        Bio: string.IsNullOrWhiteSpace(Bio) ? null : Bio,
        AvatarUrl: AvatarUrl,
        HtmlUrl: HtmlUrl,
        Followers: Followers,
        Following: Following,
        PublicRepos: PublicRepos,
        Company: string.IsNullOrWhiteSpace(Company) ? null : Company,
        Location: string.IsNullOrWhiteSpace(Location) ? null : Location,
        Blog: string.IsNullOrWhiteSpace(Blog) ? null : Blog,
        CreatedAt: CreatedAt);
}

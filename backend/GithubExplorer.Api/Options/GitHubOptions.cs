using System.ComponentModel.DataAnnotations;

namespace GithubExplorer.Api.Options;

/// <summary>
/// Configuration bound from the "GitHub" section of appsettings.
/// Loaded via the options pattern and validated on startup.
/// </summary>
public sealed class GitHubOptions
{
    public const string SectionName = "GitHub";

    [Required, Url]
    public string BaseUrl { get; init; } = "https://api.github.com/";

    [Required]
    public string UserAgent { get; init; } = "github-explorer";

    /// <summary>
    /// Optional. When set, requests are authenticated which raises the rate limit
    /// from 60/hour (anonymous) to 5000/hour for the core API.
    /// Source it from user-secrets or the GITHUB_PAT environment variable in dev,
    /// and a secret store (Key Vault, App Service config) in production.
    /// Settable (not init-only) so the PostConfigure hook in Program.cs can apply
    /// the GITHUB_PAT env-var override without resorting to reflection.
    /// </summary>
    public string? PersonalAccessToken { get; set; }

    [Range(1, 60)]
    public int TimeoutSeconds { get; init; } = 10;

    [Range(0, 3600)]
    public int UserCacheSeconds { get; init; } = 60;

    [Range(0, 3600)]
    public int RepoCacheSeconds { get; init; } = 30;

    [Range(1, 100)]
    public int DefaultPerPage { get; init; } = 10;

    [Range(1, 100)]
    public int MaxPerPage { get; init; } = 50;
}

using GithubExplorer.Api.Models.Domain;

namespace GithubExplorer.Api.Services;

public interface IGitHubService
{
    Task<UserProfile> GetUserAsync(string username, CancellationToken cancellationToken);

    Task<PagedResult<Repository>> GetUserRepositoriesAsync(
        string username,
        int page,
        int perPage,
        CancellationToken cancellationToken);
}

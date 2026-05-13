using GithubExplorer.Api.Models.Domain;
using GithubExplorer.Api.Options;
using GithubExplorer.Api.Services;
using Microsoft.Extensions.Options;

namespace GithubExplorer.Api.Endpoints;

public static class GitHubEndpoints
{
    public static IEndpointRouteBuilder MapGitHubEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/github")
            .WithTags("GitHub");

        group.MapGet("/users/{username}", GetUser)
            .WithName("GetUser")
            .WithSummary("Fetch a public GitHub user profile.")
            .Produces<UserProfile>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .ProducesProblem(StatusCodes.Status502BadGateway);

        group.MapGet("/users/{username}/repos", GetRepos)
            .WithName("GetRepos")
            .WithSummary("List a user's public repositories, sorted by stars descending.")
            .Produces<PagedResult<Repository>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .ProducesProblem(StatusCodes.Status502BadGateway);

        return routes;
    }

    private static async Task<IResult> GetUser(
        string username,
        IGitHubService github,
        CancellationToken cancellationToken)
    {
        var profile = await github.GetUserAsync(username, cancellationToken);
        return Results.Ok(profile);
    }

    private static async Task<IResult> GetRepos(
        string username,
        IGitHubService github,
        IOptions<GitHubOptions> options,
        CancellationToken cancellationToken,
        int? page = null,
        int? perPage = null)
    {
        var opts = options.Value;
        var result = await github.GetUserRepositoriesAsync(
            username,
            page ?? 1,
            perPage ?? opts.DefaultPerPage,
            cancellationToken);

        return Results.Ok(result);
    }
}

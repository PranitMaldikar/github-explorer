using GithubExplorer.Api.Exceptions;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace GithubExplorer.Api.Infrastructure;

/// <summary>
/// Translates typed exceptions into RFC 7807 ProblemDetails responses.
/// Centralising the mapping here keeps endpoints free of try/catch boilerplate
/// and gives the frontend a single, stable error shape to parse.
/// </summary>
public sealed class GitHubExceptionHandler : IExceptionHandler
{
    private readonly ILogger<GitHubExceptionHandler> _logger;

    public GitHubExceptionHandler(ILogger<GitHubExceptionHandler> logger)
    {
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var (status, problem) = Map(exception);

        _logger.LogInformation(
            "Mapped exception {ExceptionType} → HTTP {Status} ({Title})",
            exception.GetType().Name, status, problem.Title);

        httpContext.Response.StatusCode = status;
        httpContext.Response.ContentType = "application/problem+json";
        await httpContext.Response.WriteAsJsonAsync(problem, cancellationToken);
        return true;
    }

    private static (int Status, ProblemDetails Problem) Map(Exception ex) => ex switch
    {
        UserNotFoundException unf => (
            StatusCodes.Status404NotFound,
            new ProblemDetails
            {
                Type = "https://github-explorer/errors/user-not-found",
                Title = "User not found",
                Status = StatusCodes.Status404NotFound,
                Detail = $"No GitHub user with login '{unf.Username}'.",
                Extensions = { ["username"] = unf.Username }
            }),

        RateLimitedException rl => (
            StatusCodes.Status429TooManyRequests,
            new ProblemDetails
            {
                Type = "https://github-explorer/errors/rate-limited",
                Title = "Rate limited by GitHub",
                Status = StatusCodes.Status429TooManyRequests,
                Detail = rl.ResetAt is { } reset
                    ? $"GitHub rate limit exceeded. Try again after {reset:u}."
                    : "GitHub rate limit exceeded.",
                Extensions =
                {
                    ["resetAt"] = rl.ResetAt,
                    ["retryAfterSeconds"] = rl.RetryAfterSeconds
                }
            }),

        TaskCanceledException or TimeoutException => (
            StatusCodes.Status504GatewayTimeout,
            new ProblemDetails
            {
                Type = "https://github-explorer/errors/upstream-timeout",
                Title = "Upstream timeout",
                Status = StatusCodes.Status504GatewayTimeout,
                Detail = "The request to GitHub timed out."
            }),

        ArgumentException ae => (
            StatusCodes.Status400BadRequest,
            new ProblemDetails
            {
                Type = "https://github-explorer/errors/bad-request",
                Title = "Bad request",
                Status = StatusCodes.Status400BadRequest,
                Detail = ae.Message
            }),

        GitHubApiException gae => (
            StatusCodes.Status502BadGateway,
            new ProblemDetails
            {
                Type = "https://github-explorer/errors/upstream-error",
                Title = "Upstream error",
                Status = StatusCodes.Status502BadGateway,
                Detail = gae.Message
            }),

        _ => (
            StatusCodes.Status500InternalServerError,
            new ProblemDetails
            {
                Type = "https://github-explorer/errors/internal",
                Title = "Internal server error",
                Status = StatusCodes.Status500InternalServerError,
                Detail = "An unexpected error occurred."
            })
    };
}

namespace GithubExplorer.Api.Exceptions;

/// <summary>
/// Base exception for any failure originating from the GitHub API call path.
/// Caught by the global exception handler and mapped to RFC 7807 ProblemDetails.
/// </summary>
public class GitHubApiException : Exception
{
    public GitHubApiException(string message) : base(message) { }
    public GitHubApiException(string message, Exception inner) : base(message, inner) { }
}

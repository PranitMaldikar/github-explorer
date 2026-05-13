namespace GithubExplorer.Api.Exceptions;

public sealed class UserNotFoundException : GitHubApiException
{
    public string Username { get; }

    public UserNotFoundException(string username)
        : base($"GitHub user '{username}' was not found.")
    {
        Username = username;
    }
}

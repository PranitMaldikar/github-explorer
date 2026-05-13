namespace GithubExplorer.Api.Models.Domain;

/// <summary>
/// Generic pagination envelope. We surface enough metadata for the client to
/// render a "Page X of Y" control without re-deriving it from request params.
/// </summary>
public sealed record PagedResult<T>(
    IReadOnlyList<T> Items,
    int Page,
    int PerPage,
    int TotalCount,
    bool HasMore)
{
    public int TotalPages => PerPage == 0 ? 0 : (int)Math.Ceiling(TotalCount / (double)PerPage);
}

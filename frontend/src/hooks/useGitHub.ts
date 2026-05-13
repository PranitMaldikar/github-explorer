import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { githubApi } from "@/api/github";
import { ApiError } from "@/types";

// Don't retry user-error cases. Burning retries on a guaranteed 404 wastes
// rate-limit budget and slows the UI's feedback loop.
const NON_RETRYABLE = new Set(["not_found", "rate_limited", "bad_request"]);

export function useGitHubUser(username: string | null) {
  return useQuery({
    queryKey: ["github", "user", username],
    enabled: !!username,
    staleTime: 60_000,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && NON_RETRYABLE.has(error.kind)) return false;
      return failureCount < 2;
    },
    queryFn: ({ signal }) => githubApi.getUser(username!, signal),
  });
}

export function useGitHubRepos(username: string | null, page: number, perPage: number) {
  return useQuery({
    queryKey: ["github", "repos", username, page, perPage],
    enabled: !!username,
    staleTime: 30_000,
    // Keep the previous page visible while the next one loads — prevents the
    // list from collapsing to a skeleton on every pagination click.
    placeholderData: keepPreviousData,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && NON_RETRYABLE.has(error.kind)) return false;
      return failureCount < 2;
    },
    queryFn: ({ signal }) => githubApi.getRepos(username!, page, perPage, signal),
  });
}

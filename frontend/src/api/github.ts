import { apiGet } from "./client";
import type { PagedResult, Repository, UserProfile } from "@/types";

export const githubApi = {
  getUser: (username: string, signal?: AbortSignal) =>
    apiGet<UserProfile>(`/api/github/users/${encodeURIComponent(username)}`, { signal }),

  getRepos: (username: string, page: number, perPage: number, signal?: AbortSignal) =>
    apiGet<PagedResult<Repository>>(
      `/api/github/users/${encodeURIComponent(username)}/repos?page=${page}&perPage=${perPage}`,
      { signal },
    ),
};

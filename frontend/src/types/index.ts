// Mirrors the backend's domain records. Kept thin and explicit rather than
// auto-generated so contract drift is visible in a diff review.

export interface UserProfile {
  login: string;
  name: string | null;
  bio: string | null;
  avatarUrl: string;
  htmlUrl: string;
  followers: number;
  following: number;
  publicRepos: number;
  company: string | null;
  location: string | null;
  blog: string | null;
  createdAt: string;
}

export interface Repository {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  language: string | null;
  stargazersCount: number;
  forksCount: number;
  openIssuesCount: number;
  isFork: boolean;
  isArchived: boolean;
  pushedAt: string | null;
  updatedAt: string;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  perPage: number;
  totalCount: number;
  totalPages: number;
  hasMore: boolean;
}

// RFC 7807 ProblemDetails — what the backend's exception handler returns.
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  // Custom extensions we add on the server.
  username?: string;
  resetAt?: string | null;
  retryAfterSeconds?: number | null;
  [key: string]: unknown;
}

// Discriminated error kinds the UI cares about.
export type ApiErrorKind =
  | "not_found"
  | "rate_limited"
  | "timeout"
  | "network"
  | "upstream"
  | "bad_request"
  | "unknown";

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | undefined;
  readonly problem: ProblemDetails | undefined;

  constructor(kind: ApiErrorKind, message: string, status?: number, problem?: ProblemDetails) {
    super(message);
    this.kind = kind;
    this.status = status;
    this.problem = problem;
    this.name = "ApiError";
  }
}

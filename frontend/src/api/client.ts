import { ApiError, type ApiErrorKind, type ProblemDetails } from "@/types";

const DEFAULT_TIMEOUT_MS = 15_000;

interface RequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

/**
 * Lightweight typed fetch wrapper. Normalises every failure path into an
 * ApiError with a discriminated `kind`, so components can branch on the cause
 * (not found vs. rate-limited vs. network) without re-parsing status codes.
 */
export async function apiGet<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  // Chain the caller's AbortSignal if present so TanStack Query's query
  // cancellation actually cancels the fetch.
  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeout);
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("timeout", "The request timed out.");
    }
    throw new ApiError("network", "Network error — could not reach the API.");
  }
  clearTimeout(timeout);

  if (response.ok) {
    return (await response.json()) as T;
  }

  // Try to parse a ProblemDetails body for a structured error.
  let problem: ProblemDetails | undefined;
  try {
    problem = (await response.json()) as ProblemDetails;
  } catch {
    /* non-JSON body — fall through */
  }

  const kind = mapStatusToKind(response.status);
  const message = problem?.detail ?? problem?.title ?? `Request failed with status ${response.status}.`;
  throw new ApiError(kind, message, response.status, problem);
}

function mapStatusToKind(status: number): ApiErrorKind {
  if (status === 404) return "not_found";
  if (status === 429) return "rate_limited";
  if (status === 400) return "bad_request";
  if (status === 504) return "timeout";
  if (status >= 502 && status <= 504) return "upstream";
  return "unknown";
}

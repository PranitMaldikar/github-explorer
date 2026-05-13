import { AlertCircle, Clock, Search, ServerCrash, WifiOff } from "lucide-react";
import { ApiError } from "@/types";

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
}

interface RenderedError {
  icon: React.ReactNode;
  title: string;
  body: string;
  hint?: string;
  showRetry: boolean;
}

function describe(error: unknown): RenderedError {
  if (error instanceof ApiError) {
    switch (error.kind) {
      case "not_found":
        return {
          icon: <Search className="h-6 w-6" />,
          title: "User not found",
          body: error.problem?.username
            ? `No GitHub user with the login "${error.problem.username}".`
            : "We couldn't find that GitHub user.",
          hint: "Double-check the spelling — GitHub usernames are case-insensitive but cannot contain spaces.",
          showRetry: false,
        };

      case "rate_limited": {
        const resetAt = error.problem?.resetAt ? new Date(error.problem.resetAt) : null;
        const waitMinutes = resetAt
          ? Math.max(1, Math.ceil((resetAt.getTime() - Date.now()) / 60_000))
          : null;
        return {
          icon: <Clock className="h-6 w-6" />,
          title: "Rate limited by GitHub",
          body: waitMinutes
            ? `GitHub is rate-limiting requests. Try again in about ${waitMinutes} minute${waitMinutes === 1 ? "" : "s"}.`
            : "GitHub is rate-limiting requests. Please try again shortly.",
          hint: "Set a GitHub Personal Access Token on the backend to raise the limit from 60/hr to 5000/hr — see README.",
          showRetry: true,
        };
      }

      case "timeout":
      case "upstream":
        return {
          icon: <ServerCrash className="h-6 w-6" />,
          title: "Upstream error",
          body: "GitHub didn't respond in time. This is usually transient.",
          showRetry: true,
        };

      case "network":
        return {
          icon: <WifiOff className="h-6 w-6" />,
          title: "Network error",
          body: "Couldn't reach the API. Check that the backend is running on the expected port.",
          showRetry: true,
        };

      case "bad_request":
        return {
          icon: <AlertCircle className="h-6 w-6" />,
          title: "Bad request",
          body: error.message,
          showRetry: false,
        };
    }
  }

  return {
    icon: <AlertCircle className="h-6 w-6" />,
    title: "Something went wrong",
    body: error instanceof Error ? error.message : "An unexpected error occurred.",
    showRetry: true,
  };
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const r = describe(error);
  return (
    <div className="bg-white border border-ink-200 rounded-xl shadow-card p-8 text-center animate-fade-in">
      <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-accent-50 text-accent-700">
        {r.icon}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-ink-900">{r.title}</h3>
      <p className="mt-2 text-sm text-ink-600 max-w-md mx-auto">{r.body}</p>
      {r.hint && (
        <p className="mt-3 text-xs font-mono text-ink-400 max-w-md mx-auto">{r.hint}</p>
      )}
      {r.showRetry && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 px-4 py-2 text-sm font-medium font-mono uppercase tracking-wider bg-ink-900 text-ink-50 rounded-md hover:bg-ink-800 transition-colors"
        >
          Try again
        </button>
      )}
    </div>
  );
}

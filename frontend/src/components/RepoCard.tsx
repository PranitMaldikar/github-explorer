import { Archive, ExternalLink, GitFork, Star } from "lucide-react";
import type { Repository } from "@/types";
import { formatCompact, formatRelativeTime } from "@/lib/format";

interface RepoCardProps {
  repo: Repository;
}

// A small palette for the most common languages. Anything outside the map falls back to a neutral dot.
const LANGUAGE_COLORS: Record<string, string> = {
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Python: "#3572A5",
  "C#": "#178600",
  "C++": "#f34b7d",
  C: "#555555",
  Go: "#00ADD8",
  Rust: "#dea584",
  Ruby: "#701516",
  Java: "#b07219",
  PHP: "#4F5D95",
  Shell: "#89e051",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
  Vue: "#41b883",
  Dart: "#00B4AB",
};

export function RepoCard({ repo }: RepoCardProps) {
  return (
    <li className="bg-white border border-ink-200 rounded-lg shadow-card p-5 hover:border-ink-300 transition-colors">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <a
            href={repo.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-base font-medium text-ink-900 hover:text-accent-600 transition-colors"
          >
            <span className="truncate">{repo.name}</span>
            <ExternalLink className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
          </a>

          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-ink-400">
            {repo.isFork && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-ink-200 rounded">
                <GitFork className="h-3 w-3" aria-hidden /> Fork
              </span>
            )}
            {repo.isArchived && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-ink-200 rounded">
                <Archive className="h-3 w-3" aria-hidden /> Archived
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0 font-mono text-sm text-ink-700 tabular-nums">
          <Star className="h-4 w-4 fill-accent-500 text-accent-500" aria-hidden />
          <span title={`${repo.stargazersCount} stars`}>
            {formatCompact(repo.stargazersCount)}
          </span>
        </div>
      </div>

      {repo.description && (
        <p className="mt-3 text-sm text-ink-600 leading-relaxed">{repo.description}</p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-ink-500">
        {repo.language && (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: LANGUAGE_COLORS[repo.language] ?? "#b8b8b0" }}
              aria-hidden
            />
            {repo.language}
          </span>
        )}
        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
          <GitFork className="h-3.5 w-3.5" aria-hidden />
          {formatCompact(repo.forksCount)}
        </span>
        <span className="font-mono">
          Updated {formatRelativeTime(repo.pushedAt ?? repo.updatedAt)}
        </span>
      </div>
    </li>
  );
}

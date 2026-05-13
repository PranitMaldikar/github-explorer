import type { PagedResult, Repository } from "@/types";
import { RepoCard } from "./RepoCard";
import { Pagination } from "./Pagination";
import { RepoSkeleton } from "./Skeletons";
import { NoReposState } from "./EmptyStates";
import { ErrorState } from "./ErrorState";
import { formatNumber } from "@/lib/format";

interface RepoListProps {
  login: string;
  data: PagedResult<Repository> | undefined;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  page: number;
  onPageChange: (page: number) => void;
  onRetry: () => void;
}

export function RepoList({
  login,
  data,
  isLoading,
  isFetching,
  error,
  page,
  onPageChange,
  onRetry,
}: RepoListProps) {
  if (isLoading) {
    return (
      <section aria-labelledby="repos-heading" aria-busy>
        <ListHeader />
        <RepoSkeleton />
      </section>
    );
  }

  if (error) {
    return (
      <section aria-labelledby="repos-heading">
        <ListHeader />
        <ErrorState error={error} onRetry={onRetry} />
      </section>
    );
  }

  if (!data || data.items.length === 0) {
    return (
      <section aria-labelledby="repos-heading">
        <ListHeader />
        <NoReposState login={login} />
      </section>
    );
  }

  return (
    <section aria-labelledby="repos-heading">
      <ListHeader totalCount={data.totalCount} isFetching={isFetching} />
      <ul className="space-y-3">
        {data.items.map((repo) => (
          <RepoCard key={repo.id} repo={repo} />
        ))}
      </ul>
      <Pagination
        page={page}
        totalPages={data.totalPages}
        onChange={(p) => {
          onPageChange(p);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </section>
  );
}

function ListHeader({
  totalCount,
  isFetching,
}: {
  totalCount?: number;
  isFetching?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between mb-4">
      <h3
        id="repos-heading"
        className="text-xs font-mono uppercase tracking-[0.15em] text-ink-500"
      >
        Top Repositories
        {typeof totalCount === "number" && (
          <span className="ml-2 text-ink-400 tabular-nums">
            ({formatNumber(totalCount)})
          </span>
        )}
      </h3>
      {isFetching && (
        <span className="text-[11px] font-mono uppercase tracking-wider text-ink-400">
          Updating…
        </span>
      )}
    </div>
  );
}

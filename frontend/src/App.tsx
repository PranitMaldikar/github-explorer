import { useCallback, useState } from "react";
import { useGitHubRepos, useGitHubUser } from "@/hooks/useGitHub";
import { SearchBar } from "@/components/SearchBar";
import { UserProfile } from "@/components/UserProfile";
import { RepoList } from "@/components/RepoList";
import { ProfileSkeleton } from "@/components/Skeletons";
import { ErrorState } from "@/components/ErrorState";
import { InitialState } from "@/components/EmptyStates";

const PER_PAGE = 10;

export function App() {
  const [username, setUsername] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const userQuery = useGitHubUser(username);
  const reposQuery = useGitHubRepos(username, page, PER_PAGE);

  const handleSearch = useCallback((value: string) => {
    setUsername(value);
    setPage(1);
  }, []);

  // If the user lookup itself fails (404, rate limit, network), show one
  // dedicated error block instead of two — the repo query will also be in
  // error, but that's redundant noise.
  const isHardError = userQuery.isError;

  return (
    <div className="min-h-screen">
      <header className="border-b border-ink-200 bg-white/70 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-baseline gap-3">
          <h1 className="font-mono text-sm font-semibold tracking-wider text-ink-900">
            GITHUB&nbsp;EXPLORER
          </h1>
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
            v1.0
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="max-w-2xl mx-auto">
          <SearchBar
            initialValue={username ?? ""}
            onSearch={handleSearch}
          />
        </div>

        <div className="mt-10">
          {!username ? (
            <InitialState />
          ) : isHardError ? (
            <div className="max-w-2xl mx-auto">
              <ErrorState
                error={userQuery.error}
                onRetry={() => userQuery.refetch()}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 lg:gap-10 items-start">
              <aside className="lg:sticky lg:top-6">
                {userQuery.isLoading || !userQuery.data ? (
                  <ProfileSkeleton />
                ) : (
                  <UserProfile user={userQuery.data} />
                )}
              </aside>

              <RepoList
                login={userQuery.data?.login ?? username}
                data={reposQuery.data}
                isLoading={reposQuery.isLoading}
                isFetching={reposQuery.isFetching}
                error={reposQuery.error}
                page={page}
                onPageChange={setPage}
                onRetry={() => reposQuery.refetch()}
              />
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-ink-200 mt-16 py-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 font-mono text-[11px] uppercase tracking-wider text-ink-400">
          Built with React, TanStack Query, and an ASP.NET Core proxy ·
          <a
            href="https://docs.github.com/en/rest"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-1 hover:text-ink-700 transition-colors"
          >
            GitHub REST API
          </a>
        </div>
      </footer>
    </div>
  );
}

import { Github } from "lucide-react";

export function InitialState() {
  return (
    <div className="text-center py-20 animate-fade-in">
      <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-white border border-ink-200 text-ink-700">
        <Github className="h-8 w-8" aria-hidden />
      </div>
      <h2 className="mt-6 text-xl font-semibold text-ink-900">Explore a GitHub user</h2>
      <p className="mt-2 text-sm text-ink-500 max-w-md mx-auto">
        Search any GitHub username to view their profile and their public repositories ranked by stars.
      </p>
    </div>
  );
}

export function NoReposState({ login }: { login: string }) {
  return (
    <div className="bg-white border border-ink-200 rounded-xl shadow-card p-10 text-center animate-fade-in">
      <h3 className="text-base font-semibold text-ink-900">No public repositories</h3>
      <p className="mt-2 text-sm text-ink-500">
        <span className="font-mono">@{login}</span> doesn't have any public repositories yet.
      </p>
    </div>
  );
}

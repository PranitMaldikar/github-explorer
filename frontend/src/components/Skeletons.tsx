export function ProfileSkeleton() {
  return (
    <div className="bg-white border border-ink-200 rounded-xl shadow-card p-6">
      <div className="flex flex-col items-center">
        <div className="shimmer h-[120px] w-[120px] rounded-full" />
        <div className="shimmer mt-4 h-5 w-32 rounded" />
        <div className="shimmer mt-2 h-4 w-24 rounded" />
        <div className="shimmer mt-4 h-3 w-48 rounded" />
        <div className="shimmer mt-1 h-3 w-40 rounded" />
      </div>
      <div className="mt-6 grid grid-cols-3 gap-2 border-y border-ink-100 py-4">
        <div className="shimmer h-8 mx-auto w-12 rounded" />
        <div className="shimmer h-8 mx-auto w-12 rounded" />
        <div className="shimmer h-8 mx-auto w-12 rounded" />
      </div>
    </div>
  );
}

export function RepoSkeleton() {
  return (
    <ul className="space-y-3" aria-busy="true">
      {Array.from({ length: 5 }).map((_, i) => (
        <li key={i} className="bg-white border border-ink-200 rounded-lg shadow-card p-5">
          <div className="flex items-start justify-between">
            <div className="flex-1 space-y-2">
              <div className="shimmer h-5 w-1/3 rounded" />
              <div className="shimmer h-3 w-2/3 rounded" />
              <div className="shimmer h-3 w-1/2 rounded" />
            </div>
            <div className="shimmer h-5 w-12 rounded" />
          </div>
        </li>
      ))}
    </ul>
  );
}

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const canPrev = page > 1;
  const canNext = page < totalPages;
  const pages = buildPageList(page, totalPages);

  return (
    <nav className="flex items-center justify-between gap-4 mt-6" aria-label="Pagination">
      <button
        type="button"
        onClick={() => canPrev && onChange(page - 1)}
        disabled={!canPrev}
        className="
          inline-flex items-center gap-1 px-3 py-2 text-sm font-mono
          border border-ink-200 rounded-md bg-white
          hover:border-ink-300 hover:bg-ink-50
          disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed
          transition-colors
        "
      >
        <ChevronLeft className="h-4 w-4" aria-hidden />
        Prev
      </button>

      <ul className="flex items-center gap-1">
        {pages.map((p, i) =>
          p === "…" ? (
            <li key={`gap-${i}`} className="px-2 font-mono text-ink-400 select-none">
              …
            </li>
          ) : (
            <li key={p}>
              <button
                type="button"
                onClick={() => onChange(p)}
                aria-current={p === page ? "page" : undefined}
                className={`
                  min-w-[2.25rem] px-2 py-1.5 text-sm font-mono tabular-nums rounded-md
                  border transition-colors
                  ${
                    p === page
                      ? "bg-ink-900 text-ink-50 border-ink-900"
                      : "bg-white text-ink-700 border-ink-200 hover:border-ink-300 hover:bg-ink-50"
                  }
                `}
              >
                {p}
              </button>
            </li>
          ),
        )}
      </ul>

      <button
        type="button"
        onClick={() => canNext && onChange(page + 1)}
        disabled={!canNext}
        className="
          inline-flex items-center gap-1 px-3 py-2 text-sm font-mono
          border border-ink-200 rounded-md bg-white
          hover:border-ink-300 hover:bg-ink-50
          disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed
          transition-colors
        "
      >
        Next
        <ChevronRight className="h-4 w-4" aria-hidden />
      </button>
    </nav>
  );
}

// Builds a "1 … 4 5 6 … 12" page list around the current page.
function buildPageList(current: number, total: number): (number | "…")[] {
  const span = 1; // pages on each side of current
  const pages = new Set<number>([1, total, current]);

  for (let i = 1; i <= span; i++) {
    if (current - i > 1) pages.add(current - i);
    if (current + i < total) pages.add(current + i);
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | "…")[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) result.push("…");
    result.push(sorted[i]);
  }
  return result;
}

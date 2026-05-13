import { Search, X } from "lucide-react";
import { useState, type FormEvent } from "react";

interface SearchBarProps {
  initialValue?: string;
  onSearch: (username: string) => void;
}

export function SearchBar({ initialValue = "", onSearch }: SearchBarProps) {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (trimmed.length > 0) onSearch(trimmed);
  };

  return (
    <form onSubmit={handleSubmit} role="search" className="w-full">
      <label htmlFor="username" className="sr-only">
        GitHub username
      </label>
      <div className="relative group">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-ink-400 group-focus-within:text-ink-700 transition-colors"
          aria-hidden
        />
        <input
          id="username"
          type="text"
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="off"
          placeholder="Search a GitHub username — try torvalds, gaearon, sindresorhus"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="
            w-full pl-12 pr-24 py-4
            bg-white border border-ink-200 rounded-lg
            text-base text-ink-900 placeholder:text-ink-400
            shadow-card
            focus:border-ink-400 focus:ring-2 focus:ring-ink-200 focus:outline-none
            transition-colors
          "
        />
        {value.length > 0 && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setValue("")}
            className="absolute right-20 top-1/2 -translate-y-1/2 p-1 text-ink-400 hover:text-ink-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="submit"
          className="
            absolute right-2 top-1/2 -translate-y-1/2
            px-4 py-2 text-sm font-medium font-mono uppercase tracking-wider
            bg-ink-900 text-ink-50 rounded-md
            hover:bg-ink-800 active:bg-ink-700
            transition-colors
          "
        >
          Search
        </button>
      </div>
    </form>
  );
}

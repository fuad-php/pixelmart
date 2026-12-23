"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface SearchBarProps {
  initialQuery?: string;
  placeholder?: string;
  size?: "md" | "lg";
  className?: string;
  /** Optional callback fired with the trimmed query before navigation. */
  onSearch?: (query: string) => void;
  autoFocus?: boolean;
}

/** Marketplace search field — always navigates to `/explore?q=...`. */
export function SearchBar({
  initialQuery = "",
  placeholder = "Search templates, UI kits, code, graphics…",
  size = "lg",
  className,
  onSearch,
  autoFocus = false,
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    onSearch?.(trimmed);
    router.push(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : "/explore");
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn(
        "flex w-full items-center gap-2 rounded-[14px] border border-ink bg-surface p-1.5 shadow-hard focus-within:shadow-hard-lg",
        className,
      )}
    >
      <label htmlFor="pixelmart-search" className="sr-only">
        Search digital products
      </label>
      <Search className="ml-2.5 h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
      <input
        id="pixelmart-search"
        type="search"
        name="q"
        value={query}
        autoFocus={autoFocus}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        maxLength={80}
        autoComplete="off"
        className={cn(
          "min-w-0 flex-1 bg-transparent px-1 text-ink placeholder:text-ink-muted/70 focus:outline-none",
          size === "lg" ? "h-11 text-[15px]" : "h-9 text-sm",
        )}
      />
      <Button type="submit" variant="primary" size={size === "lg" ? "md" : "sm"} className="shrink-0">
        Search
      </Button>
    </form>
  );
}

export default SearchBar;

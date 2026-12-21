"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export function GlobalSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");

  return (
    <form
      role="search"
      className="relative w-full max-w-[320px]"
      onSubmit={(event) => {
        event.preventDefault();
        const query = value.trim();
        router.push(query ? `/browse?q=${encodeURIComponent(query)}` : "/browse");
      }}
    >
      <Search
        size={14}
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--color-text-muted)]"
        aria-hidden="true"
      />
      <input
        type="search"
        name="q"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search items on campus..."
        aria-label="Search items on campus"
        className="h-9 w-full rounded-full border border-[var(--color-border)] bg-white pr-3 pl-8.5 text-xs text-[var(--color-text)] transition-[border-color,box-shadow] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:shadow-[0_0_0_3px_var(--color-focus)] focus:outline-none"
      />
    </form>
  );
}

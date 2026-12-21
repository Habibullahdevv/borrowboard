"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function SortSelect({ value }: { value: "recent" | "name" }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <label className="inline-flex items-center gap-2 text-[11px] text-[var(--color-text-secondary)]">
      <span className="sr-only">Sort items</span>
      <select
        value={value}
        onChange={(event) => {
          const params = new URLSearchParams(searchParams.toString());
          if (event.target.value === "recent") params.delete("sort");
          else params.set("sort", event.target.value);
          const next = params.toString();
          router.replace(next ? `${pathname}?${next}` : pathname, {
            scroll: false,
          });
        }}
        className="h-9 rounded-[9px] border border-[var(--color-border-strong)] bg-white px-2.5 text-[11px] font-medium text-[var(--color-text)] focus:border-[var(--color-primary)] focus:outline-none"
      >
        <option value="recent">Recently added</option>
        <option value="name">Name A–Z</option>
      </select>
    </label>
  );
}

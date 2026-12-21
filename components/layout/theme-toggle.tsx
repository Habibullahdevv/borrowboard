"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      aria-label="Toggle light and dark theme"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="inline-grid h-9 w-9 place-items-center rounded-[9px] border border-transparent text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
    >
      <Moon size={16} strokeWidth={1.9} className="dark:hidden" aria-hidden="true" />
      <Sun size={16} strokeWidth={1.9} className="hidden dark:block" aria-hidden="true" />
    </button>
  );
}

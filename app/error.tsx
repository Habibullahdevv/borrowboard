"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="page-content">
      <div className="mx-auto flex max-w-md flex-col items-center rounded-[12px] border border-[var(--color-danger-border)] bg-white p-8 text-center shadow-[var(--shadow-card)]">
        <span className="grid h-11 w-11 place-items-center rounded-[11px] bg-[var(--color-danger-soft)] text-[var(--color-danger)]">
          <AlertTriangle size={20} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-[var(--color-text)]">
          Something went wrong
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
          {error.message || "An unexpected error occurred while loading this page."}
        </p>
        <Button onClick={reset} className="mt-5">
          Try again
        </Button>
      </div>
    </div>
  );
}

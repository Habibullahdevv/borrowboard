import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="page-content">
      <div className="mx-auto flex max-w-md flex-col items-center rounded-[12px] border border-[var(--color-border)] bg-white p-8 text-center shadow-[var(--shadow-card)]">
        <span className="grid h-11 w-11 place-items-center rounded-[11px] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]">
          <SearchX size={20} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-[var(--color-text)]">
          Page not found
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
          The item or page you are looking for may have been removed.
        </p>
        <Button asChild className="mt-5">
          <Link href="/browse">Back to marketplace</Link>
        </Button>
      </div>
    </div>
  );
}

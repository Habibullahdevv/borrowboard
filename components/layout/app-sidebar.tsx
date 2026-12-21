import Link from "next/link";
import { BookOpen } from "lucide-react";
import { NavList } from "@/components/layout/nav-list";

export function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      className="inline-flex items-center gap-2.5 text-[var(--color-text)]"
    >
      <span className="inline-grid h-7 w-7 place-items-center rounded-lg bg-[var(--color-primary)] text-[var(--color-text-inverse)]">
        <BookOpen size={15} strokeWidth={2.1} aria-hidden="true" />
      </span>
      <span className="text-base font-semibold tracking-[-0.35px]">
        BorrowBoard
      </span>
    </Link>
  );
}

export function AppSidebar({ pendingCount }: { pendingCount: number }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] flex-col border-r border-[var(--color-border)] bg-white px-3.5 py-4 md:flex">
      <Brand />
      <div className="mt-7">
        <NavList pendingCount={pendingCount} />
      </div>
      <div className="mt-auto border-t border-[var(--color-divider)] pt-3">
        <NavList variant="settings" />
      </div>
    </aside>
  );
}

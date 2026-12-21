"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Inbox,
  LayoutDashboard,
  Package,
  PlusSquare,
  Settings,
  Store,
} from "lucide-react";

const MAIN_NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/browse", label: "Marketplace", icon: Store },
  { href: "/items/new", label: "List Item", icon: PlusSquare },
  { href: "/my-stuff", label: "My Stuff", icon: Package },
  { href: "/requests", label: "Requests", icon: Inbox },
] as const;

interface NavListProps {
  pendingCount?: number;
  variant?: "main" | "settings";
  onNavigate?: () => void;
}

export function NavList({
  pendingCount = 0,
  variant = "main",
  onNavigate,
}: NavListProps) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  if (variant === "settings") {
    return (
      <Link
        href="/settings"
        onClick={onNavigate}
        className={`flex min-h-9 items-center gap-2.5 rounded-[9px] border border-transparent px-2.5 text-xs font-medium transition-colors ${
          isActive("/settings")
            ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
            : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
        }`}
      >
        <Settings size={16} strokeWidth={1.9} aria-hidden="true" />
        <span className="flex-1">Settings</span>
      </Link>
    );
  }

  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-1.5">
      {MAIN_NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          className={`flex min-h-9 items-center gap-2.5 rounded-[9px] border border-transparent px-2.5 text-xs font-medium transition-colors ${
            isActive(href)
              ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
              : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
          }`}
        >
          <Icon size={16} strokeWidth={1.9} aria-hidden="true" />
          <span className="flex-1">{label}</span>
          {href === "/requests" && pendingCount > 0 ? (
            <span className="inline-grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[var(--color-primary)] px-1 text-[10px] font-semibold text-white">
              {pendingCount}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}

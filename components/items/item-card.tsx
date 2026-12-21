import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { StatusBadge } from "@/components/status-badge";
import { UserAvatar } from "@/components/user-avatar";
import type { ItemWithOwner } from "@/types";

export function ItemCard({ item }: { item: ItemWithOwner }) {
  return (
    <Link
      href={`/items/${item.id}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-[12px] border border-[var(--color-border)] bg-white transition-[border-color,box-shadow] hover:border-[var(--color-border-strong)] hover:shadow-[0_4px_14px_rgba(22,34,51,0.065)]"
    >
      <div className="relative m-3 mb-0 grid min-h-[112px] place-items-center overflow-hidden rounded-[9px] bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
        {item.image_url ? (
          // User-supplied URLs can point at any host, so next/image is not used here.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image_url}
            alt=""
            className="h-[112px] w-full object-cover"
          />
        ) : (
          <CategoryIcon category={item.category} size={26} />
        )}
        <StatusBadge
          status={item.status}
          className="absolute top-2 left-2"
        />
      </div>
      <div className="flex flex-1 flex-col p-3.5">
        <h3 className="line-clamp-1 text-[13px] leading-snug font-semibold text-[var(--color-text)]">
          {item.name}
        </h3>
        <p className="mt-1 line-clamp-2 min-h-[2.5em] text-[11px] leading-snug text-[var(--color-text-secondary)]">
          {item.description ?? item.category}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[10px] text-[var(--color-text-secondary)]">
            <UserAvatar name={item.owner?.name ?? "?"} size={18} />
            <span className="truncate">{item.owner?.name ?? "Unknown"}</span>
          </span>
          <span className="inline-flex flex-none items-center gap-0.5 text-[10px] font-semibold text-[var(--color-primary)]">
            View
            <ArrowUpRight size={11} aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}

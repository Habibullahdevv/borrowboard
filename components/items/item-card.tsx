import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  MapPin,
  UserRound,
} from "lucide-react";
import { ItemImage } from "@/components/items/item-image";
import { StatusBadge } from "@/components/status-badge";
import { UserAvatar } from "@/components/user-avatar";
import { formatDate } from "@/lib/status";
import type { ItemWithOwner, RequestOverviewRow } from "@/types";

export function ItemCard({
  item,
  activeRequest,
}: {
  item: ItemWithOwner;
  activeRequest?: RequestOverviewRow;
}) {
  return (
    <Link
      href={`/items/${item.id}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-[12px] border border-[var(--color-border)] bg-white transition-[border-color,box-shadow] hover:border-[var(--color-border-strong)] hover:shadow-[0_4px_14px_rgba(22,34,51,0.065)]"
    >
      <div className="relative m-3 mb-0 grid min-h-[168px] place-items-center overflow-hidden rounded-[9px] bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
        <ItemImage
          src={item.image_url}
          seed={item.id}
          width={800}
          height={500}
          className="h-[168px] w-full object-cover"
        />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          <StatusBadge status={item.status} />
          {activeRequest?.is_overdue ? (
            <StatusBadge
              status="overdue"
              daysOverdue={activeRequest.days_overdue}
            />
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <h3 className="line-clamp-1 text-[13px] leading-snug font-semibold text-[var(--color-text)]">
          {item.name}
        </h3>
        <p className="mt-1 line-clamp-2 min-h-[2.5em] text-[11px] leading-snug text-[var(--color-text-secondary)]">
          {item.description ?? item.category}
        </p>

        <div className="mt-2 flex flex-col gap-1 text-[10px] text-[var(--color-text-secondary)]">
          {item.pickup_location ? (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin size={10} className="flex-none" aria-hidden="true" />
              <span className="truncate">
                Pickup: {item.pickup_location}
              </span>
            </span>
          ) : null}
          {activeRequest ? (
            <>
              <span className="inline-flex min-w-0 items-center gap-1">
                <UserRound size={10} className="flex-none" aria-hidden="true" />
                <span className="truncate">
                  Borrowed by {activeRequest.borrower_name}
                </span>
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={10} aria-hidden="true" />
                Due {formatDate(activeRequest.return_date)}
              </span>
            </>
          ) : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[10px] text-[var(--color-text-secondary)]">
            <UserAvatar
              name={item.owner?.name ?? "?"}
              src={item.owner?.avatar_url}
              size={18}
            />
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

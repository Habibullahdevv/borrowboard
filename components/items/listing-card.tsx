import Link from "next/link";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/category-icon";
import { StatusBadge } from "@/components/status-badge";
import { DeleteItemButton } from "@/components/items/delete-item-button";
import { RequestActionButton } from "@/components/requests/request-action-button";
import { formatDate, isDueSoon } from "@/lib/status";
import type { ItemWithOwner, RequestOverviewRow } from "@/types";

export function ListingCard({
  item,
  activeRequest,
}: {
  item: ItemWithOwner;
  activeRequest?: RequestOverviewRow;
}) {
  return (
    <article className="flex flex-col rounded-[12px] border border-[var(--color-border)] bg-white p-3.5 shadow-[var(--shadow-card)]">
      <div className="flex items-start justify-between gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-[9px] bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
          <CategoryIcon category={item.category} size={18} />
        </span>
        <div className="flex flex-wrap justify-end gap-1">
          <StatusBadge status={item.status} />
          {activeRequest?.is_overdue ? (
            <StatusBadge
              status="overdue"
              daysOverdue={activeRequest.days_overdue}
            />
          ) : activeRequest && isDueSoon(activeRequest.status, activeRequest.return_date) ? (
            <StatusBadge status="due_soon" />
          ) : null}
        </div>
      </div>

      <h3 className="mt-2.5 line-clamp-1 text-[13px] font-semibold text-[var(--color-text)]">
        <Link href={`/items/${item.id}`} className="hover:underline">
          {item.name}
        </Link>
      </h3>
      <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[var(--color-text-secondary)]">
        {item.description ?? item.category}
      </p>

      {activeRequest ? (
        <p className="mt-2 text-[10px] leading-relaxed text-[var(--color-text-secondary)]">
          Borrower:{" "}
          <strong className="font-semibold text-[var(--color-text)]">
            {activeRequest.borrower_name}
          </strong>
          {" · "}Due {formatDate(activeRequest.return_date)}
        </p>
      ) : (
        <p className="mt-2 text-[10px] text-[var(--color-text-muted)]">
          Available to request
        </p>
      )}

      <div className="mt-3 flex items-center gap-1.5 border-t border-[var(--color-divider)] pt-2.5">
        {activeRequest ? (
          <RequestActionButton
            kind="return"
            requestId={activeRequest.id}
            itemName={item.name}
          />
        ) : (
          <>
            <Button asChild variant="outline" size="sm" className="flex-1">
              <Link href={`/items/${item.id}/edit`}>
                <Pencil size={12} aria-hidden="true" />
                Edit
              </Link>
            </Button>
            <DeleteItemButton
              itemId={item.id}
              itemName={item.name}
              size="sm"
            />
          </>
        )}
      </div>
    </article>
  );
}

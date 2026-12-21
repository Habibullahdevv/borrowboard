import Link from "next/link";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ItemImage } from "@/components/items/item-image";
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
    <article className="flex flex-col overflow-hidden rounded-[12px] border border-[var(--color-border)] bg-white shadow-[var(--shadow-card)]">
      <div className="relative m-3 mb-0 grid h-[128px] place-items-center overflow-hidden rounded-[9px] bg-[var(--color-surface-subtle)]">
        <ItemImage
          src={item.image_url}
          seed={item.id}
          className="h-[128px] w-full object-cover"
        />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          <StatusBadge status={item.status} />
          {activeRequest?.is_overdue ? (
            <StatusBadge
              status="overdue"
              daysOverdue={activeRequest.days_overdue}
            />
          ) : activeRequest &&
            isDueSoon(activeRequest.status, activeRequest.return_date) ? (
            <StatusBadge status="due_soon" />
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <h3 className="line-clamp-1 text-[13px] font-semibold text-[var(--color-text)]">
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

        <div className="mt-auto flex items-center gap-1.5 border-t border-[var(--color-divider)] pt-2.5 mt-3">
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
      </div>
    </article>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin, Pencil } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { UserAvatar } from "@/components/user-avatar";
import { ItemImage } from "@/components/items/item-image";
import { DeleteItemButton } from "@/components/items/delete-item-button";
import { RequestActionButton } from "@/components/requests/request-action-button";
import { RequestItemForm } from "@/components/requests/request-item-form";
import {
  BackLink,
  RequestRow,
  RequestSection,
} from "@/components/requests/request-row";
import { getCurrentUser } from "@/lib/current-user";
import {
  getApprovedRequestForItem,
  getItemById,
  getMyPendingRequestForItem,
  getRequestsForItem,
  getTrustScores,
} from "@/lib/queries";
import { formatDate } from "@/lib/status";

export const metadata: Metadata = { title: "Item" };

export default async function ItemDetailPage({
  params,
}: PageProps<"/items/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const user = await getCurrentUser();
  const item = await getItemById(id);
  if (!item) notFound();

  const isOwner = item.owner_id === user.id;
  const [approved, myPending, ownerRequests] = await Promise.all([
    getApprovedRequestForItem(item.id),
    isOwner ? Promise.resolve(null) : getMyPendingRequestForItem(item.id, user.id),
    isOwner ? getRequestsForItem(item.id) : Promise.resolve([]),
  ]);
  const trustScores = await getTrustScores(
    ownerRequests.map((request) => request.borrower_id),
  );

  const pendingRequests = ownerRequests.filter((r) => r.status === "pending");
  const historyRequests = ownerRequests.filter((r) => r.status !== "pending");

  return (
    <div className="page-content">
      <div className="mb-4">
        <BackLink href="/browse" label="Back to marketplace" />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <article className="overflow-hidden rounded-[12px] border border-[var(--color-border)] bg-white shadow-[var(--shadow-card)]">
            <div className="relative grid min-h-[200px] place-items-center overflow-hidden bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
              <ItemImage
                src={item.image_url}
                seed={item.id}
                className="max-h-[280px] w-full object-cover"
              />
              <div className="absolute top-3 left-3 flex gap-1.5">
                <StatusBadge status={item.status} />
                {approved?.is_overdue ? (
                  <StatusBadge
                    status="overdue"
                    daysOverdue={approved.days_overdue}
                  />
                ) : null}
              </div>
            </div>

            <div className="p-5">
              <h1 className="text-xl font-bold tracking-[-0.5px] text-[var(--color-text)]">
                {item.name}
              </h1>
              <p className="mt-1 text-[11px] font-medium text-[var(--color-primary)]">
                {item.category}
              </p>
              <p className="mt-3 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                {item.description ?? "No description provided."}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--color-divider)] pt-3 text-[11px] text-[var(--color-text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <UserAvatar
                    name={item.owner?.name ?? "?"}
                    size={20}
                  />
                  Owned by{" "}
                  <strong className="font-semibold text-[var(--color-text)]">
                    {item.owner?.name ?? "Unknown"}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={13} aria-hidden="true" />
                  Listed {formatDate(item.created_at)}
                </span>
                {item.pickup_location ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={13} aria-hidden="true" />
                    Pickup: {item.pickup_location}
                  </span>
                ) : null}
              </div>
            </div>
          </article>

          {isOwner ? (
            <div className="flex flex-col gap-4">
              <RequestSection
                title="Pending requests"
                description="Approve one student to lend the item out."
              >
                {pendingRequests.length === 0 ? (
                  <p className="px-2 py-5 text-center text-[11px] text-[var(--color-text-muted)]">
                    No pending requests right now.
                  </p>
                ) : (
                  pendingRequests.map((request) => (
                    <RequestRow
                      key={request.id}
                      request={request}
                      perspective="owner"
                      borrowerTrust={trustScores[request.borrower_id]}
                      actions={
                        <>
                          <RequestActionButton
                            kind="approve"
                            requestId={request.id}
                            itemName={request.item_name}
                          />
                          <RequestActionButton
                            kind="decline"
                            requestId={request.id}
                            itemName={request.item_name}
                          />
                        </>
                      }
                    />
                  ))
                )}
              </RequestSection>

              <RequestSection
                title="Borrowing history"
                description="Approved, returned and declined requests."
              >
                {historyRequests.length === 0 ? (
                  <p className="px-2 py-5 text-center text-[11px] text-[var(--color-text-muted)]">
                    No history yet.
                  </p>
                ) : (
                  historyRequests.map((request) => (
                    <RequestRow
                      key={request.id}
                      request={request}
                      perspective="owner"
                      borrowerTrust={trustScores[request.borrower_id]}
                      actions={
                        request.status === "approved" ? (
                          <RequestActionButton
                            kind="return"
                            requestId={request.id}
                            itemName={request.item_name}
                          />
                        ) : undefined
                      }
                    />
                  ))
                )}
              </RequestSection>
            </div>
          ) : null}
        </div>

        <aside className="flex flex-col gap-4 rounded-[12px] border border-[var(--color-border)] bg-white p-4 shadow-[var(--shadow-card)] lg:sticky lg:top-[76px]">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.06em] text-[var(--color-text-muted)] uppercase">
              Availability
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <StatusBadge status={item.status} />
              {approved?.is_overdue ? (
                <StatusBadge
                  status="overdue"
                  daysOverdue={approved.days_overdue}
                />
              ) : null}
            </div>
            {item.status === "lent_out" && approved ? (
              <p className="mt-2 text-[11px] leading-relaxed text-[var(--color-text-secondary)]">
                Currently lent to{" "}
                <strong className="font-semibold text-[var(--color-text)]">
                  {approved.borrower_name}
                </strong>{" "}
                until {formatDate(approved.return_date)}.
              </p>
            ) : (
              <p className="mt-2 text-[11px] leading-relaxed text-[var(--color-text-secondary)]">
                This item is available to request from its owner.
              </p>
            )}
          </div>

          <div className="border-t border-[var(--color-divider)] pt-3">
            {isOwner ? (
              <div className="flex flex-col gap-2">
                <p className="text-[11px] text-[var(--color-text-secondary)]">
                  You own this item.
                </p>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm" className="flex-1">
                    <Link href={`/items/${item.id}/edit`}>
                      <Pencil size={12} aria-hidden="true" />
                      Edit
                    </Link>
                  </Button>
                  <DeleteItemButton
                    itemId={item.id}
                    itemName={item.name}
                    onDeletedHref="/my-stuff"
                  />
                </div>
              </div>
            ) : myPending ? (
              <div className="rounded-[9px] border border-[var(--color-warning-border)] bg-[var(--color-warning-soft)] p-3 text-[11px] text-[var(--color-warning)]">
                Your request is pending approval until{" "}
                {formatDate(myPending.return_date)}.
              </div>
            ) : item.status === "available" ? (
              <RequestItemForm itemId={item.id} />
            ) : (
              <div className="rounded-[9px] border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3 text-[11px] leading-relaxed text-[var(--color-text-secondary)]">
                This item is currently lent out. It will be requestable again
                once the owner marks it as returned.
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

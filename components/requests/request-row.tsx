import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ItemImage } from "@/components/items/item-image";
import { StatusBadge } from "@/components/status-badge";
import { TrustChip } from "@/components/trust-meter";
import { UserAvatar } from "@/components/user-avatar";
import { formatDate, isDueSoon } from "@/lib/status";
import type { RequestOverviewRow } from "@/types";
import type { ReactNode } from "react";

interface RequestRowProps {
  request: RequestOverviewRow;
  perspective: "owner" | "borrower";
  actions?: ReactNode;
  borrowerTrust?: number;
}

export function RequestRow({
  request,
  perspective,
  actions,
  borrowerTrust,
}: RequestRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-[var(--color-divider)] px-2 py-3 last:border-0 sm:flex-nowrap">
      <span className="h-11 w-11 flex-none overflow-hidden rounded-[9px] bg-[var(--color-surface-subtle)]">
        <ItemImage
          src={request.image_url}
          seed={request.item_id}
          width={88}
          height={88}
          className="h-11 w-11 object-cover"
        />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href={`/items/${request.item_id}`}
            className="truncate text-xs font-semibold text-[var(--color-text)] hover:underline"
          >
            {request.item_name}
          </Link>
          <StatusBadge status={request.status} />
          {request.is_overdue ? (
            <StatusBadge
              status="overdue"
              daysOverdue={request.days_overdue}
            />
          ) : isDueSoon(request.status, request.return_date) ? (
            <StatusBadge status="due_soon" />
          ) : null}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-[var(--color-text-secondary)]">
          <UserAvatar
            name={
              perspective === "owner"
                ? request.borrower_name
                : request.owner_name
            }
            src={
              perspective === "owner"
                ? request.borrower_avatar_url
                : request.owner_avatar_url
            }
            size={14}
          />
          <span>
            {perspective === "owner"
              ? `Borrower: ${request.borrower_name}`
              : `Owner: ${request.owner_name}`}
          </span>
          {perspective === "owner" && typeof borrowerTrust === "number" ? (
            <TrustChip score={borrowerTrust} />
          ) : null}
          <span>· Return by {formatDate(request.return_date)}</span>
        </div>
      </div>
      {actions ? (
        <div className="flex flex-none items-center gap-1.5">{actions}</div>
      ) : null}
    </div>
  );
}

export function RequestSection({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="rounded-[12px] border border-[var(--color-border)] bg-white shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--color-divider)] px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-text)]">
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-[11px] text-[var(--color-text-secondary)]">
              {description}
            </p>
          ) : null}
        </div>
        {action}
      </div>
      <div className="px-2 py-1">{children}</div>
    </section>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
    >
      <ArrowLeft size={12} aria-hidden="true" />
      {label}
    </Link>
  );
}

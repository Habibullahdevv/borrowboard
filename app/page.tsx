import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  HandCoins,
  Inbox,
  Package,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { AttentionActions } from "@/components/dashboard/attention-actions";
import { TrustMeter } from "@/components/trust-meter";
import { RequestActionButton } from "@/components/requests/request-action-button";
import { RequestRow, RequestSection } from "@/components/requests/request-row";
import { getCurrentUser } from "@/lib/current-user";
import { getDashboardData, getTrustScores } from "@/lib/queries";
import { formatDate, daysUntilDue } from "@/lib/status";

export const metadata: Metadata = { title: "Dashboard" };

function StatCard({
  icon: Icon,
  label,
  value,
  description,
  tone = "primary",
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  description: string;
  tone?: "primary" | "success" | "danger";
}) {
  const toneClass =
    tone === "danger"
      ? "bg-[var(--color-danger-soft)] text-[var(--color-danger)]"
      : tone === "success"
        ? "bg-[var(--color-success-soft)] text-[var(--color-success)]"
        : "bg-[var(--color-primary-soft)] text-[var(--color-primary)]";

  return (
    <div className="flex min-h-[104px] items-start gap-3 rounded-[12px] border border-[var(--color-border)] bg-white p-4 shadow-[var(--shadow-card)]">
      <span
        className={`grid h-[34px] w-[34px] flex-none place-items-center rounded-[9px] ${toneClass}`}
      >
        <Icon size={16} strokeWidth={1.9} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`text-[23px] leading-[1.1] font-bold tracking-[-0.6px] ${
            tone === "danger"
              ? "text-[var(--color-danger)]"
              : "text-[var(--color-text)]"
          }`}
        >
          {value}
        </p>
        <p className="mt-1.5 text-[10px] font-medium tracking-[0.035em] text-[var(--color-text-secondary)] uppercase">
          {label}
        </p>
        <p className="mt-0.5 text-[10px] leading-snug text-[var(--color-text-muted)]">
          {description}
        </p>
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const data = await getDashboardData(user.id);
  const trustScores = await getTrustScores([
    user.id,
    ...data.incoming.map((request) => request.borrower_id),
    ...data.lentRequests.map((request) => request.borrower_id),
  ]);
  const myTrust = trustScores[user.id] ?? 100;
  const attentionOverdue = data.overdueRequests.filter(
    (request) => request.owner_acknowledged_state !== "overdue",
  );
  const attentionDueSoon = data.dueSoonRequests.filter(
    (request) => request.owner_acknowledged_state !== "due_soon",
  );

  return (
    <div className="page-content">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-[-0.75px] text-[var(--color-text)]">
          Hello, {user.name}!
        </h1>
        <p className="mt-1.5 text-[13px] text-[var(--color-text-secondary)]">
          Here is what&apos;s happening in your borrow board today.
        </p>
      </div>

      <div className="mb-7 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          icon={Package}
          label="My Items"
          value={data.myItems}
          description="Items you have listed"
        />
        <StatCard
          icon={CheckCircle2}
          label="Available"
          value={data.available}
          description="Ready to be requested"
          tone="success"
        />
        <StatCard
          icon={HandCoins}
          label="Active Lent"
          value={data.activeLent}
          description="Currently with borrowers"
        />
        <StatCard
          icon={AlertTriangle}
          label="Overdue"
          value={data.overdue}
          description="Past their return date"
          tone="danger"
        />
      </div>

      <section className="mb-7 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[12px] border border-[var(--color-border)] bg-white p-4 shadow-[var(--shadow-card)]">
        <div className="flex min-w-[180px] items-center gap-2.5">
          <span className="grid h-[34px] w-[34px] place-items-center rounded-[9px] bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
            <ShieldCheck size={16} strokeWidth={1.9} aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold text-[var(--color-text)]">
              Your trust meter
            </p>
            <p className="text-[10px] text-[var(--color-text-muted)]">
              As a borrower on campus
            </p>
          </div>
        </div>
        <TrustMeter score={myTrust} className="min-w-[220px] max-w-sm flex-1" />
        <p className="max-w-[320px] text-[10px] leading-relaxed text-[var(--color-text-secondary)]">
          Owners see this score on your requests. Returning on time keeps it
          green; late returns and overdue items move it towards red.
        </p>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(260px,0.85fr)]">
        <RequestSection
          title="Incoming Requests"
          description="Pending requests for your items."
          action={
            <Link
              href="/requests"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-primary)] hover:underline"
            >
              View all inbox
              <ArrowRight size={11} aria-hidden="true" />
            </Link>
          }
        >
          {data.incoming.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No incoming requests"
              description="When someone requests one of your items, it will appear here for approval."
            />
          ) : (
            data.incoming.map((request) => (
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

        <section>
          <div className="mb-3.5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-[-0.25px] text-[var(--color-text)]">
              Attention Needed
            </h2>
          </div>
          {attentionOverdue.length === 0 && attentionDueSoon.length === 0 ? (
            <div className="rounded-[12px] border border-[var(--color-success-border)] bg-[var(--color-success-soft)] p-4">
              <p className="flex items-center gap-2 text-[11px] font-semibold text-[var(--color-success)]">
                <CheckCircle2 size={13} aria-hidden="true" />
                Everything is on time
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-[var(--color-text-secondary)]">
                No items need attention right now.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {attentionOverdue.map((request) => (
                <div
                  key={request.id}
                  className="rounded-[12px] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] p-3.5"
                >
                  <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.04em] text-[var(--color-danger)] uppercase">
                    <AlertTriangle size={12} aria-hidden="true" />
                    Overdue · {request.days_overdue}{" "}
                    {request.days_overdue === 1 ? "day" : "days"} late
                  </p>
                  <p className="mt-2 text-xs font-semibold text-[var(--color-text)]">
                    {request.item_name}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[var(--color-text-secondary)]">
                    Borrower: {request.borrower_name} · Due{" "}
                    {formatDate(request.return_date)}
                  </p>
                  <Link
                    href={`/items/${request.item_id}`}
                    className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--color-danger)] hover:underline"
                  >
                    View details
                    <ArrowRight size={10} aria-hidden="true" />
                  </Link>
                  <AttentionActions requestId={request.id} state="overdue" />
                </div>
              ))}
              {attentionDueSoon.map((request) => {
                const days = daysUntilDue(request.return_date);
                return (
                  <div
                    key={request.id}
                    className="rounded-[12px] border border-[var(--color-warning-border)] bg-[var(--color-warning-soft)] p-3.5"
                  >
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.04em] text-[var(--color-warning)] uppercase">
                      <Clock3 size={12} aria-hidden="true" />
                      Due soon ·{" "}
                      {days === 0 ? "today" : `in ${days} ${days === 1 ? "day" : "days"}`}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-[var(--color-text)]">
                      {request.item_name}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[var(--color-text-secondary)]">
                      Borrower: {request.borrower_name} · Due{" "}
                      {formatDate(request.return_date)}
                    </p>
                    <Link
                      href={`/items/${request.item_id}`}
                      className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--color-warning)] hover:underline"
                    >
                      View details
                      <ArrowRight size={10} aria-hidden="true" />
                    </Link>
                    <AttentionActions requestId={request.id} state="due_soon" />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <div className="mt-5">
        <RequestSection
          title="Lent Out"
          description="Who has your items right now, their trust score and when it is due back."
          action={
            <Link
              href="/my-stuff"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-primary)] hover:underline"
            >
              Manage in My Stuff
              <ArrowRight size={11} aria-hidden="true" />
            </Link>
          }
        >
          {data.lentRequests.length === 0 ? (
            <EmptyState
              icon={HandCoins}
              title="Nothing lent out"
              description="When you approve a request, the borrower, trust score and due date appear here."
            />
          ) : (
            data.lentRequests.map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                perspective="owner"
                borrowerTrust={trustScores[request.borrower_id]}
                actions={
                  <RequestActionButton
                    kind="return"
                    requestId={request.id}
                    itemName={request.item_name}
                  />
                }
              />
            ))
          )}
        </RequestSection>
      </div>

      <div className="mt-5">
        <RequestSection
          title="Recent Activity"
          description="Latest requests involving you."
        >
          {data.recent.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No activity yet"
              description="Requests you send or receive will show up here."
            />
          ) : (
            data.recent.map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                perspective={request.owner_id === user.id ? "owner" : "borrower"}
              />
            ))
          )}
        </RequestSection>
      </div>
    </div>
  );
}

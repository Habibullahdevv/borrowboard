import type { Metadata } from "next";
import { Inbox } from "lucide-react";
import { TabLinks } from "@/components/tabs-links";
import { EmptyState } from "@/components/empty-state";
import { RequestActionButton } from "@/components/requests/request-action-button";
import { RequestRow } from "@/components/requests/request-row";
import { getCurrentUser } from "@/lib/current-user";
import { getOwnerRequests, getTrustScores } from "@/lib/queries";

export const metadata: Metadata = { title: "Requests" };

const TABS = ["all", "pending", "approved", "declined", "returned"] as const;
type Tab = (typeof TABS)[number];

export default async function RequestsPage({
  searchParams,
}: PageProps<"/requests">) {
  const sp = await searchParams;
  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : "all";

  const user = await getCurrentUser();
  const requests = await getOwnerRequests(user.id);
  const trustScores = await getTrustScores(
    requests.map((request) => request.borrower_id),
  );

  const counts = {
    pending: requests.filter((r) => r.status === "pending").length,
    approved: requests.filter((r) => r.status === "approved").length,
    declined: requests.filter((r) => r.status === "declined").length,
    returned: requests.filter((r) => r.status === "returned").length,
  };

  const filtered =
    tab === "all" ? requests : requests.filter((r) => r.status === tab);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <h1 className="page-title">Requests Inbox</h1>
          <p className="page-description">
            Manage incoming borrow requests from fellow students.
          </p>
        </div>
        <div className="flex items-center gap-5 text-right">
          <div>
            <p className="text-lg font-bold text-[var(--color-text)]">
              {requests.length}
            </p>
            <p className="text-[10px] font-medium tracking-[0.04em] text-[var(--color-text-muted)] uppercase">
              Total
            </p>
          </div>
          <div>
            <p className="text-lg font-bold text-[var(--color-warning)]">
              {counts.pending}
            </p>
            <p className="text-[10px] font-medium tracking-[0.04em] text-[var(--color-text-muted)] uppercase">
              Pending
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-[12px] border border-[var(--color-border)] bg-white shadow-[var(--shadow-card)]">
        <div className="px-4 pt-1">
          <TabLinks
            basePath="/requests"
            active={tab}
            tabs={[
              { value: "all", label: "All", count: requests.length },
              { value: "pending", label: "Pending", count: counts.pending },
              { value: "approved", label: "Approved", count: counts.approved },
              { value: "declined", label: "Declined", count: counts.declined },
              { value: "returned", label: "Returned", count: counts.returned },
            ]}
          />
        </div>

        <div className="px-2 py-1">
          {filtered.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No requests here"
              description="There are no requests in this category yet. When students request your items they will appear here."
            />
          ) : (
            filtered.map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                perspective="owner"
                borrowerTrust={trustScores[request.borrower_id]}
                actions={
                  request.status === "pending" ? (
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
                  ) : request.status === "approved" ? (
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
        </div>
      </div>
    </div>
  );
}

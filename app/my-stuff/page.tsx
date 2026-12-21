import type { Metadata } from "next";
import Link from "next/link";
import { HandCoins, History, Inbox, Package, PackageOpen, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TabLinks } from "@/components/tabs-links";
import { EmptyState } from "@/components/empty-state";
import { ListingCard } from "@/components/items/listing-card";
import { RequestActionButton } from "@/components/requests/request-action-button";
import { RequestRow, RequestSection } from "@/components/requests/request-row";
import { getCurrentUser } from "@/lib/current-user";
import { getMyStuffData, getTrustScores } from "@/lib/queries";

export const metadata: Metadata = { title: "My Stuff" };

const STATUS_TABS = ["all", "available", "lent_out"] as const;
type StatusTab = (typeof STATUS_TABS)[number];

export default async function MyStuffPage({
  searchParams,
}: PageProps<"/my-stuff">) {
  const sp = await searchParams;
  const statusTab: StatusTab = STATUS_TABS.includes(sp.status as StatusTab)
    ? (sp.status as StatusTab)
    : "all";

  const user = await getCurrentUser();
  const data = await getMyStuffData(user.id);
  const trustScores = await getTrustScores(
    [...data.incoming, ...data.lent, ...data.history]
      .filter((request) => request.owner_id === user.id)
      .map((request) => request.borrower_id),
  );

  const activeByItem = new Map(data.lent.map((r) => [r.item_id, r]));
  const overdueCount = [...data.lent, ...data.borrowed].filter(
    (request) => request.is_overdue,
  ).length;
  const listings =
    statusTab === "all"
      ? data.listings
      : data.listings.filter((item) => item.status === statusTab);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <h1 className="page-title">My Stuff</h1>
          <p className="page-description">
            Manage your inventory and track lending activity.
          </p>
        </div>
        <Button asChild>
          <Link href="/items/new">
            <Plus size={14} aria-hidden="true" />
            Add New Item
          </Link>
        </Button>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Incoming",
            value: data.incoming.length,
            className: "bg-[var(--color-warning-soft)]",
            valueClass: "text-[var(--color-warning)]",
          },
          {
            label: "Lent out",
            value: data.lent.length,
            className: "bg-[var(--color-info-soft)]",
            valueClass: "text-[var(--color-info)]",
          },
          {
            label: "Borrowed",
            value: data.borrowed.length,
            className: "bg-white",
            valueClass: "text-[var(--color-text)]",
          },
          {
            label: "Overdue",
            value: overdueCount,
            className: "bg-[var(--color-danger-soft)]",
            valueClass: "text-[var(--color-danger)]",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`rounded-[12px] border border-[var(--color-border)] p-3 shadow-[var(--shadow-card)] ${stat.className}`}
          >
            <p
              className={`text-xl leading-none font-bold ${stat.valueClass}`}
            >
              {stat.value}
            </p>
            <p className="mt-1.5 text-[9px] font-semibold tracking-[0.06em] text-[var(--color-text-secondary)] uppercase">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      <section className="mb-6 rounded-[12px] border border-[var(--color-border)] bg-white shadow-[var(--shadow-card)]">
        <div className="px-4 pt-1">
          <TabLinks
            basePath="/my-stuff"
            paramName="status"
            active={statusTab}
            tabs={[
              { value: "all", label: "All Items", count: data.listings.length },
              {
                value: "available",
                label: "Available",
                count: data.listings.filter((i) => i.status === "available")
                  .length,
              },
              {
                value: "lent_out",
                label: "Lent Out",
                count: data.listings.filter((i) => i.status === "lent_out")
                  .length,
              },
            ]}
          />
        </div>
        <div className="p-4">
          {listings.length === 0 ? (
            <EmptyState
              icon={PackageOpen}
              title="No items here"
              description="List your first item and it will show up here and on the marketplace."
              action={
                <Button asChild size="sm">
                  <Link href="/items/new">List an item</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {listings.map((item) => (
                <ListingCard
                  key={item.id}
                  item={item}
                  activeRequest={activeByItem.get(item.id)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <RequestSection
          title="Incoming Requests"
          description="Students waiting for your approval."
        >
          {data.incoming.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No pending requests"
              description="New requests for your items will appear here."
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

        <RequestSection
          title="Items I've Lent"
          description="Active lendings you can mark as returned."
        >
          {data.lent.length === 0 ? (
            <EmptyState
              icon={HandCoins}
              title="Nothing lent out"
              description="Approved requests will show here while items are with borrowers."
            />
          ) : (
            data.lent.map((request) => (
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

        <RequestSection
          title="Items I've Borrowed"
          description="Items currently in your hands."
        >
          {data.borrowed.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Nothing borrowed"
              description="Items you borrow from other students will show here."
            />
          ) : (
            data.borrowed.map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                perspective="borrower"
              />
            ))
          )}
        </RequestSection>

        <RequestSection
          title="My Pending Requests"
          description="Requests you sent that await an owner's decision."
        >
          {data.myPending.length === 0 ? (
            <EmptyState
              icon={Send}
              title="No pending requests"
              description="Request an item from the marketplace and track it here."
            />
          ) : (
            data.myPending.map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                perspective="borrower"
              />
            ))
          )}
        </RequestSection>
      </div>

      <div className="mt-4">
        <RequestSection
          title="History"
          description="Recently returned items."
        >
          {data.history.length === 0 ? (
            <EmptyState
              icon={History}
              title="No history yet"
              description="Returned lendings will be kept here for reference."
            />
          ) : (
            data.history.map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                perspective={request.owner_id === user.id ? "owner" : "borrower"}
                borrowerTrust={
                  request.owner_id === user.id
                    ? trustScores[request.borrower_id]
                    : undefined
                }
              />
            ))
          )}
        </RequestSection>
      </div>
    </div>
  );
}

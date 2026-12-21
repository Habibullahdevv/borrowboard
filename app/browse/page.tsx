import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PackageSearch, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ItemCard } from "@/components/items/item-card";
import { EmptyState } from "@/components/empty-state";
import { BrowseSearchInput } from "@/components/browse/search-input";
import { SortSelect } from "@/components/browse/sort-select";
import { getApprovedRequestsForItems, getMarketplaceItems } from "@/lib/queries";
import { CATEGORIES, type Category } from "@/types";

export const metadata: Metadata = { title: "Marketplace" };

type Availability = "all" | "available" | "lent_out";

function FilterLink({
  href,
  selected,
  children,
}: {
  href: string;
  selected: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex min-h-[29px] items-center gap-2 text-[11px] transition-colors ${
        selected
          ? "font-semibold text-[var(--color-primary)]"
          : "text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
      }`}
    >
      {children}
    </Link>
  );
}

export default async function BrowsePage({
  searchParams,
}: PageProps<"/browse">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const categoryParam = typeof sp.category === "string" ? sp.category : "";
  const category = CATEGORIES.includes(categoryParam as Category)
    ? (categoryParam as Category)
    : "";
  const availabilityParam =
    typeof sp.availability === "string" ? sp.availability : "all";
  const availability: Availability = (
    ["all", "available", "lent_out"] as const
  ).includes(availabilityParam as Availability)
    ? (availabilityParam as Availability)
    : "all";
  const sort = sp.sort === "name" ? "name" : "recent";

  const { items, count } = await getMarketplaceItems({
    q,
    category,
    availability,
    sort,
  });
  const approvedByItem = await getApprovedRequestsForItems(
    items.map((item) => item.id),
  );

  const current = { q, category, availability, sort };
  function href(updates: Partial<typeof current>): string {
    const merged = { ...current, ...updates };
    const params = new URLSearchParams();
    if (merged.q) params.set("q", merged.q);
    if (merged.category) params.set("category", merged.category);
    if (merged.availability !== "all") {
      params.set("availability", merged.availability);
    }
    if (merged.sort !== "recent") params.set("sort", merged.sort);
    const qs = params.toString();
    return qs ? `/browse?${qs}` : "/browse";
  }

  const hasFilters = Boolean(q) || Boolean(category) || availability !== "all";

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <h1 className="page-title">Marketplace</h1>
          <p className="page-description">
            Discover items shared by students across campus.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild>
            <Link href="/items/new">
              <Plus size={14} aria-hidden="true" />
              List an item
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-7 md:grid-cols-[190px_minmax(0,1fr)]">
        <aside aria-label="Filters" className="flex flex-wrap gap-6 md:flex-col md:gap-0">
          <div className="min-w-[150px] md:min-w-0">
            <h2 className="mb-2.5 text-[13px] font-semibold text-[var(--color-text)]">
              Categories
            </h2>
            <div className="flex flex-col">
              <FilterLink href={href({ category: "" })} selected={!category}>
                All Items
              </FilterLink>
              {CATEGORIES.map((cat) => (
                <FilterLink
                  key={cat}
                  href={href({ category: cat })}
                  selected={category === cat}
                >
                  {cat}
                </FilterLink>
              ))}
            </div>
          </div>

          <div className="min-w-[150px] md:mt-6 md:min-w-0">
            <h2 className="mb-2.5 text-[13px] font-semibold text-[var(--color-text)]">
              Availability
            </h2>
            <div className="flex flex-col">
              <FilterLink
                href={href({ availability: "all" })}
                selected={availability === "all"}
              >
                All items
              </FilterLink>
              <FilterLink
                href={href({ availability: "available" })}
                selected={availability === "available"}
              >
                Available now
              </FilterLink>
              <FilterLink
                href={href({ availability: "lent_out" })}
                selected={availability === "lent_out"}
              >
                Lent out
              </FilterLink>
            </div>
          </div>

          {hasFilters ? (
            <Link
              href="/browse"
              className="text-[11px] font-semibold text-[var(--color-primary)] hover:underline md:mt-6"
            >
              Clear all filters
            </Link>
          ) : null}
        </aside>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {(
              [
                { value: "all", label: "All items" },
                { value: "available", label: "Available now" },
                { value: "lent_out", label: "Lent out" },
              ] as const
            ).map((option) => (
              <Link
                key={option.value}
                href={href({ availability: option.value })}
                aria-current={
                  availability === option.value ? "true" : undefined
                }
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-colors ${
                  availability === option.value
                    ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                    : "border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)]"
                }`}
              >
                {option.label}
              </Link>
            ))}
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <BrowseSearchInput initialValue={q} />
            <SortSelect value={sort} />
          </div>

          <p className="mb-3 text-[11px] text-[var(--color-text-muted)]">
            Showing {count} {count === 1 ? "item" : "items"}
            {category ? ` in ${category}` : ""}
            {q ? ` matching “${q}”` : ""}
          </p>

          {items.length === 0 ? (
            <div className="rounded-[12px] border border-[var(--color-border)] bg-white">
              <EmptyState
                icon={PackageSearch}
                title="No items found"
                description="Try a different search term or clear the filters to see everything shared on campus."
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link href="/browse">Clear filters</Link>
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  activeRequest={approvedByItem[item.id]}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

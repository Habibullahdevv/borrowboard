import Link from "next/link";

export interface TabLink {
  value: string;
  label: string;
  count?: number;
}

export function TabLinks({
  tabs,
  active,
  basePath,
  paramName = "tab",
}: {
  tabs: TabLink[];
  active: string;
  basePath: string;
  paramName?: string;
}) {
  return (
    <div className="flex items-center gap-5 overflow-x-auto border-b border-[var(--color-border)]">
      {tabs.map((tab) => {
        const isActive = tab.value === active;
        const href =
          tab.value === "all"
            ? basePath
            : `${basePath}?${paramName}=${tab.value}`;
        return (
          <Link
            key={tab.value}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`relative inline-flex min-h-[39px] flex-none items-center gap-1.5 border-b-2 px-0.5 text-[11px] transition-colors ${
              isActive
                ? "border-[var(--color-primary)] font-semibold text-[var(--color-primary)]"
                : "border-transparent font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
            }`}
          >
            {tab.label}
            {typeof tab.count === "number" ? (
              <span
                className={`inline-grid h-[16px] min-w-[16px] place-items-center rounded-full px-1 text-[9px] font-semibold ${
                  isActive
                    ? "bg-[var(--color-primary)] text-white"
                    : "bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
                }`}
              >
                {tab.count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center p-6 text-center">
      <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]">
        <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <p className="mt-3 text-[13px] font-semibold text-[var(--color-text)]">
        {title}
      </p>
      <p className="mt-1 max-w-[320px] text-[11px] leading-relaxed text-[var(--color-text-secondary)]">
        {description}
      </p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

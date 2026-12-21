import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  HandCoins,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { BadgeStatus } from "@/types";

const STATUS_CONFIG: Record<
  BadgeStatus,
  { label: string; className: string; icon: typeof CheckCircle2 | null }
> = {
  available: {
    label: "Available",
    className: "status-available",
    icon: CheckCircle2,
  },
  lent_out: { label: "Lent Out", className: "status-lent-out", icon: HandCoins },
  pending: { label: "Pending", className: "status-pending", icon: Clock3 },
  approved: { label: "Approved", className: "status-lent-out", icon: HandCoins },
  declined: { label: "Declined", className: "status-declined", icon: XCircle },
  returned: { label: "Returned", className: "status-returned", icon: RotateCcw },
  overdue: { label: "Overdue", className: "status-overdue", icon: AlertTriangle },
  due_soon: { label: "Due soon", className: "status-pending", icon: Clock3 },
};

interface StatusBadgeProps {
  status: BadgeStatus;
  daysOverdue?: number;
  className?: string;
}

export function StatusBadge({
  status,
  daysOverdue,
  className = "",
}: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;
  const showDays = status === "overdue" && daysOverdue && daysOverdue > 0;

  return (
    <span className={`status-badge ${config.className} ${className}`.trim()}>
      {Icon ? <Icon size={11} strokeWidth={2.2} aria-hidden="true" /> : null}
      {config.label}
      {showDays ? ` · ${daysOverdue}d` : null}
    </span>
  );
}

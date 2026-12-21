import { differenceInCalendarDays, parseISO } from "date-fns";
import type { RequestStatus } from "@/types";

export interface TrustInput {
  status: RequestStatus;
  return_date: string;
  returned_at: string | null;
  is_overdue: boolean;
  days_overdue: number;
}

/**
 * Trust starts at 100 and drops with late returns and currently overdue
 * items. One day late is a small hit; repeated or long delays push the
 * meter towards red.
 *
 * - Late return: -15, plus -5 for each extra day (max -40 per return).
 * - Active overdue lending: -10, plus -5 for each extra day (max -40).
 */
export function trustScoreFor(rows: TrustInput[]): number {
  let score = 100;

  for (const row of rows) {
    if (row.status === "returned" && row.returned_at) {
      const daysLate = differenceInCalendarDays(
        parseISO(row.returned_at),
        parseISO(row.return_date),
      );
      if (daysLate > 0) score -= 15 + 5 * Math.min(daysLate - 1, 5);
    } else if (row.status === "approved" && row.is_overdue) {
      score -= 10 + 5 * Math.min(row.days_overdue - 1, 6);
    }
  }

  return Math.max(0, Math.min(100, score));
}

export interface TrustTier {
  label: string;
  color: string;
  description: string;
}

export function trustTier(score: number): TrustTier {
  if (score >= 80) {
    return {
      label: "Trustworthy",
      color: "var(--color-success)",
      description: "Returns on time",
    };
  }
  if (score >= 50) {
    return {
      label: "Caution",
      color: "var(--color-warning)",
      description: "Some late activity",
    };
  }
  return {
    label: "Low trust",
    color: "var(--color-danger)",
    description: "Repeated or long delays",
  };
}

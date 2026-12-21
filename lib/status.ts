import { differenceInCalendarDays, format, parseISO } from "date-fns";
import type { RequestStatus } from "@/types";

/** Days a request is overdue: approved and return_date before today. */
export function overdueDays(returnDate: string): number {
  const days = differenceInCalendarDays(new Date(), parseISO(returnDate));
  return days > 0 ? days : 0;
}

export function isOverdue(status: RequestStatus, returnDate: string): boolean {
  return status === "approved" && overdueDays(returnDate) > 0;
}

export function formatDate(date: string): string {
  return format(parseISO(date), "MMM d, yyyy");
}

export function formatDateTime(date: string): string {
  return format(parseISO(date), "MMM d, yyyy · h:mm a");
}

export function todayInputValue(): string {
  return format(new Date(), "yyyy-MM-dd");
}

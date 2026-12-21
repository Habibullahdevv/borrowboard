"use client";

import Link from "next/link";
import { useTransition } from "react";
import { formatDistanceToNow } from "date-fns";
import { Bell, CheckCheck } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/actions/notification-actions";
import type { NotificationRow } from "@/types";

interface NotificationsBellProps {
  notifications: NotificationRow[];
  unreadCount: number;
}

export function NotificationsBell({
  notifications,
  unreadCount,
}: NotificationsBellProps) {
  const [, startTransition] = useTransition();

  const markRead = (id: string) => {
    startTransition(() => {
      void markNotificationReadAction(id);
    });
  };

  const markAll = () => {
    startTransition(() => {
      void markAllNotificationsReadAction();
    });
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ""}`}
          className="relative inline-grid h-9 w-9 place-items-center rounded-[9px] border border-transparent text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
        >
          <Bell size={16} strokeWidth={1.9} aria-hidden="true" />
          {unreadCount > 0 ? (
            <span className="absolute -top-0.5 -right-0.5 inline-grid h-4 min-w-4 place-items-center rounded-full bg-[var(--color-danger)] px-1 text-[9px] leading-none font-semibold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[320px] p-0">
        <div className="flex items-center justify-between border-b border-[var(--color-divider)] px-3 py-2.5">
          <p className="text-xs font-semibold">Notifications</p>
          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={markAll}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--color-primary)] hover:underline"
            >
              <CheckCheck size={11} aria-hidden="true" />
              Mark all read
            </button>
          ) : null}
        </div>
        {notifications.length === 0 ? (
          <p className="px-3 py-6 text-center text-[11px] text-[var(--color-text-muted)]">
            No notifications yet.
          </p>
        ) : (
          <ul className="max-h-[320px] overflow-y-auto">
            {notifications.map((notification) => {
              const content = (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] leading-snug text-[var(--color-text)]">
                      {notification.message}
                    </span>
                    <span className="mt-1 block text-[10px] text-[var(--color-text-muted)]">
                      {formatDistanceToNow(new Date(notification.created_at), {
                        addSuffix: true,
                      })}
                    </span>
                  </span>
                  {!notification.read ? (
                    <span
                      className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-[var(--color-primary)]"
                      aria-label="Unread"
                    />
                  ) : null}
                </>
              );

              const rowClass = `flex w-full items-start gap-2.5 border-b border-[var(--color-divider)] px-3 py-2.5 text-left transition-colors last:border-0 hover:bg-[var(--color-surface-hover)] ${
                notification.read ? "" : "bg-[var(--color-primary-soft)]/40"
              }`;

              return (
                <li key={notification.id}>
                  {notification.item_id ? (
                    <Link
                      href={`/items/${notification.item_id}`}
                      onClick={() => {
                        if (!notification.read) markRead(notification.id);
                      }}
                      className={rowClass}
                    >
                      {content}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (!notification.read) markRead(notification.id);
                      }}
                      className={rowClass}
                    >
                      {content}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

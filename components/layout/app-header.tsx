import { GlobalSearch } from "@/components/layout/global-search";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NotificationsBell } from "@/components/layout/notifications-bell";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserSwitcher } from "@/components/layout/user-switcher";
import type { NotificationRow, UserRow } from "@/types";

interface AppHeaderProps {
  currentUser: UserRow;
  users: UserRow[];
  notifications: NotificationRow[];
  unreadCount: number;
  pendingCount: number;
}

export function AppHeader({
  currentUser,
  users,
  notifications,
  unreadCount,
  pendingCount,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex min-h-[60px] items-center justify-between gap-3 border-b border-[var(--color-divider)] bg-white/95 px-4 py-2 md:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <MobileNav pendingCount={pendingCount} />
        <GlobalSearch />
      </div>
      <div className="flex flex-none items-center gap-1.5">
        <ThemeToggle />
        <NotificationsBell
          notifications={notifications}
          unreadCount={unreadCount}
        />
        <UserSwitcher currentUser={currentUser} users={users} />
      </div>
    </header>
  );
}

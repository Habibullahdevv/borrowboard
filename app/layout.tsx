import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { connection } from "next/server";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { getAllUsers, getCurrentUser } from "@/lib/current-user";
import {
  getNotifications,
  getPendingRequestCount,
  getUnreadNotificationCount,
} from "@/lib/queries";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Every page is personalized per user, so blocking rendering is intentional.
export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "BorrowBoard",
    template: "%s · BorrowBoard",
  },
  description:
    "Campus borrowing and lending platform — lend, borrow and track returns across your university.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  await connection();
  const currentUser = await getCurrentUser();
  const [users, notifications, unreadCount, pendingCount] = await Promise.all([
    getAllUsers(),
    getNotifications(currentUser.id),
    getUnreadNotificationCount(currentUser.id),
    getPendingRequestCount(currentUser.id),
  ]);

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <ThemeProvider>
          <div className="min-h-screen bg-[var(--color-page)]">
            <AppSidebar pendingCount={pendingCount} />
            <div className="flex min-h-screen flex-col md:pl-[232px]">
              <AppHeader
                currentUser={currentUser}
                users={users}
                notifications={notifications}
                unreadCount={unreadCount}
                pendingCount={pendingCount}
              />
              <main className="flex-1">{children}</main>
            </div>
          </div>
          <Toaster position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}

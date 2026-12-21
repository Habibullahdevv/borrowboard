import type { Metadata } from "next";
import { Check, Database, Users } from "lucide-react";
import { UserAvatar } from "@/components/user-avatar";
import { getAllUsers, getCurrentUser } from "@/lib/current-user";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [currentUser, users] = await Promise.all([
    getCurrentUser(),
    getAllUsers(),
  ]);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-description">
            Your profile and the students sharing this BorrowBoard.
          </p>
        </div>
      </div>

      <div className="grid max-w-4xl items-start gap-5 lg:grid-cols-2">
        <section className="rounded-[12px] border border-[var(--color-border)] bg-white p-5 shadow-[var(--shadow-card)]">
          <h2 className="text-sm font-semibold text-[var(--color-text)]">
            Current profile
          </h2>
          <div className="mt-4 flex items-center gap-3">
            <UserAvatar
              name={currentUser.name}
              color={currentUser.avatar_color}
              size={44}
            />
            <div>
              <p className="text-[15px] font-semibold text-[var(--color-text)]">
                {currentUser.name}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                Student · Campus member
              </p>
            </div>
          </div>
          <p className="mt-4 border-t border-[var(--color-divider)] pt-3 text-[11px] leading-relaxed text-[var(--color-text-secondary)]">
            Use the user menu in the header to switch student or add a new one.
            This demo runs without passwords so every flow is quick to test.
          </p>
        </section>

        <section className="rounded-[12px] border border-[var(--color-border)] bg-white p-5 shadow-[var(--shadow-card)]">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text)]">
            <Users size={14} aria-hidden="true" />
            Students on BorrowBoard
          </h2>
          <ul className="mt-3 flex flex-col">
            {users.map((user) => (
              <li
                key={user.id}
                className="flex items-center gap-2.5 border-b border-[var(--color-divider)] py-2.5 last:border-0"
              >
                <UserAvatar name={user.name} color={user.avatar_color} size={24} />
                <span className="flex-1 text-xs font-medium text-[var(--color-text)]">
                  {user.name}
                </span>
                {user.id === currentUser.id ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--color-primary)]">
                    <Check size={11} aria-hidden="true" />
                    Current
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[12px] border border-[var(--color-border)] bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text)]">
            <Database size={14} aria-hidden="true" />
            About this build
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 text-[11px] sm:grid-cols-3">
            <div>
              <dt className="text-[var(--color-text-muted)]">Product</dt>
              <dd className="font-medium text-[var(--color-text)]">BorrowBoard</dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-muted)]">Stack</dt>
              <dd className="font-medium text-[var(--color-text)]">
                Next.js · Supabase · Tailwind
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-muted)]">Data</dt>
              <dd className="font-medium text-[var(--color-text)]">
                Live from the database
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}

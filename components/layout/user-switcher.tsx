"use client";

import { useActionState, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, UserPlus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserAvatar } from "@/components/user-avatar";
import {
  addStudentAction,
  switchUserAction,
} from "@/app/actions/user-actions";
import type { ActionState, UserRow } from "@/types";

const INITIAL_STATE: ActionState = { ok: false };

interface UserSwitcherProps {
  currentUser: UserRow;
  users: UserRow[];
}

export function UserSwitcher({ currentUser, users }: UserSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSwitching, startSwitching] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [state, formAction, isAdding] = useActionState(
    async (prev: ActionState, formData: FormData) => {
      const result = await addStudentAction(prev, formData);
      if (result.ok) {
        setDialogOpen(false);
        router.refresh();
      }
      return result;
    },
    INITIAL_STATE,
  );

  function handleSwitch(userId: string) {
    if (userId === currentUser.id) return;
    const formData = new FormData();
    formData.set("userId", userId);
    formData.set("redirectTo", pathname);
    startSwitching(() => {
      void switchUserAction(formData);
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            disabled={isSwitching}
            className="inline-flex cursor-pointer items-center gap-2 rounded-[9px] border border-transparent p-1 text-right transition-colors hover:bg-[var(--color-surface-hover)] disabled:opacity-60"
            aria-label={`Current user: ${currentUser.name}. Switch user`}
          >
            <span className="hidden flex-col items-end gap-px sm:flex">
              <span className="text-[9px] font-medium tracking-[0.07em] text-[var(--color-text-muted)] uppercase">
                Current user
              </span>
              <span className="text-[11px] font-semibold text-[var(--color-text)]">
                {isSwitching ? "Switching…" : currentUser.name}
              </span>
            </span>
            <UserAvatar
              name={currentUser.name}
              color={currentUser.avatar_color}
              src={currentUser.avatar_url}
            />
            <ChevronDown
              size={13}
              className="text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="text-[10px] font-semibold tracking-[0.07em] text-[var(--color-text-muted)] uppercase">
            Switch user
          </DropdownMenuLabel>
          {users.map((user) => (
            <DropdownMenuItem
              key={user.id}
              onSelect={() => handleSwitch(user.id)}
              className="gap-2 py-2"
            >
              <UserAvatar
                name={user.name}
                color={user.avatar_color}
                src={user.avatar_url}
                size={22}
              />
              <span className="flex-1 text-xs font-medium">{user.name}</span>
              {user.id === currentUser.id ? (
                <Check
                  size={13}
                  className="text-[var(--color-primary)]"
                  aria-hidden="true"
                />
              ) : null}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => setDialogOpen(true)}
            className="gap-2 py-2 text-xs font-medium"
          >
            <UserPlus size={14} aria-hidden="true" />
            Add student
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add a student</DialogTitle>
            <DialogDescription>
              Create a new student profile and switch to it right away.
            </DialogDescription>
          </DialogHeader>
          <form action={formAction} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="student-name">Full name</Label>
              <Input
                id="student-name"
                name="name"
                placeholder="e.g. Fatima Khan"
                autoComplete="off"
                aria-invalid={Boolean(state.fieldErrors?.name)}
              />
              {state.fieldErrors?.name ? (
                <p className="text-[11px] text-[var(--color-danger)]">
                  {state.fieldErrors.name[0]}
                </p>
              ) : null}
            </div>
            {state.error ? (
              <p className="text-[11px] text-[var(--color-danger)]">
                {state.error}
              </p>
            ) : null}
            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isAdding}>
                {isAdding ? "Adding…" : "Add student"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

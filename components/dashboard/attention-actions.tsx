"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { BellRing, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  acknowledgeWarningAction,
  sendReminderAction,
} from "@/app/actions/request-actions";

interface AttentionActionsProps {
  requestId: string;
  state: "due_soon" | "overdue";
}

export function AttentionActions({ requestId, state }: AttentionActionsProps) {
  const [pending, startTransition] = useTransition();

  const run = (
    action: () => Promise<{ ok: boolean; message?: string; error?: string }>,
  ) => {
    startTransition(async () => {
      const result = await action();
      if (result.ok) toast.success(result.message ?? "Done");
      else toast.error(result.error ?? "Something went wrong");
    });
  };

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => run(() => sendReminderAction(requestId))}
      >
        <BellRing size={11} aria-hidden="true" />
        Send reminder
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() => run(() => acknowledgeWarningAction(requestId, state))}
      >
        <Check size={11} aria-hidden="true" />
        Acknowledge
      </Button>
    </div>
  );
}

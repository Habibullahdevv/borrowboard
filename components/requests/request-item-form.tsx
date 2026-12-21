"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createRequestAction } from "@/app/actions/request-actions";
import type { ActionState } from "@/types";

const INITIAL_STATE: ActionState = { ok: false };

export function RequestItemForm({ itemId }: { itemId: string }) {
  const [state, formAction, pending] = useActionState(
    createRequestAction,
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) toast.success(state.message ?? "Request sent");
    else if (state.error) toast.error(state.error);
  }, [state]);

  if (state.ok) {
    return (
      <div className="rounded-[9px] border border-[var(--color-success-border)] bg-[var(--color-success-soft)] p-3 text-[11px] text-[var(--color-success)]">
        Request sent. The owner will review it and you will be notified.
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-2.5">
      <input type="hidden" name="itemId" value={itemId} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="return-date">Return date</Label>
        <Input
          id="return-date"
          name="returnDate"
          type="date"
          aria-invalid={Boolean(state.fieldErrors?.returnDate)}
        />
        <p className="text-[11px] text-[var(--color-text-muted)]">
          Any date is allowed, including past dates. The owner must approve
          before the item is lent to you.
        </p>
        {state.fieldErrors?.returnDate ? (
          <p className="text-[11px] text-[var(--color-danger)]">
            {state.fieldErrors.returnDate[0]}
          </p>
        ) : null}
      </div>
      {state.error ? (
        <p className="text-[11px] text-[var(--color-danger)]">{state.error}</p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? (
          <Loader2 size={14} className="animate-spin" aria-hidden="true" />
        ) : (
          <Send size={13} aria-hidden="true" />
        )}
        {pending ? "Sending request…" : "Request this item"}
      </Button>
    </form>
  );
}

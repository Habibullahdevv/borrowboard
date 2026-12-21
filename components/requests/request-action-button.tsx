"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, Loader2, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  approveRequestAction,
  declineRequestAction,
  markReturnedAction,
} from "@/app/actions/request-actions";

type Kind = "approve" | "decline" | "return";

const CONFIG = {
  approve: {
    label: "Approve",
    title: "Approve this request?",
    description:
      "The item becomes lent out to this student and all other pending requests for it are declined.",
    run: approveRequestAction,
    icon: Check,
    buttonVariant: "default" as const,
  },
  decline: {
    label: "Decline",
    title: "Decline this request?",
    description:
      "The requesting student is notified. The item stays available for others.",
    run: declineRequestAction,
    icon: X,
    buttonVariant: "outline" as const,
  },
  return: {
    label: "Mark as Returned",
    title: "Mark this item as returned?",
    description:
      "The item becomes available again and the borrower is notified.",
    run: markReturnedAction,
    icon: RotateCcw,
    buttonVariant: "secondary" as const,
  },
} satisfies Record<
  Kind,
  {
    label: string;
    title: string;
    description: string;
    run: (id: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
    icon: typeof Check;
    buttonVariant: "default" | "outline" | "secondary";
  }
>;

export function RequestActionButton({
  kind,
  requestId,
  itemName,
}: {
  kind: Kind;
  requestId: string;
  itemName: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const config = CONFIG[kind];
  const Icon = config.icon;

  const run = () => {
    setOpen(false);
    startTransition(async () => {
      const result = await config.run(requestId);
      if (result.ok) toast.success(result.message ?? "Done");
      else toast.error(result.error ?? "Something went wrong");
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          variant={config.buttonVariant}
          size="sm"
          disabled={pending}
          aria-label={`${config.label} for ${itemName}`}
        >
          {pending ? (
            <Loader2 size={12} className="animate-spin" aria-hidden="true" />
          ) : (
            <Icon size={12} aria-hidden="true" />
          )}
          {config.label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{config.title}</AlertDialogTitle>
          <AlertDialogDescription>
            “{itemName}” — {config.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button variant={config.buttonVariant} onClick={run}>
            {config.label}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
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
import { deleteItemAction } from "@/app/actions/item-actions";
import type { ActionState } from "@/types";

const INITIAL_STATE: ActionState = { ok: false };

export function DeleteItemButton({
  itemId,
  itemName,
  size = "sm",
  onDeletedHref = "/my-stuff",
}: {
  itemId: string;
  itemName: string;
  size?: "sm" | "default";
  onDeletedHref?: string;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    deleteItemAction,
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message ?? "Item deleted");
      router.push(onDeletedHref);
      router.refresh();
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state, router, onDeletedHref]);

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size={size}>
          <Trash2 size={13} aria-hidden="true" />
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{itemName}”?</AlertDialogTitle>
          <AlertDialogDescription>
            This also removes the item’s borrowing history. This action cannot
            be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form action={formAction}>
          <input type="hidden" name="itemId" value={itemId} />
          <AlertDialogFooter>
            <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? (
                <Loader2
                  size={13}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {pending ? "Deleting…" : "Delete item"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

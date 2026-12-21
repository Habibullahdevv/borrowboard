"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { getSupabase } from "@/lib/supabase/server";
import type { ActionState } from "@/types";

const requestIdSchema = z.uuid();

const createRequestSchema = z.object({
  itemId: z.uuid("Invalid item"),
  returnDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a return date"),
});

function revalidateRequestRoutes(): void {
  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/requests");
  revalidatePath("/my-stuff");
  revalidatePath("/items/[id]", "page");
}

export async function createRequestAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = createRequestSchema.safeParse({
    itemId: formData.get("itemId"),
    returnDate: formData.get("returnDate"),
  });

  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const user = await getCurrentUser();
  const { error } = await getSupabase().rpc("create_request", {
    p_item_id: parsed.data.itemId,
    p_borrower_id: user.id,
    p_return_date: parsed.data.returnDate,
  });

  if (error) return { ok: false, error: error.message };

  revalidateRequestRoutes();
  return { ok: true, message: "Request sent. The owner will review it." };
}

export async function approveRequestAction(
  requestId: string,
): Promise<ActionState> {
  const parsed = requestIdSchema.safeParse(requestId);
  if (!parsed.success) return { ok: false, error: "Invalid request" };

  const user = await getCurrentUser();
  const { error } = await getSupabase().rpc("approve_request", {
    p_request_id: parsed.data,
    p_actor_id: user.id,
  });

  if (error) return { ok: false, error: error.message };

  revalidateRequestRoutes();
  return { ok: true, message: "Request approved. The item is now lent out." };
}

export async function declineRequestAction(
  requestId: string,
): Promise<ActionState> {
  const parsed = requestIdSchema.safeParse(requestId);
  if (!parsed.success) return { ok: false, error: "Invalid request" };

  const user = await getCurrentUser();
  const { error } = await getSupabase().rpc("decline_request", {
    p_request_id: parsed.data,
    p_actor_id: user.id,
  });

  if (error) return { ok: false, error: error.message };

  revalidateRequestRoutes();
  return { ok: true, message: "Request declined." };
}

export async function markReturnedAction(
  requestId: string,
): Promise<ActionState> {
  const parsed = requestIdSchema.safeParse(requestId);
  if (!parsed.success) return { ok: false, error: "Invalid request" };

  const user = await getCurrentUser();
  const { error } = await getSupabase().rpc("mark_returned", {
    p_request_id: parsed.data,
    p_actor_id: user.id,
  });

  if (error) return { ok: false, error: error.message };

  revalidateRequestRoutes();
  return { ok: true, message: "Item marked as returned and available again." };
}

"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { getSupabase } from "@/lib/supabase/server";
import { formatDate } from "@/lib/status";
import type { ActionState, RequestOverviewRow } from "@/types";

const requestIdSchema = z.uuid();

interface ReminderRequest {
  id: string;
  item_id: string;
  item_name: string;
  owner_id: string;
  borrower_id: string;
  status: string;
  return_date: string;
  is_overdue: boolean;
  days_overdue: number;
}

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

export async function sendReminderAction(
  requestId: string,
): Promise<ActionState> {
  const parsed = requestIdSchema.safeParse(requestId);
  if (!parsed.success) return { ok: false, error: "Invalid request" };

  const user = await getCurrentUser();
  const supabase = getSupabase();

  const { data: request, error: fetchError } = await supabase
    .from("request_overview")
    .select(
      "id,item_id,item_name,owner_id,borrower_id,status,return_date,is_overdue,days_overdue",
    )
    .eq("id", parsed.data)
    .maybeSingle()
    .returns<ReminderRequest | null>();

  if (fetchError || !request) return { ok: false, error: "Request not found" };
  if (request.owner_id !== user.id) {
    return { ok: false, error: "Only the owner can send a reminder" };
  }
  if (request.status !== "approved") {
    return { ok: false, error: "This item is not currently lent out" };
  }

  const message = request.is_overdue
    ? `Reminder: "${request.item_name}" is ${request.days_overdue} day(s) overdue (due ${formatDate(request.return_date)}). Please return it to ${user.name}.`
    : `Reminder: "${request.item_name}" is due soon (${formatDate(request.return_date)}). Please return it on time to ${user.name}.`;

  const { error } = await supabase.from("notifications").insert({
    user_id: request.borrower_id,
    item_id: request.item_id,
    message,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  refresh();
  return { ok: true, message: "Reminder sent to the borrower" };
}

export async function acknowledgeWarningAction(
  requestId: string,
  warningState: "due_soon" | "overdue",
): Promise<ActionState> {
  const parsed = requestIdSchema.safeParse(requestId);
  if (!parsed.success) return { ok: false, error: "Invalid request" };

  const state = z.enum(["due_soon", "overdue"]).safeParse(warningState);
  if (!state.success) return { ok: false, error: "Invalid warning" };

  const user = await getCurrentUser();
  const supabase = getSupabase();

  const { data: request } = await supabase
    .from("request_overview")
    .select("id,owner_id")
    .eq("id", parsed.data)
    .maybeSingle()
    .returns<Pick<RequestOverviewRow, "id" | "owner_id"> | null>();

  if (!request || request.owner_id !== user.id) {
    return { ok: false, error: "Only the owner can acknowledge this warning" };
  }

  const { error } = await supabase
    .from("requests")
    .update({ owner_acknowledged_state: state.data })
    .eq("id", parsed.data);

  if (error) return { ok: false, error: error.message };

  revalidateRequestRoutes();
  refresh();
  return { ok: true, message: "Warning acknowledged" };
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { getSupabase } from "@/lib/supabase/server";

const idSchema = z.uuid();

export async function markNotificationReadAction(id: string): Promise<void> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return;

  const user = await getCurrentUser();
  await getSupabase()
    .from("notifications")
    .update({ read: true })
    .eq("id", parsed.data)
    .eq("user_id", user.id);

  revalidatePath("/", "layout");
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const user = await getCurrentUser();
  await getSupabase()
    .from("notifications")
    .update({ read: true })
    .eq("user_id", user.id)
    .eq("read", false);

  revalidatePath("/", "layout");
}

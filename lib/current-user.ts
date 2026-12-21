import { cookies } from "next/headers";
import { getSupabase } from "@/lib/supabase/server";
import type { UserRow } from "@/types";

export const CURRENT_USER_COOKIE = "borrowboard_user_id";

const USER_COLUMNS = "id,name,avatar_color,avatar_url,created_at";

/**
 * The current user comes from the httpOnly cookie, falling back to the first
 * user in the database. Never trust a user id sent from the client.
 */
export async function getCurrentUser(): Promise<UserRow> {
  const supabase = getSupabase();
  const cookieStore = await cookies();
  const cookieId = cookieStore.get(CURRENT_USER_COOKIE)?.value;

  if (cookieId) {
    const { data } = await supabase
      .from("users")
      .select(USER_COLUMNS)
      .eq("id", cookieId)
      .maybeSingle()
      .returns<UserRow | null>();
    if (data) return data;
  }

  const { data, error } = await supabase
    .from("users")
    .select(USER_COLUMNS)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle()
    .returns<UserRow | null>();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("No users found. Run the seed migration.");
  return data;
}

export async function getAllUsers(): Promise<UserRow[]> {
  const { data, error } = await getSupabase()
    .from("users")
    .select(USER_COLUMNS)
    .order("created_at", { ascending: true })
    .returns<UserRow[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

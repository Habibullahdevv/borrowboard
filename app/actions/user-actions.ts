"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { CURRENT_USER_COOKIE, getCurrentUser } from "@/lib/current-user";
import { getSupabase } from "@/lib/supabase/server";
import { ALLOWED_IMAGE_TYPES, MAX_AVATAR_BYTES } from "@/lib/uploads";
import type { ActionState } from "@/types";

const redirectSchema = z
  .string()
  .startsWith("/", "Invalid redirect path")
  .refine((value) => !value.startsWith("//"), "Invalid redirect path");

const switchUserSchema = z.object({
  userId: z.uuid("Select a valid student"),
  redirectTo: redirectSchema,
});

const addStudentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name must be at most 60 characters"),
});

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name must be at most 60 characters"),
  avatarColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Pick a valid colour")
    .or(z.literal("")),
});

async function setCurrentUserCookie(userId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(CURRENT_USER_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function switchUserAction(formData: FormData): Promise<void> {
  const parsed = switchUserSchema.safeParse({
    userId: formData.get("userId"),
    redirectTo: formData.get("redirectTo"),
  });
  if (!parsed.success) redirect("/");

  const { data: user } = await getSupabase()
    .from("users")
    .select("id")
    .eq("id", parsed.data.userId)
    .maybeSingle();

  if (!user) redirect(parsed.data.redirectTo);

  await setCurrentUserCookie(parsed.data.userId);
  revalidatePath("/", "layout");
  redirect(parsed.data.redirectTo);
}

export async function addStudentAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {  const parsed = addStudentSchema.safeParse({
    name: formData.get("name"),
  });

  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const { data, error } = await getSupabase()
    .from("users")
    .insert({ name: parsed.data.name })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not create student" };
  }

  await setCurrentUserCookie(data.id);
  revalidatePath("/", "layout");
  return { ok: true };
}

async function uploadAvatar(
  file: File,
  userId: string,
): Promise<{ url?: string; error?: string }> {
  if (file.size > MAX_AVATAR_BYTES) {
    return { error: "Photo must be 2 MB or smaller" };
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { error: "Use a JPG, PNG, WebP or GIF image" };
  }

  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const supabase = getSupabase();

  const { error } = await supabase.storage
    .from("avatars")
    .upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
    });

  if (error) return { error: `Upload failed: ${error.message}` };

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  return { url: data.publicUrl };
}

export async function updateProfileAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    avatarColor: formData.get("avatarColor") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const user = await getCurrentUser();

  let avatarUrl: string | undefined;
  const avatarFile = formData.get("avatarFile");
  if (avatarFile instanceof File && avatarFile.size > 0) {
    const uploaded = await uploadAvatar(avatarFile, user.id);
    if (uploaded.error) {
      return { ok: false, fieldErrors: { avatarFile: [uploaded.error] } };
    }
    avatarUrl = uploaded.url;
  }

  const update: {
    name: string;
    avatar_color: string | null;
    avatar_url?: string;
  } = {
    name: parsed.data.name,
    avatar_color: parsed.data.avatarColor || null,
  };
  if (avatarUrl) update.avatar_url = avatarUrl;

  const { error } = await getSupabase()
    .from("users")
    .update(update)
    .eq("id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true, message: "Profile updated" };
}

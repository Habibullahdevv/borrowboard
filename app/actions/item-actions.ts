"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { getSupabase } from "@/lib/supabase/server";
import { CATEGORIES } from "@/types";
import type { ActionState } from "@/types";

const itemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(120, "Name must be at most 120 characters"),
  category: z.enum(CATEGORIES, "Choose a category"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be at most 500 characters"),
  imageUrl: z
    .string()
    .trim()
    .max(500, "Image URL is too long")
    .refine((value) => value === "" || /^https?:\/\//.test(value), {
      message: "Enter a valid image URL starting with http(s)://",
    }),
});

function revalidateItemRoutes(id?: string): void {
  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/my-stuff");
  revalidatePath("/requests");
  if (id) revalidatePath(`/items/${id}`);
}

export async function createItemAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = itemSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
    description: formData.get("description") ?? "",
    imageUrl: formData.get("imageUrl") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const user = await getCurrentUser();
  const { data, error } = await getSupabase()
    .from("items")
    .insert({
      owner_id: user.id,
      name: parsed.data.name,
      category: parsed.data.category,
      description: parsed.data.description || null,
      image_url: parsed.data.imageUrl || null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not create item" };
  }

  revalidateItemRoutes(data.id);
  return { ok: true, message: "Item listed on the marketplace", itemId: data.id };
}

export async function updateItemAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = z.uuid().safeParse(formData.get("itemId"));
  if (!id.success) return { ok: false, error: "Invalid item" };

  const parsed = itemSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
    description: formData.get("description") ?? "",
    imageUrl: formData.get("imageUrl") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const user = await getCurrentUser();
  const supabase = getSupabase();

  const { data: existing } = await supabase
    .from("items")
    .select("id, owner_id")
    .eq("id", id.data)
    .maybeSingle();

  if (!existing || existing.owner_id !== user.id) {
    return { ok: false, error: "You can only edit your own items" };
  }

  const { error } = await supabase
    .from("items")
    .update({
      name: parsed.data.name,
      category: parsed.data.category,
      description: parsed.data.description || null,
      image_url: parsed.data.imageUrl || null,
    })
    .eq("id", id.data);

  if (error) return { ok: false, error: error.message };

  revalidateItemRoutes(id.data);
  return { ok: true, message: "Item updated", itemId: id.data };
}

export async function deleteItemAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = z.uuid().safeParse(formData.get("itemId"));
  if (!id.success) return { ok: false, error: "Invalid item" };

  const user = await getCurrentUser();
  const supabase = getSupabase();

  const { data: existing } = await supabase
    .from("items")
    .select("id, owner_id")
    .eq("id", id.data)
    .maybeSingle();

  if (!existing || existing.owner_id !== user.id) {
    return { ok: false, error: "You can only delete your own items" };
  }

  const { error } = await supabase.from("items").delete().eq("id", id.data);
  if (error) {
    return {
      ok: false,
      error: error.message.includes("currently lent out")
        ? "This item is currently lent out. Mark it as returned before deleting it."
        : error.message,
    };
  }

  revalidateItemRoutes(id.data);
  return { ok: true, message: "Item deleted" };
}

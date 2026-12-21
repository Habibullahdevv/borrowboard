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
  pickupLocation: z
    .string()
    .trim()
    .max(120, "Pickup location must be at most 120 characters"),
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

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function readImageFile(formData: FormData): File | null {
  const file = formData.get("imageFile");
  return file instanceof File && file.size > 0 ? file : null;
}

async function uploadItemImage(
  file: File,
): Promise<{ url?: string; error?: string }> {
  if (file.size > MAX_IMAGE_BYTES) {
    return { error: "Image must be 3 MB or smaller" };
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { error: "Use a JPG, PNG, WebP or GIF image" };
  }

  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${crypto.randomUUID()}.${extension}`;
  const supabase = getSupabase();

  const { error } = await supabase.storage
    .from("item-images")
    .upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
    });

  if (error) return { error: `Upload failed: ${error.message}` };

  const { data } = supabase.storage.from("item-images").getPublicUrl(path);
  return { url: data.publicUrl };
}

export async function createItemAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = itemSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
    description: formData.get("description") ?? "",
    pickupLocation: formData.get("pickupLocation") ?? "",
    imageUrl: formData.get("imageUrl") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const user = await getCurrentUser();

  let imageUrl = parsed.data.imageUrl || null;
  const imageFile = readImageFile(formData);
  if (imageFile) {
    const uploaded = await uploadItemImage(imageFile);
    if (uploaded.error) {
      return { ok: false, fieldErrors: { imageFile: [uploaded.error] } };
    }
    imageUrl = uploaded.url ?? null;
  }

  const { data, error } = await getSupabase()
    .from("items")
    .insert({
      owner_id: user.id,
      name: parsed.data.name,
      category: parsed.data.category,
      description: parsed.data.description || null,
      pickup_location: parsed.data.pickupLocation || null,
      image_url: imageUrl,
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
    pickupLocation: formData.get("pickupLocation") ?? "",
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

  let imageUrl = parsed.data.imageUrl || null;
  const imageFile = readImageFile(formData);
  if (imageFile) {
    const uploaded = await uploadItemImage(imageFile);
    if (uploaded.error) {
      return { ok: false, fieldErrors: { imageFile: [uploaded.error] } };
    }
    imageUrl = uploaded.url ?? null;
  }

  const { error } = await supabase
    .from("items")
    .update({
      name: parsed.data.name,
      category: parsed.data.category,
      description: parsed.data.description || null,
      pickup_location: parsed.data.pickupLocation || null,
      image_url: imageUrl,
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

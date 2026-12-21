"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createItemAction,
  updateItemAction,
} from "@/app/actions/item-actions";
import { CATEGORIES, type ActionState, type ItemRow } from "@/types";

const INITIAL_STATE: ActionState = { ok: false };

interface ItemFormProps {
  item?: ItemRow;
  ownerName: string;
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p className="text-[11px] text-[var(--color-danger)]">{messages[0]}</p>
  );
}

export function ItemForm({ item, ownerName }: ItemFormProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    item ? updateItemAction : createItemAction,
    INITIAL_STATE,
  );
  const [preview, setPreview] = useState<string | null>(
    item?.image_url ?? null,
  );

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message ?? "Saved");
      router.push(state.itemId ? `/items/${state.itemId}` : "/my-stuff");
      router.refresh();
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state, router]);

  return (
    <form
      action={formAction}
      className="flex max-w-xl flex-col gap-4 rounded-[12px] border border-[var(--color-border)] bg-white p-5 shadow-[var(--shadow-card)]"
    >
      {item ? <input type="hidden" name="itemId" value={item.id} /> : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-name">
          Item name <span className="text-[var(--color-danger)]">*</span>
        </Label>
        <Input
          id="item-name"
          name="name"
          defaultValue={item?.name}
          placeholder="e.g. Scientific Calculator"
          maxLength={120}
          aria-invalid={Boolean(state.fieldErrors?.name)}
        />
        <FieldError messages={state.fieldErrors?.name} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-category">
          Category <span className="text-[var(--color-danger)]">*</span>
        </Label>
        <Select name="category" defaultValue={item?.category}>
          <SelectTrigger id="item-category" className="w-full">
            <SelectValue placeholder="Choose a category" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError messages={state.fieldErrors?.category} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-owner">Owner</Label>
        <Input
          id="item-owner"
          value={ownerName}
          readOnly
          disabled
          className="bg-[var(--color-surface-subtle)]"
        />
        <p className="text-[11px] text-[var(--color-text-muted)]">
          Items are always listed under the current user.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-description">Description</Label>
        <Textarea
          id="item-description"
          name="description"
          defaultValue={item?.description ?? ""}
          placeholder="Condition, details, pickup notes..."
          maxLength={500}
          rows={4}
        />
        <FieldError messages={state.fieldErrors?.description} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-pickup">Pickup location</Label>
        <Input
          id="item-pickup"
          name="pickupLocation"
          defaultValue={item?.pickup_location ?? ""}
          placeholder="e.g. Reading Room Desk 4"
          maxLength={120}
        />
        <p className="text-[11px] text-[var(--color-text-muted)]">
          Where borrowers can collect the item.
        </p>
        <FieldError messages={state.fieldErrors?.pickupLocation} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-image">Image URL</Label>
        <Input
          id="item-image"
          name="imageUrl"
          type="url"
          defaultValue={item?.image_url ?? ""}
          placeholder="https://..."
        />
        <p className="text-[11px] text-[var(--color-text-muted)]">
          Optional. Leave empty to show the category icon.
        </p>
        <FieldError messages={state.fieldErrors?.imageUrl} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-image-file">Or upload a photo</Label>
        <Input
          id="item-image-file"
          name="imageFile"
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0];
            setPreview(
              file ? URL.createObjectURL(file) : (item?.image_url ?? null),
            );
          }}
        />
        <p className="text-[11px] text-[var(--color-text-muted)]">
          JPG, PNG, WebP or GIF up to 3 MB. On a phone you can take a picture
          with your camera. An uploaded file replaces the URL above.
        </p>
        <FieldError messages={state.fieldErrors?.imageFile} />
        {preview ? (
          // Preview of a local blob or user-supplied URL.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt="Item preview"
            className="h-24 w-32 rounded-[9px] border border-[var(--color-border)] object-cover"
          />
        ) : null}
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button asChild type="button" variant="outline">
          <Link href={item ? `/items/${item.id}` : "/browse"}>Cancel</Link>
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? (
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          ) : null}
          {pending ? "Saving…" : item ? "Save changes" : "Add item"}
        </Button>
      </div>
    </form>
  );
}

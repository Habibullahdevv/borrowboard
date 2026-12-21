"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserAvatar } from "@/components/user-avatar";
import { updateProfileAction } from "@/app/actions/user-actions";
import type { ActionState, UserRow } from "@/types";

const INITIAL_STATE: ActionState = { ok: false };

const AVATAR_COLORS = [
  "#E8F1FF",
  "#EDF7EE",
  "#FFF4E5",
  "#FDEBEC",
  "#F3E8FF",
  "#E6F7F6",
];

export function ProfileForm({ user }: { user: UserRow }) {
  const [state, formAction, pending] = useActionState(
    updateProfileAction,
    INITIAL_STATE,
  );
  const [name, setName] = useState(user.name);
  const [color, setColor] = useState(user.avatar_color ?? AVATAR_COLORS[0]);
  const [photoPreview, setPhotoPreview] = useState<string | null>(
    user.avatar_url,
  );

  useEffect(() => {
    if (state.ok) toast.success(state.message ?? "Profile updated");
    else if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-4">
      <input type="hidden" name="avatarColor" value={color} />

      <div className="flex items-center gap-3">
        <UserAvatar
          name={name || user.name}
          color={color}
          src={photoPreview}
          size={44}
        />
        <div className="min-w-0 flex-1">
          <Label htmlFor="profile-name">Display name</Label>
          <Input
            id="profile-name"
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
            className="mt-1"
            aria-invalid={Boolean(state.fieldErrors?.name)}
          />
          {state.fieldErrors?.name ? (
            <p className="mt-1 text-[11px] text-[var(--color-danger)]">
              {state.fieldErrors.name[0]}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="avatar-file">Profile photo</Label>
        <Input
          id="avatar-file"
          name="avatarFile"
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0];
            setPhotoPreview(
              file ? URL.createObjectURL(file) : user.avatar_url,
            );
          }}
        />
        <p className="text-[11px] text-[var(--color-text-muted)]">
          JPG, PNG, WebP or GIF up to 2 MB. On a phone you can take a picture
          with your camera.
        </p>
        {state.fieldErrors?.avatarFile ? (
          <p className="text-[11px] text-[var(--color-danger)]">
            {state.fieldErrors.avatarFile[0]}
          </p>
        ) : null}
      </div>

      <div>
        <p className="text-xs font-medium text-[var(--color-text)]">
          Avatar colour
        </p>
        <div
          className="mt-1.5 flex flex-wrap gap-2"
          role="radiogroup"
          aria-label="Avatar colour"
        >
          {AVATAR_COLORS.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={color === option}
              aria-label={`Avatar colour ${option}`}
              onClick={() => setColor(option)}
              className={`h-7 w-7 rounded-full border-2 transition-colors ${
                color === option
                  ? "border-[var(--color-primary)]"
                  : "border-transparent hover:border-[var(--color-border-strong)]"
              }`}
              style={{ background: option }}
            />
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? (
            <Loader2 size={13} className="animate-spin" aria-hidden="true" />
          ) : null}
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}

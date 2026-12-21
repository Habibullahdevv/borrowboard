import { initialsOf } from "@/lib/names";

interface UserAvatarProps {
  name: string;
  color?: string | null;
  src?: string | null;
  size?: number;
  className?: string;
}

export function UserAvatar({
  name,
  color,
  src,
  size = 28,
  className = "",
}: UserAvatarProps) {
  if (src) {
    return (
      // Profile photos come from Supabase Storage or user-supplied URLs.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        className={`inline-block flex-none rounded-full object-cover ${className}`.trim()}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-grid flex-none place-items-center rounded-full font-semibold ${className}`.trim()}
      style={{
        width: size,
        height: size,
        background: color ?? "var(--color-primary-soft)",
        color: "var(--color-primary)",
        fontSize: Math.max(9, Math.round(size * 0.36)),
      }}
    >
      {initialsOf(name)}
    </span>
  );
}

import { initialsOf } from "@/lib/names";

interface UserAvatarProps {
  name: string;
  color?: string | null;
  size?: number;
  className?: string;
}

export function UserAvatar({
  name,
  color,
  size = 28,
  className = "",
}: UserAvatarProps) {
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

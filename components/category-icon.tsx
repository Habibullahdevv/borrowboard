import {
  BookOpen,
  Dumbbell,
  Laptop,
  Package,
  PenTool,
  Shirt,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/types";

const ICONS: Record<Category, LucideIcon> = {
  Electronics: Laptop,
  Books: BookOpen,
  Sports: Dumbbell,
  Accessories: Shirt,
  Stationery: PenTool,
  Other: Package,
};

export function CategoryIcon({
  category,
  size = 20,
  className = "",
}: {
  category: Category;
  size?: number;
  className?: string;
}) {
  const Icon = ICONS[category];
  return (
    <Icon
      size={size}
      strokeWidth={1.7}
      className={className}
      aria-hidden="true"
    />
  );
}

export const CATEGORIES = [
  "Electronics",
  "Books",
  "Sports",
  "Accessories",
  "Stationery",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type ItemStatus = "available" | "lent_out";
export type RequestStatus = "pending" | "approved" | "declined" | "returned";
export type BadgeStatus = ItemStatus | RequestStatus | "overdue" | "due_soon";

export interface UserRow {
  id: string;
  name: string;
  avatar_color: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface ItemRow {
  id: string;
  owner_id: string;
  name: string;
  category: Category;
  description: string | null;
  image_url: string | null;
  pickup_location: string | null;
  status: ItemStatus;
  created_at: string;
}

export interface ItemWithOwner extends ItemRow {
  owner: Pick<UserRow, "id" | "name" | "avatar_url"> | null;
}

export interface RequestOverviewRow {
  id: string;
  item_id: string;
  borrower_id: string;
  return_date: string;
  status: RequestStatus;
  created_at: string;
  approved_at: string | null;
  returned_at: string | null;
  item_name: string;
  category: Category;
  image_url: string | null;
  owner_id: string;
  owner_name: string;
  borrower_name: string;
  is_overdue: boolean;
  days_overdue: number;
  owner_avatar_url: string | null;
  borrower_avatar_url: string | null;
  owner_acknowledged_state: string | null;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  item_id: string | null;
  message: string;
  read: boolean;
  created_at: string;
}

export interface ActionState {
  ok: boolean;
  error?: string;
  message?: string;
  itemId?: string;
  fieldErrors?: Record<string, string[]>;
}

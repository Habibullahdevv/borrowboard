import { addDays, format } from "date-fns";
import { getSupabase } from "@/lib/supabase/server";
import { trustScoreFor } from "@/lib/trust";
import type {
  Category,
  ItemWithOwner,
  NotificationRow,
  RequestOverviewRow,
  RequestStatus,
} from "@/types";

const ITEM_SELECT =
  "id,owner_id,name,category,description,image_url,pickup_location,status,created_at, owner:users!items_owner_id_fkey(id,name,avatar_url)";

const REQUEST_OVERVIEW_SELECT =
  "id,item_id,borrower_id,return_date,status,created_at,approved_at,returned_at,item_name,category,image_url,owner_id,owner_name,borrower_name,is_overdue,days_overdue,owner_avatar_url,borrower_avatar_url,owner_acknowledged_state";

export async function getPendingRequestCount(ownerId: string): Promise<number> {
  const { count, error } = await getSupabase()
    .from("requests")
    .select("id, items!inner(owner_id)", { count: "exact", head: true })
    .eq("status", "pending")
    .eq("items.owner_id", ownerId);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function getNotifications(
  userId: string,
  limit = 8,
): Promise<NotificationRow[]> {
  const { data, error } = await getSupabase()
    .from("notifications")
    .select("id,user_id,item_id,message,read,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<NotificationRow[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getUnreadNotificationCount(
  userId: string,
): Promise<number> {
  const { count, error } = await getSupabase()
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("read", false);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function getRequestOverviewForUser(
  userId: string,
): Promise<RequestOverviewRow[]> {
  const { data, error } = await getSupabase()
    .from("request_overview")
    .select(REQUEST_OVERVIEW_SELECT)
    .or(`borrower_id.eq.${userId},owner_id.eq.${userId}`)
    .order("created_at", { ascending: false })
    .returns<RequestOverviewRow[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

// ---------- Marketplace & item pages ----------

export interface MarketplaceFilters {
  q: string;
  category: Category | "";
  availability: "all" | "available" | "lent_out";
  sort: "recent" | "name";
}

export async function getMarketplaceItems(
  filters: MarketplaceFilters,
): Promise<{ items: ItemWithOwner[]; count: number }> {
  let query = getSupabase()
    .from("items")
    .select(ITEM_SELECT, { count: "exact" })
    .limit(24);

  if (filters.q) query = query.ilike("name", `%${filters.q}%`);
  if (filters.category) query = query.eq("category", filters.category);
  if (filters.availability !== "all") {
    query = query.eq("status", filters.availability);
  }

  query =
    filters.sort === "name"
      ? query.order("name", { ascending: true })
      : query.order("created_at", { ascending: false });

  const { data, error, count } = await query.returns<ItemWithOwner[]>();
  if (error) throw new Error(error.message);
  return { items: data ?? [], count: count ?? 0 };
}

export async function getItemById(id: string): Promise<ItemWithOwner | null> {
  const { data, error } = await getSupabase()
    .from("items")
    .select(ITEM_SELECT)
    .eq("id", id)
    .maybeSingle()
    .returns<ItemWithOwner | null>();
  if (error) throw new Error(error.message);
  return data;
}

export async function getApprovedRequestForItem(
  itemId: string,
): Promise<RequestOverviewRow | null> {
  const { data, error } = await getSupabase()
    .from("request_overview")
    .select(REQUEST_OVERVIEW_SELECT)
    .eq("item_id", itemId)
    .eq("status", "approved")
    .maybeSingle()
    .returns<RequestOverviewRow | null>();
  if (error) throw new Error(error.message);
  return data;
}

export async function getRequestsForItem(
  itemId: string,
): Promise<RequestOverviewRow[]> {
  const { data, error } = await getSupabase()
    .from("request_overview")
    .select(REQUEST_OVERVIEW_SELECT)
    .eq("item_id", itemId)
    .order("created_at", { ascending: false })
    .returns<RequestOverviewRow[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getMyPendingRequestForItem(
  itemId: string,
  userId: string,
): Promise<RequestOverviewRow | null> {
  const { data, error } = await getSupabase()
    .from("request_overview")
    .select(REQUEST_OVERVIEW_SELECT)
    .eq("item_id", itemId)
    .eq("borrower_id", userId)
    .eq("status", "pending")
    .maybeSingle()
    .returns<RequestOverviewRow | null>();
  if (error) throw new Error(error.message);
  return data;
}

export async function getApprovedRequestsForItems(
  itemIds: string[],
): Promise<Record<string, RequestOverviewRow>> {
  if (itemIds.length === 0) return {};
  const { data, error } = await getSupabase()
    .from("request_overview")
    .select(REQUEST_OVERVIEW_SELECT)
    .in("item_id", itemIds)
    .eq("status", "approved")
    .returns<RequestOverviewRow[]>();
  if (error) throw new Error(error.message);
  const map: Record<string, RequestOverviewRow> = {};
  for (const row of data ?? []) map[row.item_id] = row;
  return map;
}

// ---------- Dashboard ----------

export interface DashboardData {
  myItems: number;
  available: number;
  activeLent: number;
  overdue: number;
  incoming: RequestOverviewRow[];
  overdueRequests: RequestOverviewRow[];
  dueSoonRequests: RequestOverviewRow[];
  lentRequests: RequestOverviewRow[];
  recent: RequestOverviewRow[];
}

export async function getDashboardData(
  userId: string,
): Promise<DashboardData> {
  const supabase = getSupabase();
  const today = format(new Date(), "yyyy-MM-dd");
  const inTwoDays = format(addDays(new Date(), 2), "yyyy-MM-dd");
  const [
    itemsRes,
    availableRes,
    activeRes,
    overdueRes,
    incomingRes,
    overdueListRes,
    dueSoonRes,
    lentListRes,
    recentRes,
  ] = await Promise.all([
    supabase
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", userId),
    supabase
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", userId)
      .eq("status", "available"),
    supabase
      .from("request_overview")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", userId)
      .eq("status", "approved"),
    supabase
      .from("request_overview")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", userId)
      .eq("is_overdue", true),
    supabase
      .from("request_overview")
      .select(REQUEST_OVERVIEW_SELECT)
      .eq("owner_id", userId)
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(5)
      .returns<RequestOverviewRow[]>(),
    supabase
      .from("request_overview")
      .select(REQUEST_OVERVIEW_SELECT)
      .eq("owner_id", userId)
      .eq("is_overdue", true)
      .order("return_date", { ascending: true })
      .limit(5)
      .returns<RequestOverviewRow[]>(),
    supabase
      .from("request_overview")
      .select(REQUEST_OVERVIEW_SELECT)
      .eq("owner_id", userId)
      .eq("status", "approved")
      .gte("return_date", today)
      .lte("return_date", inTwoDays)
      .order("return_date", { ascending: true })
      .limit(5)
      .returns<RequestOverviewRow[]>(),
    supabase
      .from("request_overview")
      .select(REQUEST_OVERVIEW_SELECT)
      .eq("owner_id", userId)
      .eq("status", "approved")
      .order("return_date", { ascending: true })
      .limit(8)
      .returns<RequestOverviewRow[]>(),
    supabase
      .from("request_overview")
      .select(REQUEST_OVERVIEW_SELECT)
      .or(`owner_id.eq.${userId},borrower_id.eq.${userId}`)
      .order("created_at", { ascending: false })
      .limit(6)
      .returns<RequestOverviewRow[]>(),
  ]);

  for (const res of [
    itemsRes,
    availableRes,
    activeRes,
    overdueRes,
    incomingRes,
    overdueListRes,
    dueSoonRes,
    lentListRes,
    recentRes,
  ]) {
    if (res.error) throw new Error(res.error.message);
  }

  return {
    myItems: itemsRes.count ?? 0,
    available: availableRes.count ?? 0,
    activeLent: activeRes.count ?? 0,
    overdue: overdueRes.count ?? 0,
    incoming: incomingRes.data ?? [],
    overdueRequests: overdueListRes.data ?? [],
    dueSoonRequests: dueSoonRes.data ?? [],
    lentRequests: lentListRes.data ?? [],
    recent: recentRes.data ?? [],
  };
}

// ---------- My Stuff & Requests inbox ----------

export interface MyStuffData {
  listings: ItemWithOwner[];
  incoming: RequestOverviewRow[];
  lent: RequestOverviewRow[];
  borrowed: RequestOverviewRow[];
  myPending: RequestOverviewRow[];
  history: RequestOverviewRow[];
}

export async function getMyStuffData(userId: string): Promise<MyStuffData> {
  const supabase = getSupabase();
  const [
    listingsRes,
    incomingRes,
    lentRes,
    borrowedRes,
    myPendingRes,
    historyRes,
  ] = await Promise.all([
    supabase
      .from("items")
      .select(ITEM_SELECT)
      .eq("owner_id", userId)
      .order("created_at", { ascending: false })
      .returns<ItemWithOwner[]>(),
    supabase
      .from("request_overview")
      .select(REQUEST_OVERVIEW_SELECT)
      .eq("owner_id", userId)
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .returns<RequestOverviewRow[]>(),
    supabase
      .from("request_overview")
      .select(REQUEST_OVERVIEW_SELECT)
      .eq("owner_id", userId)
      .eq("status", "approved")
      .order("return_date", { ascending: true })
      .returns<RequestOverviewRow[]>(),
    supabase
      .from("request_overview")
      .select(REQUEST_OVERVIEW_SELECT)
      .eq("borrower_id", userId)
      .eq("status", "approved")
      .order("return_date", { ascending: true })
      .returns<RequestOverviewRow[]>(),
    supabase
      .from("request_overview")
      .select(REQUEST_OVERVIEW_SELECT)
      .eq("borrower_id", userId)
      .in("status", ["pending", "declined"])
      .order("created_at", { ascending: false })
      .returns<RequestOverviewRow[]>(),
    supabase
      .from("request_overview")
      .select(REQUEST_OVERVIEW_SELECT)
      .or(`owner_id.eq.${userId},borrower_id.eq.${userId}`)
      .eq("status", "returned")
      .order("returned_at", { ascending: false })
      .limit(10)
      .returns<RequestOverviewRow[]>(),
  ]);

  for (const res of [
    listingsRes,
    incomingRes,
    lentRes,
    borrowedRes,
    myPendingRes,
    historyRes,
  ]) {
    if (res.error) throw new Error(res.error.message);
  }

  return {
    listings: listingsRes.data ?? [],
    incoming: incomingRes.data ?? [],
    lent: lentRes.data ?? [],
    borrowed: borrowedRes.data ?? [],
    myPending: myPendingRes.data ?? [],
    history: historyRes.data ?? [],
  };
}

export async function getOwnerRequests(
  userId: string,
): Promise<RequestOverviewRow[]> {
  const { data, error } = await getSupabase()
    .from("request_overview")
    .select(REQUEST_OVERVIEW_SELECT)
    .eq("owner_id", userId)
    .order("created_at", { ascending: false })
    .returns<RequestOverviewRow[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

// ---------- Trust scores ----------

export interface TrustHistoryRow {
  borrower_id: string;
  status: RequestStatus;
  return_date: string;
  returned_at: string | null;
  is_overdue: boolean;
  days_overdue: number;
}

/**
 * Computes each borrower's trust score from their full history in one query.
 * Returns a map of user id -> score (0-100).
 */
export async function getTrustScores(
  userIds: string[],
): Promise<Record<string, number>> {
  const unique = [...new Set(userIds)];
  const scores: Record<string, number> = {};
  if (unique.length === 0) return scores;

  const { data, error } = await getSupabase()
    .from("request_overview")
    .select("borrower_id,status,return_date,returned_at,is_overdue,days_overdue")
    .in("borrower_id", unique)
    .in("status", ["returned", "approved"])
    .returns<TrustHistoryRow[]>();

  if (error) throw new Error(error.message);

  const rows = data ?? [];
  for (const id of unique) {
    scores[id] = trustScoreFor(rows.filter((row) => row.borrower_id === id));
  }
  return scores;
}

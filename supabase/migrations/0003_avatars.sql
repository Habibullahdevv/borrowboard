-- =========================================================
-- BorrowBoard — profile pictures
-- Run this in the Supabase SQL editor after 0002
-- =========================================================

alter table public.users add column if not exists avatar_url text;

-- Owner can acknowledge (dismiss) a due-soon/overdue dashboard warning.
-- The warning reappears if it escalates (due soon -> overdue).
alter table public.requests add column if not exists owner_acknowledged_state text;

-- Expose avatar URLs through the overview view (new columns at the end)
create or replace view public.request_overview as
select
  r.id,
  r.item_id,
  r.borrower_id,
  r.return_date,
  r.status,
  r.created_at,
  r.approved_at,
  r.returned_at,
  i.name as item_name,
  i.category,
  i.image_url,
  i.owner_id,
  ow.name as owner_name,
  bw.name as borrower_name,
  (r.status = 'approved' and r.return_date < current_date) as is_overdue,
  case
    when r.status = 'approved' and r.return_date < current_date
    then (current_date - r.return_date)
    else 0
  end as days_overdue,
  ow.avatar_url as owner_avatar_url,
  bw.avatar_url as borrower_avatar_url,
  r.owner_acknowledged_state
from public.requests r
join public.items i on i.id = r.item_id
join public.users ow on ow.id = i.owner_id
join public.users bw on bw.id = r.borrower_id;

grant select on public.request_overview to anon, authenticated;

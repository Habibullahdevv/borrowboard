-- =========================================================
-- BorrowBoard — initial schema
-- Run this in the Supabase SQL editor
-- =========================================================

create extension if not exists pgcrypto;

-- ---------- Tables ----------

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 60),
  avatar_color text,
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  category text not null check (
    category in ('Electronics', 'Books', 'Sports', 'Accessories', 'Stationery', 'Other')
  ),
  description text,
  image_url text,
  status text not null default 'available' check (status in ('available', 'lent_out')),
  created_at timestamptz not null default now()
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  borrower_id uuid not null references public.users (id) on delete cascade,
  return_date date not null,
  status text not null default 'pending' check (
    status in ('pending', 'approved', 'declined', 'returned')
  ),
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  returned_at timestamptz
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  item_id uuid references public.items (id) on delete set null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Indexes ----------

create index if not exists items_owner_id_idx on public.items (owner_id);
create index if not exists items_status_idx on public.items (status);
create index if not exists items_category_idx on public.items (category);
create index if not exists requests_item_id_idx on public.requests (item_id);
create index if not exists requests_borrower_id_idx on public.requests (borrower_id);
create index if not exists requests_status_idx on public.requests (status);
create index if not exists notifications_user_id_idx on public.notifications (user_id);

-- At most ONE approved request per item: guarantees no double booking.
create unique index if not exists requests_one_approved_per_item_idx
  on public.requests (item_id)
  where status = 'approved';

-- A borrower cannot have two pending requests for the same item.
create unique index if not exists requests_one_pending_per_borrower_item_idx
  on public.requests (item_id, borrower_id)
  where status = 'pending';

-- ---------- Guard triggers ----------

-- A user cannot request their own item.
create or replace function public.prevent_self_request()
returns trigger
language plpgsql
as $$
declare
  v_owner_id uuid;
begin
  select owner_id into v_owner_id from public.items where id = new.item_id;
  if v_owner_id = new.borrower_id then
    raise exception 'You cannot request your own item';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_self_request_trg on public.requests;
create trigger prevent_self_request_trg
  before insert on public.requests
  for each row execute function public.prevent_self_request();

-- Block deleting an item that is currently lent out.
create or replace function public.block_delete_lent_item()
returns trigger
language plpgsql
as $$
begin
  if exists (
    select 1 from public.requests where item_id = old.id and status = 'approved'
  ) then
    raise exception 'Cannot delete an item that is currently lent out';
  end if;
  return old;
end;
$$;

drop trigger if exists block_delete_lent_item_trg on public.items;
create trigger block_delete_lent_item_trg
  before delete on public.items
  for each row execute function public.block_delete_lent_item();

-- ---------- RPC: create request ----------

create or replace function public.create_request(
  p_item_id uuid,
  p_borrower_id uuid,
  p_return_date date
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.items%rowtype;
  v_request_id uuid;
  v_borrower_name text;
begin
  select * into v_item from public.items where id = p_item_id for update;
  if not found then
    raise exception 'Item not found';
  end if;
  if v_item.owner_id = p_borrower_id then
    raise exception 'You cannot request your own item';
  end if;
  if v_item.status <> 'available' then
    raise exception 'This item is not available';
  end if;
  if exists (
    select 1 from public.requests
    where item_id = p_item_id and borrower_id = p_borrower_id and status = 'pending'
  ) then
    raise exception 'You already have a pending request for this item';
  end if;

  select name into v_borrower_name from public.users where id = p_borrower_id;
  if v_borrower_name is null then
    raise exception 'Borrower not found';
  end if;

  insert into public.requests (item_id, borrower_id, return_date)
  values (p_item_id, p_borrower_id, p_return_date)
  returning id into v_request_id;

  insert into public.notifications (user_id, item_id, message)
  values (
    v_item.owner_id,
    p_item_id,
    format('%s requested "%s" (return by %s).',
      v_borrower_name, v_item.name, to_char(p_return_date, 'Mon DD, YYYY'))
  );

  return v_request_id;
end;
$$;

-- ---------- RPC: approve request ----------

create or replace function public.approve_request(
  p_request_id uuid,
  p_actor_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.requests%rowtype;
  v_item public.items%rowtype;
begin
  select * into v_req from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'Request not found';
  end if;
  select * into v_item from public.items where id = v_req.item_id for update;
  if v_item.owner_id <> p_actor_id then
    raise exception 'Only the owner can approve this request';
  end if;
  if v_req.status <> 'pending' then
    raise exception 'This request is no longer pending';
  end if;
  if v_item.status <> 'available' then
    raise exception 'This item is already lent out';
  end if;

  update public.requests
  set status = 'approved', approved_at = now()
  where id = p_request_id;

  update public.items
  set status = 'lent_out'
  where id = v_item.id;

  update public.requests
  set status = 'declined'
  where item_id = v_item.id and status = 'pending' and id <> p_request_id;

  insert into public.notifications (user_id, item_id, message)
  values (
    v_req.borrower_id,
    v_item.id,
    format('Your request for "%s" was approved (return by %s).',
      v_item.name, to_char(v_req.return_date, 'Mon DD, YYYY'))
  );
end;
$$;

-- ---------- RPC: decline request ----------

create or replace function public.decline_request(
  p_request_id uuid,
  p_actor_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.requests%rowtype;
  v_item public.items%rowtype;
begin
  select * into v_req from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'Request not found';
  end if;
  select * into v_item from public.items where id = v_req.item_id for update;
  if v_item.owner_id <> p_actor_id then
    raise exception 'Only the owner can decline this request';
  end if;
  if v_req.status <> 'pending' then
    raise exception 'This request is no longer pending';
  end if;

  update public.requests set status = 'declined' where id = p_request_id;

  insert into public.notifications (user_id, item_id, message)
  values (
    v_req.borrower_id,
    v_item.id,
    format('Your request for "%s" was declined.', v_item.name)
  );
end;
$$;

-- ---------- RPC: mark returned ----------

create or replace function public.mark_returned(
  p_request_id uuid,
  p_actor_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.requests%rowtype;
  v_item public.items%rowtype;
begin
  select * into v_req from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'Request not found';
  end if;
  select * into v_item from public.items where id = v_req.item_id for update;
  if v_item.owner_id <> p_actor_id then
    raise exception 'Only the owner can mark this item as returned';
  end if;
  if v_req.status <> 'approved' then
    raise exception 'This request is not currently lent out';
  end if;

  update public.requests
  set status = 'returned', returned_at = now()
  where id = p_request_id;

  update public.items set status = 'available' where id = v_item.id;

  insert into public.notifications (user_id, item_id, message)
  values (
    v_req.borrower_id,
    v_item.id,
    format('"%s" was marked as returned. Thanks!', v_item.name)
  );
end;
$$;

-- ---------- Overdue is computed, never stored ----------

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
  end as days_overdue
from public.requests r
join public.items i on i.id = r.item_id
join public.users ow on ow.id = i.owner_id
join public.users bw on bw.id = r.borrower_id;

-- ---------- RLS: permissive, no auth in this app ----------

alter table public.users enable row level security;
alter table public.items enable row level security;
alter table public.requests enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "users_all" on public.users;
create policy "users_all" on public.users for all using (true) with check (true);

drop policy if exists "items_all" on public.items;
create policy "items_all" on public.items for all using (true) with check (true);

drop policy if exists "requests_all" on public.requests;
create policy "requests_all" on public.requests for all using (true) with check (true);

drop policy if exists "notifications_all" on public.notifications;
create policy "notifications_all" on public.notifications for all using (true) with check (true);

grant select on public.request_overview to anon, authenticated;

-- ---------- Seed data (idempotent) ----------

insert into public.users (id, name, avatar_color) values
  ('11111111-1111-4111-8111-111111111111', 'Ahmed', '#E8F1FF'),
  ('22222222-2222-4222-8222-222222222222', 'Ali', '#EDF7EE'),
  ('33333333-3333-4333-8333-333333333333', 'Usman', '#FFF4E5')
on conflict (id) do nothing;

insert into public.items (id, owner_id, name, category, description, image_url, status, created_at) values
  ('a0000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
   'Scientific Calculator', 'Electronics', 'Casio FX-991, great for engineering exams.',
   'https://live.staticflickr.com/5556/15069043087_9fb3afb6ab_b.jpg', 'available', now() - interval '9 days'),
  ('a0000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222',
   'Laptop', 'Electronics', 'ThinkPad for coursework and presentations.',
   null, 'lent_out', now() - interval '8 days'),
  ('a0000000-0000-4000-8000-000000000003', '33333333-3333-4333-8333-333333333333',
   'Programming Book', 'Books', 'Clean Code by Robert C. Martin.',
   'https://live.staticflickr.com/2786/4408217066_2ca9a27634.jpg', 'available', now() - interval '7 days'),
  ('a0000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111',
   'Football', 'Sports', 'Size 5 match ball, good for the campus ground.',
   'https://live.staticflickr.com/7265/8168644501_6d58f6ed0a_b.jpg', 'available', now() - interval '6 days'),
  ('a0000000-0000-4000-8000-000000000005', '22222222-2222-4222-8222-222222222222',
   'Lab Coat', 'Accessories', 'Medium lab coat for chemistry practicals.',
   'https://live.staticflickr.com/1031/1378670697_13c1f527cf_b.jpg', 'available', now() - interval '5 days'),
  ('a0000000-0000-4000-8000-000000000006', '33333333-3333-4333-8333-333333333333',
   'Headphones', 'Electronics', 'Over-ear noise cancelling headphones.',
   'https://live.staticflickr.com/3050/2339825670_6b577463c6_b.jpg', 'lent_out', now() - interval '12 days'),
  ('a0000000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111',
   'Drawing Kit', 'Stationery', 'Compass, scale and drafting pens.',
   'https://live.staticflickr.com/4477/36646074744_7510618c22_b.jpg', 'available', now() - interval '4 days')
on conflict (id) do nothing;

insert into public.requests (id, item_id, borrower_id, return_date, status, created_at, approved_at, returned_at) values
  -- Active lending (future due date)
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002',
   '33333333-3333-4333-8333-333333333333', current_date + 7, 'approved',
   now() - interval '2 days', now() - interval '2 days', null),
  -- Overdue lending (past due date)
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006',
   '11111111-1111-4111-8111-111111111111', current_date - 3, 'approved',
   now() - interval '10 days', now() - interval '10 days', null),
  -- Pending request
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003',
   '11111111-1111-4111-8111-111111111111', current_date + 5, 'pending',
   now() - interval '1 day', null, null),
  -- Declined request
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000004',
   '22222222-2222-4222-8222-222222222222', current_date + 3, 'declined',
   now() - interval '3 days', null, null),
  -- Returned request
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000005',
   '33333333-3333-4333-8333-333333333333', current_date - 1, 'returned',
   now() - interval '6 days', now() - interval '6 days', now() - interval '1 day'),
  -- Late return (5 days late) so trust meters show a red case
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000004',
   '22222222-2222-4222-8222-222222222222', current_date - 10, 'returned',
   now() - interval '20 days', now() - interval '20 days', now() - interval '5 days'),
  -- On-time return keeps a full green trust meter
  ('b0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000007',
   '33333333-3333-4333-8333-333333333333', current_date - 2, 'returned',
   now() - interval '9 days', now() - interval '9 days', now() - interval '2 days')
on conflict (id) do nothing;

insert into public.notifications (id, user_id, item_id, message, read) values
  ('c0000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222',
   'a0000000-0000-4000-8000-000000000002', 'Usman requested "Laptop" (return by next week).', true),
  ('c0000000-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333',
   'a0000000-0000-4000-8000-000000000006', 'Your request for "Headphones" was approved.', true),
  ('c0000000-0000-4000-8000-000000000003', '33333333-3333-4333-8333-333333333333',
   'a0000000-0000-4000-8000-000000000003', 'Ahmed requested "Programming Book" (return in 5 days).', false)
on conflict (id) do nothing;

-- =========================================================
-- BorrowBoard — pickup location for items
-- Run this in the Supabase SQL editor after 0001_init.sql
-- =========================================================

alter table public.items add column if not exists pickup_location text;

-- Helpful demo values for the seeded items
update public.items set pickup_location = 'Library Front Desk'
  where id = 'a0000000-0000-4000-8000-000000000001' and pickup_location is null;
update public.items set pickup_location = 'Engineering Lab 2'
  where id = 'a0000000-0000-4000-8000-000000000002' and pickup_location is null;
update public.items set pickup_location = 'Reading Room Desk 4'
  where id = 'a0000000-0000-4000-8000-000000000003' and pickup_location is null;
update public.items set pickup_location = 'Sports Complex Locker'
  where id = 'a0000000-0000-4000-8000-000000000004' and pickup_location is null;
update public.items set pickup_location = 'Chemistry Block Reception'
  where id = 'a0000000-0000-4000-8000-000000000005' and pickup_location is null;
update public.items set pickup_location = 'Student Lounge Shelf'
  where id = 'a0000000-0000-4000-8000-000000000006' and pickup_location is null;
update public.items set pickup_location = 'Design Studio Cabinet'
  where id = 'a0000000-0000-4000-8000-000000000007' and pickup_location is null;

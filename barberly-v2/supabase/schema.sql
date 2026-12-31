-- BARBERLY: additive admin access setup for the existing project.
-- Safe to re-run. Does not drop bookings or other existing data.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
create or replace function public.is_barberly_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_barberly_admin() from public;
grant execute on function public.is_barberly_admin() to authenticated;

drop policy if exists "Admins can read admin list" on public.admin_users;
create policy "Admins can read admin list" on public.admin_users
for select to authenticated using (public.is_barberly_admin());

create table if not exists public.closed_slots (
  id uuid primary key default gen_random_uuid(),
  booking_date date not null,
  slot_time time not null,
  created_at timestamptz not null default now(),
  unique (booking_date, slot_time),
  check (slot_time >= time '15:00' and slot_time < time '22:00')
);
alter table public.closed_slots enable row level security;
drop policy if exists "Public can view closed slots" on public.closed_slots;
create policy "Public can view closed slots" on public.closed_slots for select using (true);
drop policy if exists "Authenticated users manage closed slots" on public.closed_slots;
drop policy if exists "Admins manage closed slots" on public.closed_slots;
create policy "Admins manage closed slots" on public.closed_slots for all to authenticated
using (public.is_barberly_admin())
with check (public.is_barberly_admin());

-- Setelah membuat akun admin di Authentication > Users, daftarkan user_id:
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = 'EMAIL_ADMIN_KAMU';

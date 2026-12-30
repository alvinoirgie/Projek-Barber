-- BARBERLY v2 schema. Jalankan di Supabase SQL Editor.
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_phone text not null check (customer_phone ~ '^08[0-9]{8,12}$'),
  service_id text not null,
  service_name text not null,
  price integer not null check (price >= 0),
  barber text not null default 'Barber tersedia siapa saja',
  booking_date date not null,
  slot_time time not null,
  note text,
  status text not null default 'Menunggu konfirmasi',
  created_at timestamptz not null default now(),
  unique (booking_date, slot_time)
);
create table if not exists public.closed_slots (
  id uuid primary key default gen_random_uuid(),
  booking_date date not null,
  slot_time time not null,
  created_at timestamptz not null default now(),
  unique (booking_date, slot_time)
);
alter table public.bookings enable row level security;
alter table public.closed_slots enable row level security;
-- Initial testing policy: customer can create a booking and everyone can read public availability.
-- Intentionally NO public SELECT policy on bookings: phone-only lookup is not secure.
create policy "public can create booking" on public.bookings for insert to anon, authenticated with check (true);
create policy "public can read closed slots" on public.closed_slots for select to anon, authenticated using (true);
-- Add authenticated admin-only policies for closed_slots INSERT/DELETE after admin auth is configured.
-- Add verified customer lookup (OTP) through an Edge Function or authenticated RPC before enabling cross-device lookup.

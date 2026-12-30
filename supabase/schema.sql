-- BARBERLY database schema
create extension if not exists pgcrypto;

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  price integer not null check (price >= 0),
  duration_minutes integer not null default 30,
  image_url text default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.barbers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  specialty text default '',
  image_url text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Admin membuat slot tanggal dan jam yang tersedia dari dashboard.
create table if not exists public.availability_slots (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid references public.barbers(id) on delete cascade,
  slot_date date not null,
  start_time time not null,
  end_time time not null,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  unique (barber_id, slot_date, start_time),
  check (end_time > start_time)
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text unique not null,
  customer_name text not null,
  customer_phone text not null,
  service_id uuid references public.services(id) on delete set null,
  barber_id uuid references public.barbers(id) on delete set null,
  slot_id uuid references public.availability_slots(id) on delete set null,
  booking_date date not null,
  start_time time not null,
  service_name text not null,
  amount integer not null check (amount >= 0),
  status text not null default 'pending' check (status in ('pending','confirmed','completed','cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  customer_note text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'BARBERLY',
  tagline text not null default 'A better cut. A better day.',
  hero_title text not null default 'Good hair days start here.',
  hero_description text not null default 'Potongan rapi, suasana nyaman, dan waktu booking yang bisa kamu atur sendiri.',
  hero_image text default '',
  whatsapp_number text default '',
  address text default '',
  opening_note text default 'Setiap hari · 10.00–21.00',
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- Public read access untuk konten yang aktif.
alter table public.services enable row level security;
alter table public.barbers enable row level security;
alter table public.availability_slots enable row level security;
alter table public.bookings enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "Public can view active services" on public.services;
create policy "Public can view active services" on public.services for select using (is_active = true or auth.role() = 'authenticated');
drop policy if exists "Public can view active barbers" on public.barbers;
create policy "Public can view active barbers" on public.barbers for select using (is_active = true or auth.role() = 'authenticated');
drop policy if exists "Public can view available slots" on public.availability_slots;
create policy "Public can view available slots" on public.availability_slots for select using (is_available = true or auth.role() = 'authenticated');
drop policy if exists "Public can view site settings" on public.site_settings;
create policy "Public can view site settings" on public.site_settings for select using (true);

-- Customer can create booking. Admin operations require authenticated user.
drop policy if exists "Anyone can create booking" on public.bookings;
create policy "Anyone can create booking" on public.bookings for insert with check (true);
drop policy if exists "Admin can manage bookings" on public.bookings;
create policy "Admin can manage bookings" on public.bookings for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Customer lookup uses a secure RPC, not direct public table reads.
create or replace function public.lookup_booking(p_code text, p_phone text)
returns table (
  booking_code text, customer_name text, customer_phone text,
  service_name text, booking_date date, start_time time,
  amount integer, status text, payment_status text, customer_note text
)
language sql
security definer
set search_path = public
as $$
  select b.booking_code, b.customer_name, b.customer_phone,
         b.service_name, b.booking_date, b.start_time,
         b.amount, b.status, b.payment_status, b.customer_note
  from public.bookings b
  where upper(b.booking_code) = upper(p_code)
    and regexp_replace(b.customer_phone, '[^0-9]', '', 'g') =
        regexp_replace(p_phone, '[^0-9]', '', 'g')
  limit 1;
$$;
grant execute on function public.lookup_booking(text, text) to anon, authenticated;

-- Note:
-- For production, add an atomic booking RPC that locks/checks slot availability
-- before inserting, and tighten admin policies to a dedicated admin role/claim.
-- Do not treat any authenticated Supabase user as an admin in a public deployment.

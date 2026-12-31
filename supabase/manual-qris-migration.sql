-- BARBERLY manual QRIS migration. Does not drop or replace existing tables/data.
alter table public.bookings add column if not exists amount_received integer not null default 0;
create table if not exists public.payment_proofs (
 id uuid primary key default gen_random_uuid(),
 booking_id uuid not null references public.bookings(id) on delete cascade,
 customer_phone text not null,
 storage_path text not null unique,
 original_name text not null,
 created_at timestamptz not null default now()
);
alter table public.payment_proofs enable row level security;
create or replace function public.booking_phone_matches(p_booking_id uuid,p_phone text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.bookings b where b.id=p_booking_id and regexp_replace(b.customer_phone,'[^0-9]','','g')=regexp_replace(p_phone,'[^0-9]','','g'));
$$;
revoke all on function public.booking_phone_matches(uuid,text) from public;
grant execute on function public.booking_phone_matches(uuid,text) to anon,authenticated;
drop policy if exists "Customer can submit payment proofs" on public.payment_proofs;
create policy "Customer can submit payment proofs" on public.payment_proofs for insert to anon,authenticated
with check (public.booking_phone_matches(booking_id,customer_phone));
drop policy if exists "Admin can read payment proofs" on public.payment_proofs;
create policy "Admin can read payment proofs" on public.payment_proofs for select to authenticated using (public.is_barberly_admin());
drop policy if exists "Admin can manage payment proofs" on public.payment_proofs;
create policy "Admin can manage payment proofs" on public.payment_proofs for all to authenticated using (public.is_barberly_admin()) with check (public.is_barberly_admin());
-- Private bucket; customer can upload only to a folder named with an existing booking UUID.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('payment-proofs','payment-proofs',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Customers can upload booking proof" on storage.objects;
drop function if exists public.booking_proof_upload_allowed(text);
create or replace function public.booking_proof_upload_allowed(p_booking_id text,p_phone text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(
   select 1 from public.bookings
   where id::text=p_booking_id
   and regexp_replace(customer_phone,'[^0-9]','','g')=regexp_replace(p_phone,'[^0-9]','','g')
 );
$$;
revoke all on function public.booking_proof_upload_allowed(text,text) from public;
grant execute on function public.booking_proof_upload_allowed(text,text) to anon,authenticated;
create policy "Customers can upload booking proof" on storage.objects for insert to anon,authenticated
with check(
 bucket_id='payment-proofs'
 and public.booking_proof_upload_allowed(
   (storage.foldername(name))[1],
   (storage.foldername(name))[2]
 )
);
drop policy if exists "Admins can read booking proof" on storage.objects;
create policy "Admins can read booking proof" on storage.objects for select to authenticated
using(bucket_id='payment-proofs' and public.is_barberly_admin());
drop policy if exists "Admins can delete booking proof" on storage.objects;
create policy "Admins can delete booking proof" on storage.objects for delete to authenticated
using(bucket_id='payment-proofs' and public.is_barberly_admin());
-- Permit partial payment while customer submits more than one proof/payment.
do $$ declare c record; begin
 for c in select conname from pg_constraint where conrelid='public.bookings'::regclass and contype='c' and pg_get_constraintdef(oid) ilike '%payment_status%' loop
  execute format('alter table public.bookings drop constraint %I',c.conname);
 end loop;
end $$;
alter table public.bookings add constraint bookings_payment_status_check
 check (payment_status in ('unpaid','pending','partial','paid','failed','refunded')) not valid;
alter table public.bookings validate constraint bookings_payment_status_check;
-- Only verified admins may read/update booking records through this policy.
drop policy if exists "BARBERLY admins manage bookings" on public.bookings;
create policy "BARBERLY admins manage bookings" on public.bookings for all to authenticated
using(public.is_barberly_admin()) with check(public.is_barberly_admin());
grant select,update on public.bookings to authenticated;
grant insert on public.payment_proofs to anon,authenticated;
grant select,update,delete on public.payment_proofs to authenticated;
notify pgrst,'reload schema';

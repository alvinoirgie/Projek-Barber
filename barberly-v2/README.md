# BARBERLY V2

## Environment
Buat `.env` berdasarkan `.env.example`: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Admin setup
1. Di Supabase, buka Authentication > Users lalu buat akun admin (email + password).
2. Jalankan isi `supabase/v2-patch.sql` di SQL Editor.
3. Jalankan query berikut dengan mengganti email admin: `insert into public.admin_users (user_id) select id from auth.users where email = 'EMAIL_ADMIN_KAMU' on conflict do nothing;`
4. Login lewat tombol Admin login di footer website.

Patch SQL bersifat additive dan tidak menghapus tabel booking. Booking lintas perangkat masih membutuhkan verifikasi OTP WhatsApp. Pembayaran menggunakan QRIS manual dan bukti pembayaran disimpan pada bucket privat Supabase. Jalankan hanya file supabase/manual-qris-migration.sql untuk menambahkan tabel dan policy pembayaran pada database yang sudah ada.

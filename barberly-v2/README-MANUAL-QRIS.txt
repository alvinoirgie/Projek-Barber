BARBERLY V2 + QRIS MANUAL

1. Copy project files into a test folder (do not overwrite main project yet).
2. Keep existing .env values VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.
3. In Supabase SQL Editor, review then run supabase/manual-qris-migration.sql. This is a targeted migration; do NOT run the old full schema.sql over the existing database.
4. Verify public/qris-barberly.jpg is the correct active merchant QRIS before accepting real payments.
5. Run npm install, then npm run dev. Test booking, multiple proof uploads, admin proof viewing, recording received amount, and ACC after paid status.
6. Do not deploy until all tests pass.

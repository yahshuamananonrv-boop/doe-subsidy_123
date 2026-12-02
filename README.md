# DOE Subsidy Site Report vs LandBank Reconciliation

Static web app (HTML + JavaScript, no build step). Everything runs in the browser:
password-protected LandBank files are decrypted locally and never uploaded to a server.

## Deploy on Vercel
1. Put these files in a GitHub repository (or run `npx vercel --prod` inside this folder).
2. In Vercel: Add New → Project → Import the repository.
3. Framework Preset: **Other**. Leave Build Command and Output Directory empty.
4. Deploy.

## Sign-in and data storage

When the Vercel environment variables `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (and optionally `APP_URL`) are set, the app requires sign-in and keeps all data in a shared Supabase database. Every record is tagged with its site (LandBank station code); database row-level security lets Site Focals read and change only their own site, while Administrators and HR Admins see all sites. Admin actions (create/deactivate users, invite and reset links) run in `api/admin.js` on Vercel's server, which re-checks the caller on every request. The database setup script is kept outside this repository.

Without those variables the app runs in this-browser mode (IndexedDB), as before.

After changing any of these variables in Vercel, deploy again (a new commit or Redeploy) so the server picks them up. Paste the full secret key — a masked copy (with • dots) is rejected with a clear error.

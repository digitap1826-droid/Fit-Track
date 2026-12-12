# FORM training log

## Run locally

Use Node 24 and npm. Run `npm ci`, then `npm test` and `npm run dev`. Visit http://localhost:3000. For a production build use `npm run build` followed by `npm start`.

Without both environment variables the app opens a browser-local demo with sample sessions. Settings lets you clear sample data. Demo records remain on the browser and never merge into a Google account. Avoid sensitive data on shared devices.

## Google account login

1. Create a project at https://supabase.com/dashboard. Select a region and store the database password privately.
2. In SQL Editor run the entire file `supabase/migrations/001_training.sql` once on a new project. The migration enables row-level security. The app seeds the default library and six routines from model.ts on first save.
3. In Supabase Authentication, open Providers and choose Google. Copy the callback URL, typically `https://PROJECT_REF.supabase.co/auth/v1/callback`.
4. At https://console.cloud.google.com/ open Google Auth Platform for your project. Set the app name, support email and audience. Use the basic openid, email and profile scopes. Add authorized test users while testing. Create a Web application OAuth client. Include http://localhost:3000 and your production origin under authorized JavaScript origins. Paste the exact Supabase callback URL under authorized redirect URIs.
5. Put the Google client ID and secret in Supabase's Google provider settings, enable the provider and save. Keep the secret solely in the provider settings. Follow Google's publication and verification requirements before opening to the public.
6. Under Supabase Authentication URL Configuration set Site URL to the final site origin (localhost for local testing). Add exact redirect URLs for the root path with trailing slash and /?reset on each allowed origin. Keep email authentication enabled for the optional email flow. Configure email confirmation and SMTP for production.
7. Copy .env.example to .env.local. Set NEXT_PUBLIC_SUPABASE_URL to the project URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to its publishable or anon key. Never put a service role key, database password or OAuth secret here. Restart the dev server. Choose Continue with Google and select an authorized account.
8. The app loads the signed-in profile on login and refresh. Avoid simultaneous changes across tabs or devices. A version mismatch stops cloud writes to prevent overwrites. Export session CSV and reload if a save fails. Wait for saves before closing a tab. CSV does not include templates or drafts.

## Publish

Create an empty private GitHub repository. From this extracted folder run `git init -b main`, `git add .`, check `git status` for secrets, then `git commit -m "Add FORM"`, `git remote add origin YOUR_REPOSITORY_URL` and `git push -u origin main`.

Import the repository at https://vercel.com/new as Next.js using the repository root and Node 24. Add the two public environment variables for the production Supabase project, deploy and copy the HTTPS origin. Update Google origins, Supabase Site URL and the redirect allowlist as above. Rebuild after changing public variables. Use separate projects for testing and production.

## Release checks

- Open the deployment in a private window. Confirm the Google account chooser opens and returns to the correct domain. Verify that an unused account has no sessions. Save a workout, refresh, sign out and sign in on another device.
- With a second account confirm no first-account records appear. Check that reads of the first owner's rows return nothing. Test email registration and reset with a test mailbox.
- Record completed sets of 40 kg × 12, 45 kg × 10 and 50 kg × 8. Expect 1,330 kg. Confirm warm-ups are excluded. Edit and delete the session and check the chart, calendar and CSV. Test mobile keyboard and touch input.
- Test account deletion only on a disposable account. Check the user and dependent records disappear in Supabase.

The versioned account snapshot and relational reporting tables update together. Reporting row IDs represent positions within a snapshot. A save rebuilds the account's reporting rows, so load-test before supporting large histories. The demo has no hosted accounts. Live provider sign-in, email delivery and production deployment require the configuration above.

## Weekly planning

Choose My plan, then Plan workout on a weekday. Name it, optionally copy a template or another day, and choose exercises. New exercise saves a movement in the library and adds it to the editor. Save the day to repeat it weekly. Copied days are independent. Choose Rest day to remove an assignment. Start opens a separate workout log for today. Your history changes only when you finish a workout. The recurring schedule lives in the existing profile document and needs no additional migration.

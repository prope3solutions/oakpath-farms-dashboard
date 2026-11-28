# Farm app (Oak Path Farms first)

Farm management app built by Prope3 Solutions. Owners and managers get an overview dashboard; workers get a phone-first screen for logging stock, sales, expenses and tasks.

- Design reference: [reference/mockup.html](reference/mockup.html), the approved interactive mockup (sample data only). The running app also serves it at `/mockup.html`.
- Project rules: [CLAUDE.md](CLAUDE.md).

## Stack

Next.js (App Router) + TypeScript, Tailwind CSS + shadcn/ui, Supabase (Postgres, Auth). All schema lives in `supabase/migrations/` as plain SQL.

## Run locally

Needs Node 20+, Docker Desktop running, and the Supabase CLI (via `npx supabase`).

```bash
npm install
cp .env.example .env.local      # then fill it in (see below)
npm run db:start                # local Postgres + Auth in Docker, applies migrations and the dev seed
npm run dev                     # http://localhost:3000
```

For the local stack, `npm run db:start` prints the API URL and publishable key to put in `.env.local`. The local ports are 553xx so they don't clash with other Supabase projects on the same machine.

## Database

| Command | What it does |
| --- | --- |
| `npm run db:reset` | Rebuild the local database from the migrations and the dev seed |
| `npm run db:test` | Run the RLS test script (farms can't see each other, roles behave) |

The dev seed (`supabase/seed.sql`) loads only into the **local** database. Never run it against a shared or production project.

## How farms join

There is no public sign-up. The public site (`/`) has **Book a demo** (`/demo`) and **Partner login** (`/login`).

1. A farmer fills in Book a demo: their details, farm type, staff size and brand colours.
2. A platform admin opens `/admin`, reviews the request and taps **Approve and create farm**. This creates the farm with the requested name and colours, and gives an owner link to send on WhatsApp or by email.
3. The farmer opens the link, chooses a password and lands in their farm as owner.
4. The owner invites their own staff from Team and tasks.

To make yourself a platform admin on a shared project, sign up through any invite link (or create the user in the Supabase dashboard), then run once in the SQL editor:

```sql
insert into public.platform_admins (user_id)
select id from public.profiles where lower(email) = lower('you@example.com');
```

## Email

The app sends its own emails with nodemailer over SMTP (`src/lib/email`): "we got your request", "new request" to the platform team, "your farm is ready" with the owner link, and staff invites. Settings are in `.env.example` (`SMTP_*`, `EMAIL_FROM`, `ADMIN_NOTIFY_EMAIL`). Free options: Gmail with an app password, or Brevo (300 a day). With no `SMTP_HOST`, nothing is sent and screens show the link to copy or share on WhatsApp instead.

Password reset emails are sent by Supabase Auth, not the app. On the hosted project, in the Supabase dashboard:

1. **Authentication > Emails > SMTP Settings**: turn on custom SMTP and enter the same SMTP details. (Supabase's built-in sender only reaches project team members and is limited to a few emails an hour.)
2. **Authentication > Email Templates**: paste `supabase/templates/recovery.html` into *Reset password* and `confirmation.html` into *Confirm signup*. Their links work even when opened in another browser or mail app.
3. **Authentication > URL Configuration**: set Site URL to the app's address and add `<app address>/**` to Redirect URLs.

Locally, every email lands in Mailpit at http://127.0.0.1:55324.

## Daily reminders

Every morning (07:00 UTC, see `vercel.json`) Vercel Cron calls `/api/cron/reminders`. Owners get one email listing salaries due or late and vaccines due. To turn it on for a deployment:

1. Make a long random secret (at least 24 characters), e.g. `openssl rand -hex 24`.
2. In Vercel, set the environment variable `CRON_SECRET` to it. Email (SMTP) must also be set up.
3. In the Supabase SQL editor for that project, run once:
   ```sql
   insert into app.cron_keys (key_hash)
   values (encode(sha256(convert_to('<the secret>', 'UTF8')), 'hex'));
   ```

The database only answers the reminder query when given that secret, so the app never needs the service-role key. Locally, the seed sets the key `local-dev-cron-secret-not-for-real-use` (also in `.env.local`). Try it with:

```bash
curl -H "Authorization: Bearer local-dev-cron-secret-not-for-real-use" http://localhost:3000/api/cron/reminders
```

## Photos

Photos on animal records, expense receipts and vaccine doses go to a private `photos` bucket (`*_photos_storage_adapter.sql`, wrapped by `src/lib/storage`). Phones shrink them to 1600 px before upload. Managers see them through links that expire after an hour.

## Logos

Logos live in a public Supabase Storage bucket, `logos` (`supabase/migrations/*_storage_adapter.sql`, wrapped by `src/lib/storage`). Farmers can upload one on Book a demo, and owners can change it in Farm settings. Images are shrunk to 512 px in the browser before upload, and the demo form suggests brand colours from the logo.

## Troubleshooting local Supabase

`supabase link` writes image versions into `supabase/.temp/` (`*-version`, `storage-migration`). If they don't match the CLI's own set, local start fails (missing image, storage "Migration ... not found", or storage "Invalid Compact JWS"). Rename those files (for example add `.bak`), then run `npx supabase stop --no-backup` and `npm run db:start`. The local publishable key is printed by `npx supabase status`, and it must match `.env.local`.

## Demo

To show the app to a manager or staff, see [docs/demo-guide.md](docs/demo-guide.md). Demo logins (password `farm-demo-1`): `manager@demo.local`, `staff@demo.local`, `owner@demo.local`, and `admin@demo.local` (platform admin, reviews farm requests). They exist only in the local database.

## Checks

`npm run check` runs lint and typecheck. Run it before each commit.

## Deploy

The `main` branch still deploys the static mockup on Vercel. This app is built on the `app` branch and will replace it when ready (Vercel framework preset then becomes Next.js).

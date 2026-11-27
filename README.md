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

## Demo

To show the app to a manager or staff, see [docs/demo-guide.md](docs/demo-guide.md). Demo logins (password `farm-demo-1`): `manager@demo.local`, `staff@demo.local`, `owner@demo.local`, and `admin@demo.local` (platform admin, reviews farm requests). They exist only in the local database.

## Checks

`npm run check` runs lint and typecheck. Run it before each commit.

## Deploy

The `main` branch still deploys the static mockup on Vercel. This app is built on the `app` branch and will replace it when ready (Vercel framework preset then becomes Next.js).

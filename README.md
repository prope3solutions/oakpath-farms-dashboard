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

## Demo

To show the app to a manager or staff, see [docs/demo-guide.md](docs/demo-guide.md). Demo logins (password `farm-demo-1`): `manager@demo.local`, `staff@demo.local`, `owner@demo.local`. They exist only in the local database.

## Checks

`npm run check` runs lint and typecheck. Run it before each commit.

## Deploy

The `main` branch still deploys the static mockup on Vercel. This app is built on the `app` branch and will replace it when ready (Vercel framework preset then becomes Next.js).

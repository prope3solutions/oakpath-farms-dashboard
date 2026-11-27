# Oak Path Farms App

Farm management app for Oak Path Farms, built by Prope3 Solutions. The current `index.html` is the approved interactive mockup (sample data only). It is the visual and UX reference for the real build.

## Direction

- First client: Oak Path Farms (domain oakpathfarm.ng). Build for them only first, then extend into a paid platform other farmers can use.
- Do not build public signup, billing or a marketing side yet. Do build the data model multi-tenant from day one so that later work is additive, not a rewrite.
- Never hard-code the farm's name, logo or colours in components. Read them from the `farms` table.
- The client liked the mockup. Keep its look and screens; change only small things he asks for.
- The owner and staff enter their own data, so there is no need to pre-ask the client what he grows or raises. Crops, livestock types and products are user-defined.

## Two sides, one app

- Owner / manager: overview dashboard (read-heavy, charts, totals, alerts).
- Worker: fast data entry on a phone. Few taps, big buttons, plain words, works on a slow connection. Inventory in and out must be the easiest thing in the app.

## Stack (decided)

- Next.js (App Router) + TypeScript, deployed on Vercel.
- Supabase: Postgres, Auth, Storage. Dev project and prod project are separate Supabase accounts/projects; never point dev at prod.
- Tailwind CSS + shadcn/ui. react-hook-form + zod for forms.
- PWA (installable, large touch targets) for workers. Offline queue is a later phase.
- Paystack for subscriptions later (not now).
- Keep Supabase swappable: all schema lives as SQL migration files in `supabase/migrations/`, plain Postgres only, no Supabase-only extras (no edge functions). Wrap auth and file upload in a thin module (`lib/auth`, `lib/storage`) so a swap touches one place.

## Data rules

- Every table has `farm_id`. Row-level security on every table, scoped by the user's membership in that farm. Never use the service-role key in client code or to bypass RLS.
- Roles per farm via a `memberships` table: `owner`, `manager`, `worker`. One user may belong to several farms later.
- Inventory is a ledger: stock is the sum of `stock_movements` (in/out/adjust) rows, never an editable quantity. Every movement records who, when, why.
- Money in kobo as integers. Format with `naira()` / `compact()` helpers (port from the mockup).
- Soft delete (`deleted_at`) plus an `audit_log` for edits and deletes.
- Owner overview numbers come from SQL views/functions, not from loading rows into the browser.

## Brand

- Logo files are in `assets/`.
- Colours: forest `#0D3B1E`, forest-2 `#16502B`, leaf `#4CB04A`, lime `#B0CB38`, sun `#FFC954`.
- Fonts: EB Garamond for headings, Figtree for body and numbers.
- Currency is naira.

## Mockup reference (`index.html`)

- Sample data lists: `FIELDS`, `LIVE`, `INV`, `PRODUCTS`, `S` (orders, expenses, tasks, UI state), `STAFF`.
- Screens: overview, fields, livestock, inventory, sales, expenses, team.
- Charts are plain SVG (`drawBars`, `drawLine`, `spark`).
- Do not edit it while building the app. Keep the mockup's Vercel preview alive for the client.

## Conventions

- Check every screen at 390 px width and on desktop.
- Plain, short labels. A worker should never need training.
- Keep a visible "Preview build, sample data" note on any screen still showing fake data.
- Commit small and often. Run lint and typecheck before each commit.

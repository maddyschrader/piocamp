# PioCamp

The "Common App for camps": one site where Front Range families find, compare and book summer camps, and where camps run registration, rosters and check-in. A PioCare company.

The full product spec and build log live in [`PIOCAMP_BUILD.md`](./PIOCAMP_BUILD.md).

## Three interfaces, one app

| Interface     | URL                      | Who                          |
| ------------- | ------------------------ | ---------------------------- |
| Family Portal | `/`, `/camps`, `/family` | Parents and guardians        |
| Camp Portal   | `/camp`                  | Camp owners, managers, staff |
| Admin Console | `/admin`                 | PioCamp team                 |

Sign-in pages: families `/login`, camps `/camps/login`, admins `/admin/login`.

## Stack

Next.js 15 (App Router) · TypeScript (strict) · Tailwind CSS v4 + shadcn/ui-style components · Supabase (Postgres, Auth, Storage, RLS) · Vitest. More (Stripe Connect, Mapbox, Resend, Playwright) arrives in later phases.

## Run it locally

You need **Node 22+** and **Docker** (for the local Supabase stack).

```bash
npm install
```

```bash
npm run db:start
```

The first `db:start` downloads the Supabase containers (a few minutes). When it finishes it prints your local URLs and keys.

Create `.env.local` from the template:

```bash
cp .env.example .env.local
```

Fill in the three Supabase values. You can print them any time with:

```bash
npx supabase status -o env
```

Use `API_URL` for `NEXT_PUBLIC_SUPABASE_URL`, `ANON_KEY` for `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SERVICE_ROLE_KEY` for `SUPABASE_SERVICE_ROLE_KEY`.

Apply the database migrations and local seed:

```bash
npm run db:reset
```

Load camps and demo data:

```bash
npm run seed
```

This imports the 38 real Colorado camps from `seed/colorado_camps.csv` as unclaimed listings, then creates 8 fictional **DEMO** camps and 5 fictional families. Both steps are safe to re-run. Edit the CSV and run `npm run seed:camps` again to update listings.

Camp addresses are looked up with free public geocoders (US Census, then OpenStreetMap), so no API key is needed. Results are cached in `seed/geocode-cache.json`, which is committed, so a normal run makes no lookups. Camps without a single address (or that can't be found) are placed at their city center and marked approximate. To skip the network entirely, use `npm run seed:camps -- --offline`. If `NEXT_PUBLIC_MAPBOX_TOKEN` is set, Mapbox is used for lookups instead.

"Financial aid available" is set when the CSV's scholarships column says yes or a camp accepts CCAP (Colorado's childcare assistance program).

Start the app:

```bash
npm run dev
```

Open http://localhost:3000.

### Try the three portals

- **Family:** go to `/signup` and create an account. You land on `/family`.
- **Camp:** go to `/camps/signup` and create an account. You land on `/camp`.
- **Admin:** go to `/admin/signup` and sign up with `admin@piocamp.test` (pre-approved in the local seed). You land on `/admin`.

**Demo accounts** (from `npm run seed`, local password `piocamp-demo-2027`):

| Who                  | Email                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------- |
| Families             | `family1@demo.piocamp.test` … `family5@demo.piocamp.test` (`family2.partner@…` is a second guardian) |
| Camp owner           | `owner.sunny-peaks@demo.piocamp.test` (also `owner.rocket-lab`, `owner.mile-high-soccer`, …)         |
| Camp manager / staff | `manager.sunny-peaks@demo.piocamp.test`, `staff.sunny-peaks@demo.piocamp.test`                       |
| Admin                | `admin@demo.piocamp.test`                                                                            |

Admin accounts need an approved email. To approve another one:

```bash
npm run admin:allow -- someone@example.com
```

Magic-link and confirmation emails are caught locally by Mailpit at http://127.0.0.1:54324. Supabase Studio is at http://127.0.0.1:54323.

The design style guide is at `/styleguide` (development only).

## Scripts

| Script                  | What it does                                        |
| ----------------------- | --------------------------------------------------- |
| `npm run dev`           | Start the app on port 3000                          |
| `npm run build`         | Production build                                    |
| `npm test`              | Unit tests (Vitest)                                 |
| `npm run test:db`       | Database security (RLS) tests; needs local Supabase |
| `npm run seed`          | Import real camps + create demo data                |
| `npm run seed:camps`    | Import / update real camps from the CSV only        |
| `npm run seed:demo`     | Rebuild demo camps, families and registrations only |
| `npm run lint`          | ESLint                                              |
| `npm run typecheck`     | TypeScript check                                    |
| `npm run format`        | Prettier                                            |
| `npm run db:start/stop` | Start or stop local Supabase                        |
| `npm run db:reset`      | Rebuild the local database from migrations and seed |
| `npm run db:types`      | Regenerate `src/lib/supabase/types.ts` from the DB  |
| `npm run admin:allow`   | Approve an email for an admin account               |

## Project layout

```
src/app/(site)/        public pages + Family Portal (shared header/footer)
src/app/camp/          Camp Portal
src/app/admin/         Admin Console (console) + its sign-in pages (auth)
src/app/styleguide/    dev-only style guide
src/components/ui/     shadcn-style primitives (Button, Input, Card, ...)
src/lib/theme.ts       design tokens + contrast helpers (CSS side: src/app/globals.css)
src/lib/auth/          roles, server actions, session helpers
src/lib/supabase/      Supabase clients + generated DB types
src/middleware.ts      session refresh + route protection by role
supabase/migrations/   SQL migrations (RLS lives here)
seed/                  real-camp CSV and import scripts
```

## Troubleshooting

- **Supabase image pulls fail behind a restrictive network.** The CLI pulls from GitHub's container registry by default. To pull from Docker Hub instead, set `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io` before `npm run db:start`.
- **"Missing environment variable"** means `.env.local` is missing or incomplete. See the setup steps above.

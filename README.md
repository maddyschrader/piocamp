# PioCamp

A marketplace platform connecting Colorado camp providers with families — one account for
families to browse, register, sign waivers, and pay across many camps; a camp-management
backend (in the spirit of CampMinder) for camps to run programs, scheduling, health records,
staffing, and family communications.

> **Branding note:** the color palette in `src/app/globals.css` (the `--brand-*` tokens) is a
> placeholder teal/blue. This environment's network sandbox couldn't reach piocarellc.com to
> pull the real brand colors — once you have hex codes or a screenshot, swap the values in that
> one file and the whole app re-themes.

## Stack

- **Next.js 16** (App Router, Server Actions) + **TypeScript**
- **Prisma 7** ORM + **PostgreSQL** (local dev via `prisma dev`, production via any Postgres host)
- **Auth.js v5** (credentials-based login, JWT sessions, role-based access via `src/proxy.ts`)
- **Stripe** (Checkout + Connect for marketplace payouts split between camps and the platform)
- **Tailwind CSS v4**

Next.js 16 renamed `middleware.ts` to `proxy.ts`, and when using a `src/` directory it must
live at `src/proxy.ts` (not the repo root) or it silently never runs. Also note: `create-next-app`
on this Next.js version defaults to `cacheComponents: true` in `next.config.ts`, which requires
every dynamic data access to be wrapped in Suspense or cached — not a good fit for an
authenticated, fully-dynamic app like this one, so it's turned off here.

## Project structure

- `src/app/(marketing)` — public homepage, `/camps` browse, program detail pages
- `src/app/account` — family portal (campers, registrations, announcements from their camps)
- `src/app/camp-portal` — camp organization portal:
  - `programs` — program/session CRUD, publish toggle
  - `roster` — daily attendance marking
  - `bunks` — cabin/group assignment per session
  - `health-center` — medication/injury/illness/visit logging per session
  - `staff` — team member management + per-session staffing assignments
  - `announcements` — posts that surface on the family account page
  - `settings` — Stripe Connect onboarding
- `src/app/platform-admin` — platform admin (organization approval)
- `src/app/register`, `src/app/checkout` — registration → checkout → payment flow
- `src/app/api/webhooks/stripe` — Stripe webhook handler
- `prisma/schema.prisma` — full data model
- `src/proxy.ts` — route protection (Next 16 renamed `middleware.ts` → `proxy.ts`)

## Screenshots

Captured from the seeded demo data (all 14 are in `screenshots/`):

| | |
|---|---|
| ![Home](screenshots/01-home.png) | ![Browse camps](screenshots/02-browse-camps.png) |
| ![Family account](screenshots/04-family-account.png) | ![Camp portal dashboard](screenshots/07-camp-dashboard.png) |
| ![Bunks & Groups](screenshots/10-camp-bunks.png) | ![Health Center](screenshots/11-camp-health.png) |

## Local development

```bash
npm install
cp .env.example .env   # then fill in the values

# Start a local Postgres instance (bundled with Prisma, no Docker needed)
npx prisma dev --name coloradocamps --port 51213 --db-port 51214

# In another terminal: apply the schema and seed demo data
npx prisma migrate dev
npx prisma db seed

npm run dev
```

Seeded accounts (all password `Password123!`):

| Role | Email |
|---|---|
| Platform admin | `admin@piocamp.com` |
| Camp owner (Rocky Mountain Adventures) | `owner@rockymountainadventures.com` |
| Family | `family@example.com` |

## Payments

The checkout flow uses Stripe Connect (destination charges): families pay the platform, funds
transfer to the camp's connected account minus a platform fee (`Organization.platformFeeBps`,
default 5%). Until `STRIPE_SECRET_KEY` is set and a camp completes Connect onboarding
(`/camp-portal/settings`), checkout falls back to a dev-only "simulate payment" button so the
flow can be tested end-to-end without live keys. That fallback is disabled outside development.

To enable real payments:
1. Add `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` to `.env`.
2. Point a Stripe webhook at `/api/webhooks/stripe` for the `checkout.session.completed` event.
3. Each camp connects their Stripe account from the camp portal's Settings page.

## What's built vs. what's next

**Built:** org signup + platform-admin approval, program/session CRUD, public browse + program
detail, family camper profiles, single-session registration → Stripe Checkout → confirmation,
daily attendance, Stripe Connect onboarding, bunk/cabin assignment, health center logging,
staff management + session staffing, and camp → family announcements.

**Not yet built** (natural next steps): multi-item cart (register several campers/sessions in
one checkout), waiver e-signature flow (schema exists — `WaiverTemplate`/`WaiverSubmission` —
UI doesn't yet), refunds/cancellations, discount codes (schema exists, no UI), staff job
postings/applicant tracking (schema exists, no UI), email notifications (staff invites currently
show a one-time temp password in the UI instead of emailing it), search/filtering on the browse
page, capacity-aware waitlisting at registration time.

## Production deployment (not yet configured)

Recommended: Vercel for the app, a managed Postgres (Neon, or Prisma Postgres via
`npx prisma init --db`) for the database, real Stripe keys, and a real `AUTH_SECRET`
(`openssl rand -base64 32`). When self-hosting with `next start` anywhere other than Vercel,
also set `AUTH_TRUST_HOST=true` or sign-in fails with an `UntrustedHost` error.

**Push this to a remote (e.g. GitHub) soon** — this project lives in an ephemeral container.
A container restart with nothing pushed anywhere means the work is gone, as happened once
already during this build.

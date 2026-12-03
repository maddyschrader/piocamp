# PioCamp — Build Script for Claude Code

> **First steps for Claude Code**
> 1. Save this entire message, exactly as written, as `PIOCAMP_BUILD.md` in the project root. Treat it as the source of truth and keep the **Build Log** at the bottom updated as you go.
> 2. Confirm `seed/colorado_camps.csv` exists. If it doesn't, tell me and wait.
> 3. Read this whole document, then follow it phase by phase, starting with Phase 0. Stop at the end of each phase, show me what you built and how to run it, and wait for my OK before starting the next phase.

---

## 0. Instructions to Claude Code

You are building **PioCamp**, a two-sided web platform that makes camp sign-ups easy for families. Read this whole document before writing code.

Working rules:
- Build in the phases in Section 9. Finish one phase completely (code, migrations, seed data, tests passing, app running) before starting the next. Stop and summarize after each phase.
- Ask me before: adding a paid service, changing the tech stack, changing the data model in a way that breaks earlier phases, or anything involving real money or real child data.
- Use TypeScript everywhere, strict mode. No `any` unless commented why.
- Commit after each working step with a clear message.
- Never put secrets in code. Use `.env.local` and keep `.env.example` up to date.
- Mobile-first. Most parents will use this on their phone.
- Accessibility is a product feature here (we filter on ADA access), so the site itself must meet WCAG 2.1 AA: keyboard navigation, labels on every input, focus states, alt text, color contrast checked.
- When something in this spec is unclear, pick the simplest reasonable option, note it in the Build Log under "Decisions," and keep going.

---

## 1. Product overview

**PioCamp** is the "Common App for camps," a sister brand of **PioCare** (piocarellc.com), a Denver childcare and household staffing network. Launch market: Denver / Front Range, Colorado. Pilot: summer 2027.

**The problem:** Parents fill out 6–10 camp applications a summer with the same information, double-book weeks or leave a child uncovered, and can't easily find camps by week, hours, distance, age, or accessibility. Most small camps run on spreadsheets.

**The solution:** One site with three interfaces:

1. **Family Portal** – search, filter, compare, and save camps; build a reusable profile for each child once; put several camps for several kids in one cart and check out once; see the whole family's summer on one color-coded calendar.
2. **Camp Portal** (back office, modeled on CampMinder) – camps sign in to manage programs, sessions/weeks, capacity ("inventory"), pricing, registration questions, rosters, check-in, communications, and reporting.
3. **Admin Console** – PioCamp staff vet and onboard camps, manage commissions, maintain the shared question library, and see platform-wide metrics.

**Later expansion (design for it now, don't build yet):** before/after-school programs, year-round activities and classes, carpool matching, counselor/staff management.

**Reference products** (for feature inspiration only — do not copy their design, text, or code):
- Family side: Camply (joincamply.com, Atlanta camp directory) and Camperoo (camperoo.com, multi-camp booking).
- Camp side: CampMinder (campminder.com, camp management software).

**Business model:** Free for families. Camps pay PioCamp a referral fee, default **10% of each registration** (configurable per camp, e.g. lower for nonprofits). Family payments go to the camp, not through PioCamp's bank account.

---

## 2. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript** | One codebase for all three interfaces, server rendering for SEO on camp pages |
| Styling | **Tailwind CSS + shadcn/ui** | Fast, accessible components; theme with PioCare tokens |
| Database / Auth / Files | **Supabase** (Postgres + Auth + Storage + Row Level Security) | Managed, cheap at pilot scale, RLS keeps each camp's data walled off |
| Geo search | **PostGIS** (Supabase extension) | "Within X miles of my address" filter |
| Maps & geocoding | **Mapbox** (map view + address → lat/lng) | Generous free tier |
| Payments | **Stripe Connect (Standard accounts)** | Each camp connects its own Stripe account; family pays the camp directly; PioCamp's fee taken as an application fee |
| Email | **Resend** + React Email templates | Confirmations, reminders, receipts |
| Forms / validation | React Hook Form + Zod | Shared schemas on client and server |
| Calendar | FullCalendar (React) + `.ics` export | Family calendar and camp schedules |
| Tables / exports | TanStack Table + CSV/XLSX export | Rosters and reports |
| Charts | Recharts | Camp and admin dashboards |
| Testing | Vitest (unit), Playwright (end-to-end) | |
| Hosting | **Vercel** | Preview deploy per branch |

Data access: use the Supabase server client in Server Components and Server Actions. Write SQL migrations in `supabase/migrations`. Generate types with `supabase gen types`.

---

## 3. Brand & design system (match PioCare)

PioCamp must look like a sibling of piocarellc.com. Put these in `tailwind.config.ts` and CSS variables in `globals.css` so they can be changed in one place.

```css
:root {
  /* PioCare core palette */
  --navy:   #1C2B4A;  /* primary: headers, nav, hero backgrounds, primary text on light */
  --teal:   #1BBCD4;  /* secondary: links, active filters, tags, icons, focus rings */
  --amber:  #F5A623;  /* accent: primary CTA buttons ("Add to cart", "Register"), highlights, trust strip */
  --cream:  #F7F7F3;  /* page background (warm off-white) */
  --white:  #FFFFFF;  /* cards */
  --ink:    #1C2B4A;  /* body text */
  --muted:  #5B6577;  /* secondary text */
  --border: #E3E5EA;

  /* status */
  --success: #2E9E6B;
  --warning: #F5A623;
  --danger:  #D64545;
}
```

- **Fonts:** headings in **DM Serif Display**, body and UI in **DM Sans** (both via `next/font/google`).
- **Contrast check:** amber buttons get **navy text**, not white (white on amber fails AA). Teal used for text on white must be darkened (use `#0E8FA3` for teal text/links) — verify every pair passes 4.5:1.
- **Feel:** warm, friendly, trustworthy, personal — like PioCare. Rounded cards (`rounded-2xl`), soft shadows, generous white space, short headings, checkmark bullets, big stat callouts.
- **Logo:** wordmark "PioCamp" in DM Serif Display, navy, with a small amber accent (e.g. a sun or tent mark). Add "A PioCare company" under it in the footer, linking to piocarellc.com.
- **Camp-type colors** (for tags and the family calendar, one per child as well): build a set of 8 accessible distinct colors derived from navy/teal/amber plus complements; store in `lib/theme.ts`.
- Create a `/styleguide` page (dev only) showing every color, type style, button, card, tag, and form state.

---

## 4. Users, roles & permissions

| Role | Who | Can do |
|---|---|---|
| `family_owner` | Parent who created the account | Everything in their household |
| `family_member` | Second parent/guardian invited by owner | Same as owner, except delete household |
| `camp_owner` | Camp director | Everything for their camp org, incl. payouts, staff invites |
| `camp_staff` | Camp employee | Rosters, check-in, messages; **no** pricing or payout settings (owner can grant `camp_manager`) |
| `camp_manager` | Senior camp staff | Programs, sessions, pricing, reports; no payout/billing |
| `admin` | PioCamp team (at least 2 accounts) | Everything, plus impersonate-for-support (logged) |

Enforce with **Postgres RLS**, not just UI checks. A camp must never be able to read another camp's data, and only sees a child's information **after** that child is registered with that camp.

Auth: email + password and magic link; Google sign-in optional. Separate sign-in entry points (`/login` for families, `/camps/login` for camps) but one `auth.users` table with a `profiles.role`.

---

## 5. Data model (starting point — refine as needed)

```
households            id, name, primary_address, lat, lng, created_at
household_members     household_id, user_id, role (owner|member)
guardians             id, household_id, first, last, email, phone, relationship, is_primary
emergency_contacts    id, household_id, name, phone, relationship, can_pick_up (bool)
authorized_pickups    id, household_id, name, phone, photo_url
children              id, household_id, first, last, preferred_name, dob, grade, school,
                      gender (optional), tshirt_size, color (calendar color), photo_url
child_health          child_id, allergies, medications, dietary_needs, medical_conditions,
                      accessibility_needs, physician_name, physician_phone,
                      insurance_provider, insurance_policy, last_reviewed_at
                      -- sensitive: separate table, stricter RLS, encrypted columns (pgsodium)
child_documents       id, child_id, type (immunization|physical|IEP|other), file_path, expires_on

camp_orgs             id, name, slug, legal_name, ein, website, phone, email, description,
                      logo_url, photos[], is_nonprofit, status (applied|vetting|approved|live|paused),
                      commission_pct (default 10.0), stripe_account_id, license_number,
                      insurance_on_file (bool), background_checks (bool), staff_ratio,
                      listing_status (unclaimed|claimed|partner), external_url, source_url,
                      data_confidence (official site|directory listing), last_verified_at,
                      claimed_by_user_id, claimed_at
camp_staff            camp_org_id, user_id, role (owner|manager|staff)
locations             id, camp_org_id, name, address, lat, lng (PostGIS geography), parking_notes,
                      ada_features[] (see filter list), transit_notes
programs              id, camp_org_id, location_id, name, slug, description, camp_types[],
                      min_age, max_age, min_grade, max_grade, day_or_overnight,
                      gender (coed|girls|boys), skill_level, what_to_bring, photos[],
                      inclusion_notes, ada_features[], meals_provided, status (draft|published|archived),
                      season (summer_2027 etc.), copied_from_program_id
sessions              id, program_id, name, start_date, end_date, days_of_week[],
                      start_time, end_time, schedule_type (full_day|half_day_am|half_day_pm|overnight),
                      capacity, waitlist_capacity, price_cents, early_bird_price_cents,
                      early_bird_deadline, registration_opens_at, registration_closes_at, status
session_addons        id, session_id, name (Before care | After care | Lunch | Bus), price_cents,
                      start_time, end_time, capacity
discounts             id, camp_org_id, type (sibling|multi_week|promo_code|scholarship),
                      value_type (pct|fixed), value, code, rules (jsonb)
questions             id, scope (common|camp), camp_org_id (nullable), label, type
                      (text|long_text|select|multi|checkbox|date|file|signature), options, required
program_questions     program_id, question_id, sort
waivers               id, camp_org_id, title, body_md, version, requires_signature

carts                 id, household_id, status
cart_items            id, cart_id, child_id, session_id, addon_ids[], price_cents
orders                id, household_id, total_cents, status, created_at
registrations         id, order_id, child_id, session_id, status
                      (pending|confirmed|waitlisted|cancelled|refunded), answers (jsonb),
                      waiver_signatures (jsonb), price_cents, discount_cents,
                      commission_cents, stripe_payment_intent_id, checked_in_dates[]
waitlist_entries      id, session_id, child_id, position, offered_at, expires_at
saved_camps           household_id, program_id
saved_searches        household_id, name, filters (jsonb), notify (bool)
messages              id, camp_org_id, audience (session|program|all), subject, body, sent_at
reviews               id, program_id, household_id, rating, body, status (pending|published)
commission_statements id, camp_org_id, period_start, period_end, gross_cents, fee_cents, status
audit_log             id, actor_id, action, entity, entity_id, metadata, created_at
interest_flags        household_id, carpool_interest (bool), afterschool_interest (bool)
```

Design for expansion: name things generically enough (`programs` / `sessions`) that after-school and year-round classes fit later via a `program_kind` column (`camp|afterschool|class|league`).

---

## 6. Family Portal — features

### 6.1 Public pages (no login)
- **Home:** hero ("Every camp. One application."), search bar (ZIP/address + week + child age), category tiles, featured camps, how it works (Find → Add to cart → Apply once), trust strip (vetted camps, PioCare since 2015), FAQ, email capture.
- **Search / browse** at `/camps` with filters, list view and map view toggle, URL-encoded filters so searches are shareable.
- **Camp profile** at `/camps/[campSlug]` and **program page** at `/camps/[campSlug]/[programSlug]`: photos, description, ages, location map, schedule, every session with spots-left indicator, price, add-ons, accessibility details, what to bring, policies, reviews, "Add to cart" and "Save."
- **For Camps** landing page at `/for-camps` with "List your camp" intake form.
- SEO: metadata, Open Graph images, `sitemap.xml`, JSON-LD (`Event` / `Organization`) for each session.

### 6.1a Unclaimed listings (real camps that haven't joined yet)
Most camps will start as directory listings that we built from public info. They must be honest about that:
- On cards and camp pages, show a small "Listing — info from the camp's public website" label, plus the date it was last checked.
- The main button says **"Visit camp website"** (opens `external_url` in a new tab, with UTM tag `utm_source=piocamp`). Show no Register/Add to cart button, no price and no spots-left badge.
- Families can still **save** the camp, add it to their calendar as "planned", and click **"Notify me when this camp joins PioCamp"** (stored as demand; admins see counts per camp).
- A "Is this your camp? Claim this listing" link → claim flow (7.1).
- A "Report incorrect info" link → creates an admin task.
- Search ranks partner camps with bookable sessions above unclaimed listings only when the filters include specific weeks (because we can't confirm dates for unclaimed camps). Otherwise rank by relevance.
- Filters on dates, price or spots available should explain: "Some camps don't show dates yet — include listings without dates?" (toggle, default on).

### 6.2 Search, filter & sort (core feature — make it excellent)
Filters (all combinable, shown as chips; collapsible drawer on mobile):
- **Dates:** pick specific weeks on a summer week grid, or a date range; "only show camps that cover all my selected weeks" toggle
- **Child:** pick one of my children (auto-applies age/grade) or enter age / grade manually
- **Location:** distance from home or any address (1, 3, 5, 10, 20 mi), or draw/move map; neighborhood; near transit
- **Schedule:** full day / half day AM / half day PM / overnight; days of week; drop-off earliest time; pick-up latest time; **before-care and after-care available**
- **Camp type** (multi-select): Sports (with sub-sport), STEM/Coding, Arts & Crafts, Music, Theater & Dance, Outdoor & Nature, Academic/Tutoring, Language, Cooking, Faith-based, Specialty/Adventure, Day camp general, Overnight
- **Accessibility / inclusion (ADA):** wheelchair accessible facility, accessible restrooms, sensory-friendly / quiet space, 1:1 aide allowed or provided, staff trained in special needs, allergy-aware / nut-free, medication administration available, ASL or interpreter available, inclusion program
- **Price:** range slider (per week), "has scholarships / financial aid," sibling discount, early-bird available
- **Other:** coed / girls / boys, lunch provided, transportation/bus, spots available now, licensed childcare program, nonprofit, rating
- **Sort:** best match (default), soonest start, distance, price low→high, price high→low, rating, newest, most spots left

Search behavior:
- Free-text search across camp name, program name, description, tags (Postgres full-text search with `tsvector`; add trigram fuzzy match).
- Result cards: photo, camp name, program, ages, nearest session dates, hours, distance, price/week, type tags, accessibility icons, spots-left badge, Save heart, Compare checkbox.
- **Compare** up to 3 programs side by side.
- Empty state suggests which filter to loosen.
- **Guided search** ("Help me plan my summer"): a short quiz (kids, weeks needed, hours needed, budget, interests, accessibility needs) that produces a pre-filtered result set and a suggested week-by-week plan.

### 6.3 Account & family profile ("portfolio")
- Onboarding wizard after sign-up: household → guardians → children → health info → emergency contacts & pickups → documents. Save progress at each step; can skip and finish later.
- One profile per child, reused for every application ("fill out once").
- **Annual review prompt:** before first checkout each season, ask "Has anything changed with [child]'s health, allergies, or medications?" and update `last_reviewed_at`.
- Document vault: upload immunization record, physical form, etc., with expiration reminders.
- Invite a second guardian.

### 6.4 Cart & one-time checkout
- Cart holds multiple children × multiple sessions × add-ons, across multiple camps.
- Conflict checks before checkout: **same child double-booked** in overlapping sessions (block), child outside age range (block), session full (offer waitlist).
- Checkout steps: review cart → camp-specific extra questions (only questions not already answered by the profile; common-library questions answered once are reused) → waivers with e-signature → discounts/promo codes → payment → confirmation.
- Payment: one checkout experience for the family, but Stripe creates **one charge per camp** on each camp's connected account (direct charges with `application_fee_amount` = commission). Support pay-in-full and deposit + balance if the camp enables it.
- Confirmation page + email per camp with receipt, what to bring, and `.ics` file.

### 6.5 Family dashboard
- **Summer calendar:** week-by-week view, one color per child, shows every registered/waitlisted/saved session. **Gap alerts** ("Week of June 22: Ava has no camp") and **overlap alerts**. Export to Google/Apple calendar (`.ics` feed URL).
- My registrations (status, receipts, cancel/transfer per camp policy), waitlists, saved camps, saved searches with email alerts when matching camps or spots open.
- Messages from camps.
- Simple budget view: total committed this summer by child.
- Ask at sign-up: "Interested in carpool matching?" and "Interested in after-school programs?" (store in `interest_flags`, no feature yet).

---

## 7. Camp Portal — features (CampMinder-style back office)

### 7.1 Onboarding
- Public intake form (`/for-camps/apply`): camp info, contact, types, ages, location, licensing, insurance, background-check practices, staff ratio.
- Status flow: `applied` → admin schedules discovery call & vets → `approved` → camp owner gets invite email → sets password → **setup checklist**: org profile, locations, connect Stripe, add programs, add sessions, choose questions & waivers, preview, submit for review → admin publishes → `live`.
- **Claim a listing:** a camp finds its unclaimed listing → "Claim this listing" → enters name, role and work email. Auto-approve only if the email domain matches `external_url`'s domain. Otherwise it goes to the admin queue for manual verification. Once a claim is approved, the existing listing data is copied into the setup checklist, `listing_status` becomes `claimed`, and it becomes `partner` once they connect Stripe and publish a session. Saved-camp families and "notify me" families get an email when the camp becomes bookable.

### 7.2 Programs & inventory
- Create/edit programs with rich text, photos (drag-and-drop upload, reorder), types, ages, accessibility features, add-ons.
- Sessions: bulk-create weekly sessions ("Every week June 8 – Aug 14, Mon–Fri, 9–3, capacity 24, $375"), then edit individually.
- Capacity & waitlist per session and per add-on; live spots-left; manual hold spots.
- Pricing: base, early-bird with deadline, sibling and multi-week discounts, promo codes, scholarship codes.
- **Copy last season:** duplicate programs/sessions to next year with dates shifted.
- Draft / published / archived; preview as a family would see it.

### 7.3 Registration settings
- Pick questions from the **common question library** (so families with profiles skip them) or create custom questions; mark required.
- Upload waivers (versioned) requiring e-signature.
- Registration open/close dates; cancellation & refund policy text; deposit option.

### 7.4 Campers, rosters & operations
- Registrations list: filter by session, program, status, child age; search by name.
- Camper detail: profile, health info, allergies (red flag badges), emergency contacts, authorized pickups (with photos), answers, waivers, documents — **visible only for registered campers**, every view written to `audit_log`.
- Rosters per session/day, printable and exportable (CSV/XLSX/PDF): sign-in/out sheet, allergy & medical sheet, pickup list, t-shirt sizes, group assignments.
- **Daily check-in/check-out** on a tablet view with authorized-pickup verification.
- Waitlist management: auto-offer a spot when one opens, with expiring hold link to family.
- Manual registration / edits, refunds and cancellations (via Stripe), transfers between sessions.

### 7.5 Communications
- Email a session, program, or all families; templates (welcome, what to bring, reminder 3 days before); scheduled sends; message history.

### 7.6 Dashboard & reports
- KPIs: total registrations, revenue (gross, fees, net), **fill rate % by session** (heatmap by week), waitlist counts, new vs returning families, page views → registrations conversion.
- Reports: enrollment by week, revenue by program, demographics (age/grade), add-on usage, discounts used. All exportable.
- Commission statements (what PioCamp charged them, by month).

### 7.7 Team & settings
- Invite staff with roles (owner / manager / staff). Org profile, locations, Stripe connection status, notification settings.

---

## 8. Admin Console — features

- **Camp pipeline** (kanban): applied → vetting → approved → live → paused; notes, discovery-call date, vetting checklist (license, insurance, background checks, references, site visit).
- **Unclaimed listings:** a table of every unclaimed camp, ranked by family demand (saves + "notify me" clicks + website click-throughs). This is the outreach list for camp sales. Includes claim requests to approve, "report incorrect info" tasks, a "stale" flag when `last_verified_at` is more than 6 months old, and CSV import/export using the same columns as `seed/colorado_camps.csv`.
- Approve/publish/pause camps and individual programs; feature camps on home page.
- Per-camp commission %, with nonprofit default override.
- **Common question library** management.
- Platform metrics: GMV, fee revenue, registrations, active families, active camps, top searches, searches with zero results (demand signal), filter usage.
- Users: search families and camps, support impersonation (logged in `audit_log`, banner shown while impersonating).
- Review moderation.
- Monthly commission statements (export).
- Content: home page featured camps, FAQ, category tiles.

---

## 9. Build phases (do these in order)

### Phase 0 — Foundation
- Scaffold Next.js + TS + Tailwind + shadcn/ui + ESLint/Prettier. Set up Supabase locally (`supabase init`, `supabase start`).
- Implement design tokens, fonts, layout shells for the three interfaces (public/family, `/camp/*`, `/admin/*`), header/footer, `/styleguide`.
- Auth (families + camps + admin), `profiles.role`, protected route middleware.
- `.env.example`, README with setup steps.
- **Done when:** I can run `npm run dev`, sign up as a family, a camp owner, and an admin, and each lands in its own shell styled in PioCare colors.

### Phase 1 — Data model + seed data
- All migrations from Section 5, RLS policies, PostGIS, full-text search indexes.
- **Real Colorado camps:** I've put `colorado_camps.csv` in the repo's `seed/` folder (38 real Colorado camps, mostly Front Range). Write `seed/import-camps.ts` to load it:
  - Each row → one `camp_orgs` record with `listing_status = 'unclaimed'`, `status = 'live'`, `external_url` = the `website` column, `source_url`, `data_confidence`, and `last_verified_at` = `last_checked`.
  - Create one `locations` row per address and geocode it with Mapbox. If there's no street address, geocode the city/area, set `location_precision = 'approximate'`, and show "Multiple / approximate location" on the map.
  - Create one **program** per camp from the row: `camp_types` (split on `;`, mapped to the Section 6.2 type list), `min_age`/`max_age` parsed from `ages_published` (keep the original text in `ages_display`; if it can't be parsed, leave ages null and show the text), `day_or_overnight`, and `inclusion_notes`/`ada_features` **only** from `accessibility_inclusion_notes`. Never infer accessibility features that aren't in the file.
  - **Do not create sessions, prices or spots for real camps.** We don't have their 2027 dates or prices, and we must not publish made-up ones under a real camp's name. Show `schedule_notes` as text.
  - Make the import idempotent (upsert on a slug of the name) so I can edit the CSV and re-run it.
- **Fictional demo camps for testing booking flows:** also seed 8 clearly fake camps (names prefixed "DEMO –", e.g. "DEMO – Sunny Peaks Day Camp") with full programs, weekly sessions June–August 2027, prices, capacity and add-ons. Set `listing_status = 'partner'` so the cart and checkout can be tested end to end. Hide demo camps when `NEXT_PUBLIC_SHOW_DEMO=false` (the production setting).
- 5 fictional demo families with 1–3 kids each (fake names only).
- RLS tests proving a camp can't read another camp's data or unregistered children.
- **Done when:** seed runs cleanly and RLS tests pass.

### Phase 2 — Family discovery (public)
- Home page, `/camps` search with every filter and sort in 6.2, list + map view, camp and program pages, compare, save (prompts sign-in), guided search quiz.
- **Done when:** filters return correct results against seed data (add tests for each filter), works well on a 375px-wide phone, Lighthouse accessibility ≥ 95.

### Phase 3 — Family profiles & dashboard
- Onboarding wizard, child profiles, health (encrypted), contacts, pickups, document vault, invite guardian, saved camps/searches, family calendar with gap/overlap alerts and `.ics` export.

### Phase 4 — Cart & checkout
- Cart, conflict checks, dynamic camp questions, waivers + e-signature, discounts, Stripe Connect (**test mode only**), per-camp charges with application fee, confirmations + emails, waitlist join.
- **Done when:** a demo family can register 2 kids into 3 sessions at 2 different camps in one checkout using Stripe test cards, and each camp's connected test account shows its charge with a 10% application fee.

### Phase 5 — Camp portal
- Onboarding checklist, Stripe Connect onboarding, programs/sessions (bulk create, copy season), pricing/discounts, questions/waivers, registrations, camper detail with audit log, rosters & exports, check-in tablet view, waitlist auto-offer, refunds/transfers, messaging, dashboard & reports, staff invites.

### Phase 6 — Admin console
- Pipeline, vetting checklist, publishing, commissions, question library, metrics, impersonation, moderation, statements.

### Phase 7 — Hardening & launch prep
- Security review (Section 10), rate limiting on auth and forms, error monitoring (Sentry), analytics (Plausible or PostHog, no ad trackers), backups confirmed, privacy policy & terms placeholder pages (flagged for lawyer review), cookie notice, 404/500 pages, email deliverability (SPF/DKIM), Playwright end-to-end tests for the main family and camp flows, deploy to Vercel with production Supabase.

---

## 10. Security & child-data requirements (non-negotiable)

- Children's health, medical, and contact data are the most sensitive data on the site. Treat them that way:
  - Separate `child_health` table, encrypted at rest (pgsodium / Supabase Vault) and stricter RLS.
  - Camps see a child's data only after a confirmed or waitlisted registration with them, and lose access 12 months after the session ends (configurable).
  - Every view or export of camper data written to `audit_log`.
  - Documents in a **private** Supabase Storage bucket, served only via short-lived signed URLs.
- Accounts are created by parents/guardians (adults). Children never get accounts and nothing on the site is directed at children.
- Store no card data — Stripe handles all payment info.
- Families can download all their data and delete their account (with a clear explanation of what camps keep for their records).
- Enforce MFA option for camp owners and required MFA for admins.
- Add a `SECURITY.md` and `PRIVACY_NOTES.md` listing what data is collected, why, who can see it, and retention — so a lawyer can review before launch. Flag (don't decide) any legal question, e.g. COPPA, Colorado Privacy Act, and childcare licensing rules.

---

## 11. Quality bar

- Every page responsive (375px, 768px, 1280px) and keyboard-navigable.
- Loading, empty, and error states on every list and form.
- Plain, warm language — parents are busy. Buttons say what they do ("Add Ava to cart"), not "Submit."
- Unit tests for pricing, discounts, commission math, conflict detection, and filters. Playwright tests for: family search → cart → checkout; camp creates program → family registers → camp sees camper on roster.
- No paid API calls in tests; mock Stripe, Mapbox, and Resend.

---

## 12. Environment variables (`.env.example`)

```
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_CONNECT_CLIENT_ID=
NEXT_PUBLIC_MAPBOX_TOKEN=
RESEND_API_KEY=
EMAIL_FROM="PioCamp <hello@piocamp.com>"
DEFAULT_COMMISSION_PCT=10
NEXT_PUBLIC_SHOW_DEMO=true   # false in production
```

---

## 13. Accounts I (Tim) need to create

Claude Code: when a phase needs one of these, tell me exactly what to sign up for and which key to paste where.

- Supabase (free tier to start)
- Vercel (free tier to start)
- Stripe (platform account, Connect enabled, test mode)
- Mapbox (free tier)
- Resend (free tier) + a domain for email
- GitHub repo for the code

---

## 14. Build Log (Claude Code keeps this updated)

### Decisions
- 2026-12-03: Ignore branch `claude/peaceful-thompson-yca44a` (earlier Prisma-based build). Start fresh on `claude/awesome-pascal-gkys66` with the Supabase stack in this spec. Nothing merged or copied from it. (Tim)
- 2026-12-03 (Phase 0): **Teal text color is `#0A7A8C`, not `#0E8FA3`.** The spec's `#0E8FA3` measures 3.83:1 on white and 3.57:1 on cream, below the 4.5:1 AA minimum. `#0A7A8C` gives 5.03:1 / 4.68:1. Spec teal `#1BBCD4` is still used for accents and for links on navy (6.15:1).
- 2026-12-03 (Phase 0): Status colors as text/badges use darker variants: danger `#B83232` (spec `#D64545` is 4.38:1) and success `#237A53` (spec `#2E9E6B` is 3.38:1). Spec values are kept as tokens for non-text uses.
- 2026-12-03 (Phase 0): 8-color accent palette (camp types + one per child on the calendar): navy, teal `#0A7A8C`, amber, plum `#7A3E8E`, coral `#B8452A`, forest `#2D6A3E`, sky `#2F64A8`, rose `#A8336A`. Each has a text color that passes 4.5:1 (tested in `src/lib/theme.test.ts`). Color is never the only signal; labels always accompany it.
- 2026-12-03 (Phase 0): **Tailwind v4** (current default with Next 15). v4 reads tokens from `@theme` in `globals.css`, so there is no `tailwind.config.ts`; tokens live in `globals.css` (CSS) and `src/lib/theme.ts` (TS).
- 2026-12-03 (Phase 0): shadcn/ui CLI can't reach `ui.shadcn.com` from this build environment. Components are written by hand in shadcn's structure (`components.json`, `src/components/ui/*`, Radix + cva + tailwind-merge), so the CLI can add more later from a normal machine.
- 2026-12-03 (Phase 0): Local Supabase images are pulled from Docker Hub (`SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io`) because GitHub's container registry is blocked here. No effect on hosted Supabase.
- 2026-12-03 (Phase 0): **Admin sign-up requires an allowlisted email** (`admin_allowlist` table, service-role only; `npm run admin:allow -- email`). The DB trigger refuses admin sign-ups otherwise, so nobody can make themselves an admin. Local seed pre-approves `admin@piocamp.test`.
- 2026-12-03 (Phase 0): Roles: self sign-up can only create `family_owner` (via `/signup`) or `camp_owner` (via `/camps/signup`). `family_member`, `camp_manager` and `camp_staff` will be assigned by invite flows (Phases 3 and 5). Users can't change their own role (column-level grants; verified).
- 2026-12-03 (Phase 0): Admins can open all three portals (needed for support). Families and camp users are redirected to their own portal. Enforced in middleware and again in each portal layout.
- 2026-12-03 (Phase 0): Magic link only signs in existing accounts (`shouldCreateUser: false`), so every account goes through a sign-up page that assigns its role. The response is the same whether or not the email exists.
- 2026-12-03 (Phase 0): Portal URLs: Family dashboard `/family`, Camp Portal `/camp`, Admin `/admin` (sign-in at `/admin/login`). The public directory is `/camps`; `login` and `signup` are reserved and can't be camp slugs.
- 2026-12-03 (Phase 0): Auth forms use server actions + Zod (shared schemas in `src/lib/auth/schemas.ts`) and work without JavaScript. React Hook Form comes in with the bigger forms (Phase 3 onboarding).
- 2026-12-03 (Phase 0): Google sign-in (optional in spec) is not built yet. MFA for admins/camp owners is deferred to Phase 7 hardening.
- 2026-12-03 (Phase 1): **Child health encryption uses pgcrypto + Supabase Vault**, not pgsodium (Supabase has deprecated pgsodium). The whole health record is one encrypted JSON blob in `child_health.data_encrypted`; the key is a random secret in Vault. Apps can't touch the table: they call `get_child_health()` / `upsert_child_health()`, which apply the same access rules as `children` and write an `audit_log` row whenever a camp or admin reads a record. Allowed fields are the spec's list (validated in the function).
- 2026-12-03 (Phase 1): Camp billing data (`legal_name`, `ein`, `commission_pct`, `stripe_account_id`) moved from `camp_orgs` to a separate `camp_org_private` table that only the camp's **owner** and admins can read. `camp_orgs` is publicly readable for live camps, and Postgres can't hide columns per user, so splitting the table is the safe way to keep EIN/commission private.
- 2026-12-03 (Phase 1): Status-like columns use `text` + `check` constraints instead of Postgres enums, so new values don't need enum migrations.
- 2026-12-03 (Phase 1): Admin-only fields on `camp_orgs` (status, listing status, demo/featured flags, slug, claim and verification fields) and on `camp_org_private` (commission, Stripe account) are guarded by triggers. Camp owners/managers can edit the rest of their profile.
- 2026-12-03 (Phase 1): Orders and registrations can't be written from the browser at all; checkout (Phase 4) creates them server-side. Camp staff may only update check-in/check-out dates on registrations.
- 2026-12-03 (Phase 1): Camp access to a child = a `confirmed` or `waitlisted` registration at a session that ended no more than `platform_settings.camp_child_access_months` (default 12) ago. Covers the child, their documents, and their household's guardians, emergency contacts and pickups. Siblings who aren't registered stay hidden.
- 2026-12-03 (Phase 1): Added columns the import needs: `camp_orgs.is_demo`, `operator_type`, `scholarships_note`, `has_scholarships` (renamed to `financial_aid_note` / `has_financial_aid`, see below), `is_featured`; `locations.city`, `area`, `location_precision`; `programs.ages_display`, `schedule_notes`, `sports`, `program_kind`, `transportation`, `licensed_childcare`. Also `platform_settings` (default/nonprofit commission, access window).
- 2026-12-03 (Phase 1): **CSV import rules.** Camp name is split on " – ": left = camp (slug = upsert key), right = program. Ages: age ranges → `min_age/max_age`; grade ranges → `min_grade/max_grade` (Pre-K = −1, K = 0); "5+" → min age only; unclear text → null, with the original kept in `ages_display`. Re-running never overwrites a camp that has been claimed or is a partner. Programs removed from the CSV are not deleted.
- 2026-12-03 (Phase 1): **Accessibility features come only from `accessibility_inclusion_notes`, and only from explicit wording** (e.g. "wheelchair", "ASL", "nut-free"). Notes describing a program *for* kids with disabilities, or "adaptive/inclusive", map to `inclusion_program` (8 camps; confirmed by Tim 2026-12-03). "All ability levels welcome… per the ADA" maps to nothing. The CSV's "Inclusion / Adaptive" camp type is not used as a feature or a type.
- 2026-12-03 (Phase 1): Camp types map onto the spec 6.2 list (STEM/Science/Coding → STEM/Coding, Animals → Outdoor & Nature, Performing Arts → Theater & Dance, Adventure → Specialty/Adventure, General Day Camp → Day camp general). Sub-sports kept in `programs.sports` (`soccer`, `sailing`). Overnight camps also get the Overnight type. "Life Skills" has no match and is dropped (warning printed).
- 2026-12-03 (Phase 1): **Map locations.** A single street address or named place is geocoded; lists of sites, admin offices and rows without an address use the city center and are marked `approximate` (named "Multiple / approximate location" for multi-site camps). Children's Hospital CamPossible has no city, so it has no map pin (`unknown`).
- 2026-12-03 (Phase 1, revised per Tim): **Geocoding uses free public geocoders, no Mapbox token needed.** Chain: US Census geocoder (street addresses) → OpenStreetMap Nominatim (named places like "Denver Zoo, City Park"; 1 request/second, retries as "place, city"). A match counts as exact only at house/building/named-place level and inside Colorado; a street-only match (no house number found) stays approximate. If `NEXT_PUBLIC_MAPBOX_TOKEN` is set, Mapbox is used instead. Results are cached in `seed/geocode-cache.json` (committed), so re-runs and `npm run seed:camps -- --offline` make no network calls. Result: 16 exact, 21 approximate, 1 unknown. Mapbox is still needed for map *tiles* in Phase 2.
- 2026-12-03 (Phase 1, per Tim): **CCAP is financial aid, not accessibility.** `has_scholarships`/`scholarships_note` renamed to `has_financial_aid`/`financial_aid_note` (migration 000009; feeds the Phase 2 "Financial aid available" filter). Aid = scholarships column starts with "yes" or mentions CCAP, or the accessibility notes mention CCAP. CCAP parts are moved out of the inclusion notes into the aid note; the CSV itself is unchanged. 7 real camps have aid.
- 2026-12-03 (Phase 1): Demo data: 8 "DEMO –" camps (78 sessions, June 7–Aug 13 2027; July 5 week runs Tue–Fri at 80% price), 5 fictional families with 9 kids, 11 registrations (incl. one waitlisted and one cancelled), all accounts `@demo.piocamp.test`. Demo registration window opens Nov 1 2026 so checkout can be tested now. The demo seed refuses to run against a non-local database unless `SEED_DEMO_PASSWORD` is set. Bright Futures (nonprofit) uses a 7.5% commission to exercise per-camp rates.
- 2026-12-03 (Phase 1): Commission is computed on what the family pays for each registration (after discounts), rounded half-up to the cent (`src/lib/pricing/commission.ts`).
- 2026-12-03 (Phase 1): Demo camps are hidden via `hideDemoCamps()` (`src/lib/catalog/demo.ts`); every public catalog query in Phase 2 must use it.
- 2026-12-03 (Phase 1): Deferred to the phase that uses them: tables for "notify me when this camp joins", claim requests and "report incorrect info" (Phases 2/6).

### Phase status
- [x] Phase 0 — Foundation (approved 2026-12-03)
- [x] Phase 1 — Data model + seed data (2026-12-03; awaiting Tim's OK)
- [ ] Phase 2 — Family discovery
- [ ] Phase 3 — Family profiles & dashboard
- [ ] Phase 4 — Cart & checkout
- [ ] Phase 5 — Camp portal
- [ ] Phase 6 — Admin console
- [ ] Phase 7 — Hardening & launch prep

### Open questions for Tim
- **Colorado Rapids address**: the CSV says "15099 E Fremont Dr, Aurora, CO 80016", but the US Census geocoder places 15099 E Fremont Dr in Centennial 80112. Which is right? Left approximate until confirmed. (2026-12-03)
- **4 addresses the free geocoders couldn't pin exactly** (shown at city center for now): 1835 Pleasant St, Boulder (Champions; street found, house number not); 31880 Rocky Village Dr, Evergreen (Center for the Arts Evergreen); CSU Spur Campus, Denver; St Vrain Memorial Building, Longmont. Could be fixed with a Mapbox token or by adding coordinates by hand. (2026-12-03)
- Mapbox token needed for the Phase 2 map view (tiles only; geocoding no longer needs it). (2026-12-03)
- ~~Review the 8 "inclusion program" camps~~ — resolved 2026-12-03: Tim approved them for the "Inclusion program" filter.
- ~~CCAP in the accessibility column~~ — resolved 2026-12-03: now "financial aid available" (see Decisions).
- ~~Mapbox token to place camps at real addresses~~ — resolved 2026-12-03: free geocoders used instead (see Decisions).
- ~~`seed/colorado_camps.csv` missing~~ — resolved 2026-12-03: Tim supplied it; saved, verified 38 rows × 15 columns.
- ~~What to do with `claude/peaceful-thompson-yca44a`~~ — resolved 2026-12-03: ignore it (see Decisions).

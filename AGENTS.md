<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:project-info -->

## Project: Talitha Cumi Global Ministries website

- SECURITY: never hardcode credentials, keys, endpoints or integration details in tracked files. Secrets live in `.env.local` (gitignored via `.env*`) or host env vars only. `.env.example` keeps placeholders only. Verify with `git grep` before committing.

- `npm run dev` / `npm run build` / `npx eslint src`
- Site content (contact, socials, ministries, service times, bank details): `src/lib/site.ts`
- Blog posts: Markdown + frontmatter in `content/blog/`; managed via `/admin/posts` or by hand
- Admin: `/admin` dashboard — staff sign in with portal email/username+password (role `editor`/`admin`/`super_admin` on `profiles.role`; username resolves via `profiles.username`) or the master passcode (`ADMIN_PASSCODE` env; dev default `grace2026`, always grants `admin`). Session = signed `gmc_admin` cookie carrying the role (`src/lib/auth.ts`; requires distinct `ADMIN_SECRET` in production). Role ranks in `AdminNav`/`AdminGuard`: `editor` → content (posts, events, programmes, media, sermons, notices), `admin` → everything (members, giving, donations, payments, enquiries, mail, settings), `super_admin` → rank above `admin`; protected seats are possible for more than one person, but a DB trigger (`private.protect_super_admin`, schema v4) blocks deleting/demoting them or granting the role through the application. New seats require deliberate SQL first
- Admin content tables (events/programmes/media/donations/payment_methods/site_settings): `supabase/schema.sql` v2 section; server actions in `src/app/admin/manage-actions.ts` (and `actions.ts`); public reads via `src/lib/content.ts` (anon key, RLS-filtered)
- Schema v3 (`supabase/schema.sql`): `leaders` (About page profiles; fallback = `site.leadership`), `devotions`, `power_hours`, `prayer_points`, `prayer_requests`, and GSOM tables (`school_programmes`/`school_modules`/`school_intakes`/`school_updates`/`school_applications`/`school_students`/`school_materials`/`school_results`/`school_awards`/`school_fees`). Admin actions: `manage-actions.ts` + `src/app/admin/school-actions.ts`
- GSOM (`/school`): public apply (`/school/apply`, anonymous OK), status check (`/school/status` by email + `GSOM-XXXXXX` reference, service-key lookup in `src/app/school/actions.ts`); decisions + enrolment in `/admin/school/*`; enrolled students see profile, notes (`school_materials`), released results, awards and fees at `/portal/school` (tuition checkout reuses `/api/donate/*` with `purpose:"tuition"`; pending fee logged via `logTuitionPayment`)
- `/power-hour` (Mon 8–9pm sessions: poster/audio/video), `/devotions` (daily reading + prayer points), `/healing` (Healing & Deliverance page, prayer points + `/healing/actions.ts` `submitPrayerRequest` → `/admin/healing`)
- Donate page: online checkout (Stripe card; Paynow covers EcoCash/InnBucks/Omari/OneMoney/USSD) + `DirectTransfer` steps panel (defaults in `site.directTransfers`, extend via `payment_methods` rows); PoP destination = `site.proofOfPayment`
- Header has a "Grow" dropdown fed by `site.navGrow` (Power Hour, Daily Devotion, Healing, Portal)
- In-app mail: `/admin/mail` — send via SMTP (`nodemailer`), receive via IMAP (`imapflow` + `mailparser`); helpers in `src/lib/mail.ts`. cPanel mailbox credentials work for both protocols; sent copies are IMAP-appended to a Sent folder (best-effort)
- Contact email: `/api/contact` via `sendMail()` (`src/lib/mail.ts`); submissions are stored in the schema-v6 `enquiries` table when available, with legacy `content/enquiries.jsonl` fallback. Migrate legacy rows with `node scripts/migrate-enquiries.mjs`
- Donations: `/api/donate/stripe` (REST checkout, `STRIPE_SECRET_KEY`), `/api/donate/paynow` (Paynow initiate-transaction + SHA512 hash)
- Member portal: `/portal` (Supabase Auth email+password; guarded via `(authed)` route group + `src/proxy.ts`). Server actions in `src/app/portal/actions.ts`; forced first-login password changes use server-controlled `app_metadata.must_change_password` only. Migrate legacy user-metadata flags with `node scripts/migrate-password-flags.mjs`
- Admin member tools: `/admin/members` (role assignment), `/admin/announcements`, `/admin/sermons`, `/admin/giving` — use `createServiceSupabase()` (service key, server-only)
- Supabase clients: `src/lib/supabase.ts` (server/service) + `src/lib/supabase-browser.ts` (browser). Schema + RLS in `supabase/schema.sql`; schema v6 adds `admin_audit_log`, durable `enquiries`, public service-only rate-limit RPCs, and staff update/delete policies for announcements/sermons
- Departments (head/deputy assignments): `/admin/departments` (super_admin) — JSON in `site_settings` key `departments` via `src/lib/departments.ts`; falls back to `site.departments` until first save. Public pages `/departments`, `/about`, `/healing` read via `getDepartments()`
- Theme tokens (navy/gold/cream) + `.article-body` prose styles in `src/app/globals.css` (custom classes are inside `@layer components`)

<!-- END:project-info -->

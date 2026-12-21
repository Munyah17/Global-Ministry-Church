# Talitha Cumi Global Ministries — Website

Professional church website built with **Next.js, TypeScript & Tailwind CSS**.

## Features

| Feature | Where |
|---|---|
| Home, About, Ministries, News & Events, Contact, Give | `/`, `/about`, `/ministries`, `/news`, `/contact`, `/donate` |
| Blog / News posts | Markdown files in `content/blog/` |
| **Admin portal** (write & edit posts, view enquiries) | `/admin` |
| Contact form → email | `POST /api/contact` (SMTP / Nodemailer) |
| Donations | Stripe Checkout, Paynow, bank transfer (`/donate`) |
| Social links | Facebook, Instagram, X, TikTok, LinkedIn (`src/lib/site.ts`) |
| SEO | Metadata, sitemap, robots, JSON-LD Church schema |

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev                  # http://localhost:3000
```

## Admin portal

- Visit **`/admin`** and sign in with your passcode.
- Local dev default passcode: **`grace2026`** — set `ADMIN_PASSCODE` + `ADMIN_SECRET` in `.env.local` for production.
- From the dashboard you can **create, edit, publish/unpublish and delete** posts, and view contact-form **enquiries**.
- Posts are stored as Markdown in `content/blog/` — editable either in the admin portal or directly in the repo.

> Note: on read-only hosts (e.g. some serverless filesystems) saving is disabled and the dashboard will say so. Deploy on a Node host or add a database later if needed.

## Configuration

All site content (contact details, service times, social links, ministries, bank details) lives in **`src/lib/site.ts`**.

Environment variables (see `.env.example`):

- **Email (urgent):** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `CONTACT_EMAIL`
- **Stripe:** `STRIPE_SECRET_KEY`, `DONATE_CURRENCY`
- **Paynow:** `PAYNOW_INTEGRATION_ID`, `PAYNOW_INTEGRATION_KEY`
- **Site:** `NEXT_PUBLIC_SITE_URL`, `CONTACT_EMAIL`

Payment providers fail gracefully — if credentials aren't set, the donate page still works and the form explains the method isn't configured yet.

## Deploy

Deploy to Vercel (or any Node host). Set the env vars above in the project settings. SSL is automatic on Vercel.

## Member portal (`/portal`)

Supabase-backed member area:

- **Members** register/sign in at `/portal` (email + password, Supabase Auth) → dashboard with announcements, sermons, giving history, pledges, profile & ministry sign-ups.
- **Admin** (passcode `/admin`) manages members, announcements, sermons and records giving — uses `SUPABASE_SERVICE_ROLE_KEY` server-side only.

### Setup

1. Create a free project at supabase.com.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`.
3. Run `supabase/schema.sql` in the SQL editor (tables + RLS + auto-profile trigger).
4. To make someone a portal admin, tick "Make admin" in `/admin/members`.

Until configured, `/portal` and the admin member pages show a friendly setup notice.

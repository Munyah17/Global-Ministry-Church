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

## Project: Global Ministry Church website

- `npm run dev` / `npm run build` / `npx eslint src`
- Site content (contact, socials, ministries, service times, bank details): `src/lib/site.ts`
- Blog posts: Markdown + frontmatter in `content/blog/`; managed via `/admin` or by hand
- Admin: `/admin`, passcode auth (`ADMIN_PASSCODE` env; dev default `grace2026`)
- Contact email: `/api/contact` via Nodemailer SMTP (env in `.env.example`); submissions also saved to `content/enquiries.jsonl` (gitignored)
- Donations: `/api/donate/stripe` (REST checkout, `STRIPE_SECRET_KEY`), `/api/donate/paynow` (Paynow initiate-transaction + SHA512 hash)
- Member portal: `/portal` (Supabase Auth email+password; guarded via `(authed)` route group + `src/middleware.ts`). Server actions in `src/app/portal/actions.ts`
- Admin member tools: `/admin/members`, `/admin/announcements`, `/admin/sermons`, `/admin/giving` — use `createServiceSupabase()` (service key, server-only) via `src/app/admin/actions.ts`
- Supabase clients: `src/lib/supabase.ts` (server/service) + `src/lib/supabase-browser.ts` (browser). Schema + RLS in `supabase/schema.sql`
- Theme tokens (navy/gold/cream) + `.article-body` prose styles in `src/app/globals.css` (custom classes are inside `@layer components`)

<!-- END:project-info -->

# TEWC Insights

Delivery checklist: [docs/CHECKLIST.md](docs/CHECKLIST.md)

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` (default targets embedded Postgres on port 5433).
3. **`npm run dev:local`** — DB + migrate + seed + dev server (no Docker).
4. Open **`http://localhost:3000`** (or the port shown in the terminal) — `/insights` and `/permission/login` (`admin@tewc.local` / `changeme`).

**Change CMS admin password via `.env`:** set `ADMIN_LOGIN_EMAIL` and `ADMIN_LOGIN_PASSWORD`, then restart the app (or run `npm run sync:admin`). Password is written to the database and existing sessions for that user are revoked.

If the UI looks unstyled (black background, blue links) or layout breaks, run **`npm run dev:reset`** (clears `.next` and restarts). Then run **`npm run check:dev-css`** to confirm CSS chunks load. Do not run `next build` while `next dev` is active.

**Postgres `too many clients already`:** stop every `next dev` / `dev:local` window, wait a few seconds, then start **only one** `npm run dev:local`. Avoid running `npm run dev` alongside `dev:local`. Optional: set `PG_POOL_MAX=2` in `.env` (the app defaults to a small dev pool).

**Manual DB** (hosted or local Postgres on 5432): set `DATABASE_URL`, then `npm run db:migrate`, `npm run db:seed`, `npm run dev`.

## After local dev

1. Edit copy under **Permission → Site**; publish posts in **Permission → Posts**.
2. **Production:** [docs/PRODUCTION.md](docs/PRODUCTION.md) — managed Postgres, `npm run check:env -- --production`, `build`/`start`, cron + health.
3. Do **not** use `embedded-postgres` in production.

## Migrations

Run after pull: `npm run db:migrate` (includes `0000`–`0016`).

### PWA & push (optional)

1. `npx tsx scripts/generate-vapid-keys.ts` → set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` in `.env`.
2. Permission → **PWA & push**: enable PWA and push opt-in, then use **Send push notification** for campaigns.
3. Production must be served over **HTTPS** (`SITE_URL=https://…`) for install + push to work in browsers.

**Plug & Play** episodes are managed at **Permission → Plug & Play** (`plug_play_items`); the `/insights` carousel reads published items. `npm run db:seed` inserts eight SoundHelix MP3 samples for local testing. Drag rows in **Posts** or **Plug & Play** to set display order on `/insights`.

**Reorder API:** `POST /api/permission/posts/reorder` and `POST /api/permission/plug-and-play/reorder` with JSON `{ "orderedIds": ["uuid", ...] }` (session auth).

**Comment notifications:** guests can opt in to email when a comment is approved (requires email). Set `RESEND_API_KEY` and `EMAIL_FROM` in production; optional `MODERATOR_EMAIL` for new pending-comment alerts. Without Resend, dev logs the message to the console.

**Rate limits:** guest comment submissions are limited to **8 per hour per IP** (staff sessions are exempt).

## Local database (no Docker)

Uses [embedded-postgres](https://www.npmjs.com/package/embedded-postgres) on port **5433** (avoids conflict with a system Postgres on 5432):

```powershell
npm run dev:local
```

This starts embedded Postgres, runs migrations + seed, then `next dev`. Login: `admin@tewc.local` / `changeme`.

If install scripts were blocked, run: `npm rebuild @embedded-postgres/windows-x64`

## Docker (optional)

1. `docker compose up -d db`
2. Set `DATABASE_URL=postgresql://tewc:tewc@localhost:5432/tewc`
3. `npm run db:migrate` and `npm run db:seed`
4. `docker compose up --build app` (optional full stack)

## Scripts

- `npm run test` — Vitest smoke tests for API route handlers (DB optional; see [docs/PRODUCTION.md](docs/PRODUCTION.md))
- `npm run test:cms` — CMS menu page loads (needs `npm run dev:local` running) plus CRUD via server actions (needs Postgres). Set `TEST_BASE_URL` if dev is not on port 3000 (e.g. `http://127.0.0.1:3002`).
- `npm run db:generate` — new Drizzle migrations after schema changes
- `POST /api/revalidate` with `Authorization: Bearer $REVALIDATE_SECRET` and JSON `{ "tags": ["posts"], "paths": ["/insights"] }`
- `POST /api/cron/publish-scheduled` with `Authorization: Bearer $CRON_SECRET` to publish due scheduled posts

## Production

Set strong `SESSION_SECRET`, `REVALIDATE_SECRET`, and `CRON_SECRET`; change seed passwords; set `SITE_URL`; run migrations; point Postgres and persist `public/uploads` (or move to object storage later).
# Production deployment (TEWC Insights)

Use **managed Postgres** (Neon, Supabase, RDS, etc.). Do **not** run `embedded-postgres` in production.

## 1. Environment variables

| Variable | Required | Notes |
|----------|----------|--------|
| `DATABASE_URL` | Yes | Postgres connection string with TLS (`?sslmode=require` where applicable) |
| `SESSION_SECRET` | Yes | ≥ 32 random bytes; used as session pepper |
| `SITE_URL` | Yes | Public origin, e.g. `https://insights.example.com` |
| `REVALIDATE_SECRET` | Yes | Bearer token for `POST /api/revalidate` |
| `CRON_SECRET` | Yes | Bearer token for `POST /api/cron/publish-scheduled` |
| `NODE_ENV` | Yes | `production` |

Validate before go-live:

```powershell
npm run check:env -- --production
```

With a real HTTPS `SITE_URL` in `.env`, the server also rejects weak secrets at startup (`instrumentation.ts`).

## 2. Database

```powershell
npm run db:migrate
```

Run migrations from CI or a one-off job before starting a new app revision. Take a backup first.

**Seed:** run `npm run db:seed` only on empty databases, then **change** default passwords and remove demo content if unwanted.

## 3. Build and run

```powershell
npm install
npm run build
npm run start
```

The app uses Next.js **standalone** output (`output: "standalone"`). Persist `public/uploads` on disk or plan object storage later.

**VPS (aaPanel):** run `bash scripts/deploy-vps.sh` and point nginx `proxy_pass` at your `PORT` (see [VPS-NGINX.md](./VPS-NGINX.md)). Public pages are **dynamic**; if HTTPS shows `x-nextjs-prerender: 1` while `curl http://127.0.0.1:$PORT/insights` does not, nginx is on the wrong backend.

## 4. Scheduled publishing

Hit the cron route on an interval (every 5–15 minutes):

```http
POST /api/cron/publish-scheduled
Authorization: Bearer <CRON_SECRET>
```

Scheduled posts also promote when `/insights` is loaded, but cron is required for quiet sites.

## 5. Cache revalidation (optional hook)

After external deploys or manual DB fixes:

```http
POST /api/revalidate
Authorization: Bearer <REVALIDATE_SECRET>
Content-Type: application/json

{ "tags": ["posts"], "paths": ["/insights"] }
```

Publish/unpublish from Permission already revalidates tags and paths.

## 6. Health check

```http
GET /api/health
```

Returns `200` with `{ ok: true, db: true }` when Postgres is reachable. Use for load balancers.

## 7. Public read API

| Route | Purpose |
|-------|---------|
| `GET /api/public/posts` | Paginated list; `?category=`, `?q=` search, `?page=`, `?limit=` |
| `GET /api/public/posts/featured` | Featured published post (D4) |
| `GET /api/public/posts/[slug]` | Single published post |
| `GET /api/public/categories` | Categories |

Responses include `Cache-Control: private, no-cache, must-revalidate` so JSON matches CMS changes immediately.

## 8. API smoke tests

With Postgres reachable (`DATABASE_URL` in `.env`, migrations applied):

```powershell
npm run test
```

Auth-only cases always run; DB-backed cases skip automatically if health returns 503.

## 9. Security checklist

- [ ] Strong secrets (not `change-me`); `npm run check:env -- --production`
- [ ] HTTPS only; `SITE_URL` matches live host
- [ ] Postgres not exposed to the public internet without firewall rules
- [ ] Cron and revalidate routes not callable without Bearer secrets
- [ ] Change seed admin password; limit admin accounts
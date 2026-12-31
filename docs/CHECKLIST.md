# TEWC Insights — delivery checklist

- [x] Public `/insights` hub (featured, grid, client filter)
- [x] Post pages + SEO (canonical, Open Graph, JSON-LD)
- [x] `/permission` CMS (no `/admin`)
- [x] Drizzle + Postgres, migrations `0000`–`0004`
- [x] Lexical editor (preview A + full layout C)
- [x] Server Actions writes; public read APIs + featured endpoint
- [x] Roles: admin / editor
- [x] Media upload, revisions, redirects, scheduled publish
- [x] Import posts from PDF / Word (.docx) as drafts (Permission → Posts)
- [x] Site settings, Docker compose, health + cron routes

**Local (no Docker):** `npm run dev:local` → http://localhost:3000/insights

**Before production:** see [docs/PRODUCTION.md](PRODUCTION.md) — hosted Postgres, `npm run check:env -- --production`, health check, cron.
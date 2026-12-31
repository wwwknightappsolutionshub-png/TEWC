# Security audit summary (TEWC)

## Findings addressed in this pass

| Risk | Severity | Fix |
|------|----------|-----|
| Login lockout only in memory (15 min / 5 tries) | High | Postgres-backed lock: **3** failed logins per email → **12h** suspend; IP login flood limit |
| Sessions **14 days** | Medium | Default **24h** (`SESSION_MAX_HOURS`) |
| Password change left old sessions valid | High | `revokeAllSessionsForUser` on password update |
| Logout | OK | Server session row deleted (unchanged) |
| Middleware trusted cookie presence only for `/api/permission` | Medium | Routes still validate via `getSessionUser()`; unknown paths probed |
| No audit trail / owner alerts | High | `security_audit_log` + email via `SECURITY_ALERT_EMAIL` / `MODERATOR_EMAIL` |
| Uploads trusted client `Content-Type` + original filename | High | Magic-byte sniff + random storage names |
| Document import trusted extension fallback | Medium | Sniff-only for PDF/DOCX |
| `X-Powered-By` leaked stack | Low | `poweredByHeader: false` |
| Dotfile / scanner paths | Medium | Block `/.env`, `..`; **5** unknown routes per IP → **12h** block (edge memory) |
| Debug artifacts in prod | Low | `productionBrowserSourceMaps: false` |

## Remaining operator responsibilities

- Set **`RESEND_API_KEY`**, **`SECURITY_ALERT_EMAIL`**, strong secrets; run `npm run check:env -- --production`.
- **aaPanel/Nginx**: hide `Server` version (`server_tokens off;`), TLS only, do not serve `.env` or project root.
- Rotate **`SESSION_SECRET`** / DB password if ever exposed in chat or logs.
- Route-probe blocks are **per process** (PM2); use one app instance or add Redis for shared blocks.

## APIs reviewed

- `/api/permission/*` — session required in handlers (not only middleware).
- `/api/public/*` — read-only + comment rate limits.
- `/api/revalidate`, `/api/cron/*` — Bearer secrets (keep long random values).
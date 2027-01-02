# Security audit summary (TEWC)

## Findings addressed in this pass

| Risk | Severity | Fix |
|------|----------|-----|
| Login lockout only in memory (15 min / 5 tries) | High | Postgres-backed lock: **3** failed logins per email → **12h** suspend; IP login flood limit |
| Sessions **14 days** | Medium | Default **8h** (`SESSION_MAX_HOURS`, max 12h) |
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

## Pen-test pass (2026-01-01) — fixed in code

| Risk | Severity | Fix |
|------|----------|-----|
| Mailing list list bombing | Medium | Rate limits, honeypot, timing, `Sec-Fetch-Site`; single opt-in by product choice |
| Republish spamming entire list | Medium | Notify only on first publish |
| Spoofed `X-Forwarded-For` bypassing rate limits | Medium | `BEHIND_REVERSE_PROXY` + `X-Real-IP` (see `docs/VPS-NGINX.md`) |
| Comments API on **draft** slugs | Medium | `GET …/comments` requires `status = published` |
| Push notification **open redirect** (any https URL) | Medium | `normalizePushDeepLink` — same-site paths only |
| `POST /api/revalidate` arbitrary path/tag purge if secret leaks | Medium | Allowlisted paths/tags + safe JSON parse |
| Cron/revalidate Bearer compare not constant-time | Low | `bearerTokenMatches` |
| Weak HMAC/session pepper (`SESSION_SECRET ?? ""`) | Medium | `getSigningPepper()` (fails in prod if weak) |
| Stored XSS via `javascript:` links in post HTML | Medium | `sanitizePostHtml` schemes + anchor transform |
| Invalid CMS session cookie reaching shell | Medium | CMS layout redirect; API session probe in middleware |
| Sharp decompress DoS on featured crop | Low | `limitInputPixels` on crop pipeline |

## Pass (2026-01-02) — MFA & hardening

| Item | Fix |
|------|-----|
| Permission login without second factor | **Email MFA**: 6-digit code, **5 min** TTL, **hashed** in `auth_mfa_challenges`, **one-time use** (`used_at`) |
| Short-lived sessions | Default **8h** server session (cookie matches DB `expires_at`) |
| Password change / logout | Password update **revokes all sessions**; logout **deletes** session row (unchanged, verified) |
| Debug in production | `assertNoDebugMode()` on boot (`DEBUG` / `NODE_DEBUG` forbidden) |
| Upload abuse | **120/hour/IP** on permission image + audio upload routes; content sniff + rotated names (existing) |
| Server fingerprint | `poweredByHeader: false` + `docs/VPS-NGINX.md` (`server_tokens off`) |
| MFA / login brute force | IP + email lockouts on login; burst + failure lock on MFA verify |

**Local dev:** set `MFA_EMAIL_ENABLED=false` to skip email MFA when SMTP is not configured (production requires SMTP for codes).

## Pen-test pass (2026-01-01, #2) — fixed in code

| Risk | Severity | Fix |
|------|----------|-----|
| Cross-site POST spam (mailing / PWA) | Medium | Reject `Sec-Fetch-Site: cross-site` on public POST APIs |
| Plug & Play `javascript:` / `data:` / credentialed URLs | Medium | `parseSafeMediaUrl` + YouTube host allowlist on CMS API/actions |
| Mailing signup moderator email header smuggling | Low | Strip `\r\n` from names/emails in notifier |
| Single opt-in list + MODERATOR notify load | Medium | Rate limits (burst + hourly) + honeypot + timing (see mailing validation) |

## Residual / accepted risks

| Risk | Severity | Notes |
|------|----------|--------|
| GET one-click mailing **unsubscribe** | Low | Email UX; optional confirm POST later |
| Idle timeout | Low | **10 min** idle calls `logoutAction` (server session deleted) |
| Route-probe blocks **per PM2 worker** | Low | Single instance or Redis later |
| Compromised **editor** can publish + email confirmed list | Medium | Strong passwords, audit review; editors cannot push/settings/users |
| `/api/health` exposes DB reachability | Low | No secrets; monitor externally if desired |

## APIs reviewed

- `/api/permission/*` — session validated in middleware (API) + `getSessionUser()` in handlers.
- `/api/public/*` — published content only where applicable; comment + mailing rate limits.
- `/api/revalidate`, `/api/cron/*` — Bearer secrets (≥32 chars in prod); allowlisted revalidation.
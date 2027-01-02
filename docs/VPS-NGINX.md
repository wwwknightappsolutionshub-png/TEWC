# VPS nginx (aaPanel) — live CMS updates

If the admin CMS shows empty/deleted content but **https://your-domain/insights** still lists old posts, nginx is usually **not** proxying to the same Node process you tested on localhost.

## Symptom

```bash
# Good — PM2 / standalone on PORT (e.g. 3010)
curl -sI http://127.0.0.1:3010/insights | grep -i cache-control
# Cache-Control: private, no-cache, must-revalidate

# Bad — public site hits a stale static build or wrong port
curl -sI https://moneywisdomjournal.com/insights | grep -i x-nextjs
# x-nextjs-prerender: 1
```

## Fix reverse proxy

1. aaPanel → **Website** → your domain → **Reverse proxy** (or **Config**).
2. Ensure `proxy_pass` targets **`http://127.0.0.1:3010`** (match `PORT` in `.env`).

Included file (typical path):

`/www/server/panel/vhost/nginx/proxy/<domain>/*.conf`

```nginx
location / {
    proxy_pass http://127.0.0.1:3010;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";

    # aaPanel may enable proxy_cache globally (cache_one) — disable for HTML/API
    proxy_cache off;
    proxy_no_cache 1;
    proxy_cache_bypass 1;
}
```

If HTTPS still shows `x-nextjs-prerender: 1` while direct Node does not, check `X-Cache` on the response (`HIT` = nginx served a cached upstream body).

3. Reload:

```bash
nginx -t && nginx -s reload
```

4. Confirm HTTPS matches localhost:

```bash
curl -sI https://moneywisdomjournal.com/insights | grep -iE 'cache-control|x-nextjs'
```

## PM2 must use standalone

```bash
pm2 start server.js --name tewc --cwd /www/wwwroot/TEWC/.next/standalone --update-env
```

Or run `bash scripts/deploy-vps.sh` from the repo root after `chmod +x`.

**PM2 / PORT:** The process runs with `--cwd .next/standalone`. Copy or symlink `.env` there (the deploy script does this) and ensure `PORT=3010` matches nginx `proxy_pass`. If the app binds to **3000** instead, PM2 did not see `PORT` — run `set -a && source .env && set +a` before `pm2 start`, or `cp .env .next/standalone/.env` then `pm2 restart tewc --update-env`.

## Document root

aaPanel may set `root /www/wwwroot/<domain>;`. Do **not** serve an old static export from that folder for `/` when the app is Node-only—traffic should go through `proxy_pass` above.

## PHP include breaks live CMS (common)

If `curl http://127.0.0.1:3010/insights` is fresh but `curl https://your-domain/insights` shows `x-nextjs-prerender: 1`, comment out PHP on the Node-only vhost:

In `/www/server/panel/vhost/nginx/<domain>.conf`:

```nginx
# include enable-php-00.conf;  # Node-only — do not use PHP/static location /
```

Then `nginx -t && nginx -s reload`. aaPanel may re-add this line if you save the site in the UI—disable PHP for the site or re-comment after panel edits.

## Client IP for rate limits (subscribe, login)

The app rate-limits by client IP. In production you must **not** trust a client-supplied `X-Forwarded-For` unless nginx overwrites it.

1. In the reverse-proxy block, keep:

   ```nginx
   proxy_set_header X-Real-IP $remote_addr;
   proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
   ```

   `$remote_addr` is the connecting IP nginx sees; it must not be copied from an untrusted incoming header on the public listener.

2. In `.env` on the VPS, set:

   ```bash
   BEHIND_REVERSE_PROXY=true
   ```

   With this flag, TEWC uses **`X-Real-IP` only** for rate limiting (not the first `X-Forwarded-For` hop).

3. After deploy, from an external IP, trigger a subscribe rate limit or check audit logs; the masked IP should match your real client, not `127.0.0.1` unless you tested from localhost through the proxy.

## Hide server version and `X-Powered-By`

- **Next.js:** `poweredByHeader: false` is set in `next.config.ts` (no `X-Powered-By` from Node).
- **nginx (recommended):** in the `http` block or your site config:

```nginx
server_tokens off;
proxy_hide_header X-Powered-By;
```

Reload nginx after changes. aaPanel may expose version in its default pages—use the Node reverse proxy for the app host as above.
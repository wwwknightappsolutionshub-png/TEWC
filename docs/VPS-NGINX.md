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
}
```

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

## Document root

aaPanel may set `root /www/wwwroot/<domain>;`. Do **not** serve an old static export from that folder for `/` when the app is Node-only—traffic should go through `proxy_pass` above.
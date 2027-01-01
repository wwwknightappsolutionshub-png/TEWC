#!/usr/bin/env bash
# Run on the VPS from the repo root (e.g. /www/wwwroot/TEWC).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

set -a
# shellcheck disable=SC1091
source .env
set +a
export PORT="${PORT:-3010}"

echo "==> Install / migrate"
npm run db:migrate

echo "==> Build"
npm run build

echo "==> Standalone assets"
cp -r public .next/standalone/
cp -r .next/static .next/standalone/.next/
# Next standalone cwd has no repo .env; copy so PORT and secrets load.
cp -f .env .next/standalone/.env

echo "==> PM2 (standalone cwd)"
pm2 delete tewc 2>/dev/null || true
pm2 start server.js \
  --name tewc \
  --cwd "$ROOT/.next/standalone" \
  --update-env
pm2 save

echo "==> Verify local app (must show private, no-cache — NOT x-nextjs-prerender)"
curl -sI "http://127.0.0.1:${PORT}/insights" | grep -iE 'cache-control|x-nextjs' || true

echo "==> If HTTPS still shows x-nextjs-prerender:1, fix nginx proxy_pass to 127.0.0.1:${PORT}"
echo "    See docs/VPS-NGINX.md"
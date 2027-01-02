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

if [[ ! -f .next/standalone/server.js ]]; then
  echo "Build did not produce .next/standalone/server.js" >&2
  exit 1
fi

echo "==> Standalone assets"
cp -r public .next/standalone/
cp -r .next/static .next/standalone/.next/
mkdir -p "$ROOT/public/uploads"
if [ -d "$ROOT/.next/standalone/public/uploads" ] && [ ! -L "$ROOT/.next/standalone/public/uploads" ]; then
  cp -an "$ROOT/.next/standalone/public/uploads/." "$ROOT/public/uploads/" 2>/dev/null || true
fi
rm -rf "$ROOT/.next/standalone/public/uploads"
ln -sf "$ROOT/public/uploads" "$ROOT/.next/standalone/public/uploads"
# Symlink so PM2 cwd always sees PORT, secrets, and SMTP without stale copies.
ln -sf "$ROOT/.env" "$ROOT/.next/standalone/.env"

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
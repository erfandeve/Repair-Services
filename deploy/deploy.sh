#!/usr/bin/env bash
# ───────────────────────────────────────────────────────────────────────────
#  اوستاپ — استقرار از روی مک به سرور.
#  این اسکریپت را *خودت* اجرا می‌کنی (با کلید SSH خودت).
#
#  بار اول: اول راهنمای DEPLOY.md را انجام بده (نصب سرور)، بعد این را بزن.
#  بارهای بعد: فقط همین کافی است.
#
#  استفاده:
#      SERVER=root@YOUR_SERVER_IP DOMAIN=ostap.ir ./deploy.sh
#      SERVER=... DOMAIN=... ./deploy.sh --frontend-only
# ───────────────────────────────────────────────────────────────────────────
set -euo pipefail

SERVER="${SERVER:?SERVER را بده، مثلاً SERVER=root@YOUR_SERVER_IP}"
DOMAIN="${DOMAIN:?DOMAIN را بده، مثلاً DOMAIN=ostap.ir}"
REMOTE="/var/www/ostap"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

FRONTEND_ONLY=false
[[ "${1:-}" == "--frontend-only" ]] && FRONTEND_ONLY=true

echo "▸ سرور : $SERVER"
echo "▸ دامنه: https://$DOMAIN"
echo

# ── ۱) بیلد فرانت با دامنه‌ی واقعی ───────────────────────────────────────
# SITE_ORIGIN در canonical، sitemap.xml و robots.txt می‌نشیند. اگر اشتباه
# باشد، گوگل آدرس‌های غلط ایندکس می‌کند — پس همین‌جا درست ست می‌شود.
echo "▸ بیلد فرانت‌اند…"
cd "$HERE/frontend"
SITE_ORIGIN="https://$DOMAIN" npm run build

# چک ایمنی: مطمئن شو prerender واقعاً اجرا شده
if [[ ! -f dist/blog/gereftegi-lule/index.html ]]; then
  echo "✗ صفحات prerender ساخته نشده‌اند — استقرار متوقف شد." >&2
  exit 1
fi
grep -q "https://$DOMAIN" dist/sitemap.xml || { echo "✗ دامنه در sitemap اشتباه است." >&2; exit 1; }
echo "  ✓ $(find dist -name index.html | wc -l | tr -d ' ') صفحه‌ی آماده"

# ── ۲) ارسال فرانت ───────────────────────────────────────────────────────
echo "▸ ارسال فرانت‌اند…"
rsync -az --delete dist/ "$SERVER:$REMOTE/frontend/"

if [[ "$FRONTEND_ONLY" == true ]]; then
  echo "✓ فقط فرانت‌اند به‌روز شد."
  exit 0
fi

# ── ۳) ارسال بک‌اند (بدون .env و storage که روی سرور می‌مانند) ───────────
echo "▸ ارسال بک‌اند…"
cd "$HERE/backend"
rsync -az --delete \
  --exclude '.env' \
  --exclude 'vendor/' \
  --exclude 'bootstrap/cache/' \
  --exclude 'storage/app/' \
  --exclude 'storage/logs/' \
  --exclude 'storage/framework/cache/' \
  --exclude 'storage/framework/sessions/' \
  --exclude 'storage/framework/views/' \
  --exclude '.git/' \
  ./ "$SERVER:$REMOTE/backend/"

# ── ۴) کارهای سمت سرور ───────────────────────────────────────────────────
echo "▸ اجرای کارهای سرور…"
ssh "$SERVER" bash -s <<REMOTE_SCRIPT
set -euo pipefail
cd $REMOTE/backend

composer install --no-dev --optimize-autoloader --no-interaction
php artisan migrate --force

# کش‌های پروداکشن (سرعت) — هر بار باید تازه ساخته شوند
php artisan config:cache
php artisan route:cache
php artisan event:cache

chown -R www-data:www-data $REMOTE
find $REMOTE/backend/storage $REMOTE/backend/bootstrap/cache -type d -exec chmod 775 {} +

systemctl restart ostap-api ostap-reverb ostap-queue
systemctl reload nginx
REMOTE_SCRIPT

echo
echo "✓ استقرار تمام شد → https://$DOMAIN"
echo "  بررسی سلامت:"
echo "    curl -I https://$DOMAIN"
echo "    curl -s https://$DOMAIN/robots.txt"
echo "    curl -s https://$DOMAIN/blog/gereftegi-lule | head -5"

#!/usr/bin/env bash
# ───────────────────────────────────────────────────────────────────────────
#  می‌سازد: deploy/.env.production  (آماده‌ی ارسال به سرور)
#
#  کلیدهای VAPID را از .env لوکال برمی‌دارد — چون وب‌پوش روی گوشی با همان‌ها
#  تست شده و اگر عوض شوند همه‌ی اشتراک‌های پوش باطل می‌شوند.
#  کلیدهای Reverb را تازه و تصادفی می‌سازد (نباید با لوکال یکی باشند).
#
#  هیچ مقداری چاپ نمی‌شود؛ فقط داخل فایل می‌نشیند.
#      ./make-env.sh            سپس DB_PASSWORD را دستی پر کن
# ───────────────────────────────────────────────────────────────────────────
set -euo pipefail

DOMAIN="${DOMAIN:-ostupp.ir}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOCAL_ENV="$HERE/../backend/.env"
OUT="$HERE/.env.production"

[[ -f "$LOCAL_ENV" ]] || { echo "✗ backend/.env پیدا نشد" >&2; exit 1; }

get() { grep -E "^$1=" "$LOCAL_ENV" | head -1 | cut -d= -f2- | tr -d '"'; }

VAPID_PUB="$(get VAPID_PUBLIC_KEY)"
VAPID_PRIV="$(get VAPID_PRIVATE_KEY)"
[[ -n "$VAPID_PUB" && -n "$VAPID_PRIV" ]] || { echo "✗ کلیدهای VAPID در .env لوکال نیست" >&2; exit 1; }

rand() { openssl rand -hex 24; }

cat > "$OUT" <<EOF
APP_NAME="اوستاپ"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://$DOMAIN
APP_TIMEZONE=Asia/Tehran
APP_LOCALE=fa
TRUSTED_PROXIES=127.0.0.1

LOG_CHANNEL=daily
LOG_LEVEL=warning

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=ostap
DB_USERNAME=ostap
DB_PASSWORD=PUT_DB_PASSWORD_HERE

SESSION_DRIVER=database
CACHE_STORE=database
QUEUE_CONNECTION=database

BROADCAST_CONNECTION=reverb
REVERB_APP_ID=$(shuf -i 100000-999999 -n 1 2>/dev/null || echo $RANDOM$RANDOM)
REVERB_APP_KEY=$(rand)
REVERB_APP_SECRET=$(rand)
REVERB_HOST=127.0.0.1
REVERB_PORT=8080
REVERB_SCHEME=http
REVERB_SERVER_HOST=127.0.0.1
REVERB_SERVER_PORT=8080

VAPID_PUBLIC_KEY=$VAPID_PUB
VAPID_PRIVATE_KEY=$VAPID_PRIV
VAPID_SUBJECT=mailto:info@$DOMAIN

MAIL_MAILER=log
MAIL_FROM_ADDRESS="info@$DOMAIN"
MAIL_FROM_NAME="\${APP_NAME}"
EOF

chmod 600 "$OUT"

# فرانت باید همان REVERB_APP_KEY را داشته باشد وگرنه ریل‌تایم وصل نمی‌شود
RK="$(grep '^REVERB_APP_KEY=' "$OUT" | cut -d= -f2)"
printf 'VITE_REVERB_APP_KEY=%s\n' "$RK" > "$HERE/../frontend/.env.production"
chmod 600 "$HERE/../frontend/.env.production"

echo "✓ ساخته شد: deploy/.env.production"
echo "✓ ساخته شد: frontend/.env.production  (کلید Reverb برای بیلد فرانت)"
echo
echo "یک کار دستی مانده: DB_PASSWORD را در deploy/.env.production بگذار."
echo "پسورد دیتابیس روی سرور در /root/.ostap-db-password است."
echo
echo "سپس بفرست:"
echo "  scp deploy/.env.production root@YOUR_SERVER_IP:/var/www/ostap/backend/.env"

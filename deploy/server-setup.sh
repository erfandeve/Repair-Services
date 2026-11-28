#!/usr/bin/env bash
# ───────────────────────────────────────────────────────────────────────────
#  اوستاپ — نصب یک‌باره‌ی سرور (ostupp.ir)
#  روی خودِ سرور، به‌عنوان root اجرا کن:
#      bash server-setup.sh
#  idempotent است: اگر دوباره بزنی چیزی خراب نمی‌شود.
# ───────────────────────────────────────────────────────────────────────────
set -euo pipefail

DOMAIN="ostupp.ir"
APPDIR="/var/www/ostap"

echo "▸ نصب پیش‌نیازها…"
export DEBIAN_FRONTEND=noninteractive
apt update -y
apt install -y software-properties-common curl unzip git
add-apt-repository -y ppa:ondrej/php 2>/dev/null || true
apt update -y
apt install -y nginx mysql-server \
  php8.3-cli php8.3-fpm php8.3-mysql php8.3-mbstring php8.3-xml php8.3-curl \
  php8.3-zip php8.3-gd php8.3-bcmath php8.3-intl \
  certbot python3-certbot-nginx

if ! command -v composer >/dev/null; then
  echo "▸ نصب Composer…"
  curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer
fi

echo "▸ ساخت پوشه‌ها…"
mkdir -p "$APPDIR"/{frontend,backend}
chown -R www-data:www-data "$APPDIR"

echo "▸ دیتابیس…"
# اگر دیتابیس هست دست نمی‌زنیم (تا دیتای موجود پاک نشود)
if ! mysql -e "USE ostap" 2>/dev/null; then
  DBPASS="$(openssl rand -base64 24 | tr -d '/+=' | head -c 24)"
  mysql <<SQL
CREATE DATABASE ostap CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'ostap'@'127.0.0.1' IDENTIFIED BY '${DBPASS}';
GRANT ALL PRIVILEGES ON ostap.* TO 'ostap'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL
  echo "$DBPASS" > /root/.ostap-db-password
  chmod 600 /root/.ostap-db-password
  echo "  ✓ دیتابیس ساخته شد. پسورد در /root/.ostap-db-password"
  echo "    همین را در DB_PASSWORD فایل .env بگذار."
else
  echo "  • دیتابیس ostap از قبل وجود دارد — دست نخورد."
fi

echo "▸ nginx…"
cp "$(dirname "$0")/nginx-ostupp.conf" /etc/nginx/sites-available/ostap
ln -sf /etc/nginx/sites-available/ostap /etc/nginx/sites-enabled/ostap
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo "▸ سرویس‌ها…"
cp "$(dirname "$0")"/ostap-api.service   /etc/systemd/system/
cp "$(dirname "$0")"/ostap-reverb.service /etc/systemd/system/
cp "$(dirname "$0")"/ostap-queue.service  /etc/systemd/system/
systemctl daemon-reload
systemctl enable ostap-api ostap-reverb ostap-queue

echo "▸ فایروال…"
# ۸۰۱۰ و ۸۰۸۰ نباید از بیرون باز باشند — nginx از داخل به آن‌ها می‌رسد
ufw allow 22/tcp  >/dev/null 2>&1 || true
ufw allow 80/tcp  >/dev/null 2>&1 || true
ufw allow 443/tcp >/dev/null 2>&1 || true
ufw --force enable >/dev/null 2>&1 || true

cat <<EOF

─────────────────────────────────────────────────────────────
✓ نصب پایه تمام شد.

قدم‌های بعدی (به ترتیب):

 ۱. از روی مک کد را بفرست:
      SERVER=root@YOUR_SERVER_IP DOMAIN=$DOMAIN ./deploy.sh

 ۲. روی سرور فایل .env را بساز:
      cd $APPDIR/backend
      cp /path/to/env.production.example .env
      nano .env            # DB_PASSWORD از /root/.ostap-db-password
      php artisan key:generate
      php artisan migrate --force
      php artisan db:seed --force     # فقط بار اول
      php artisan storage:link

 ۳. سرویس‌ها را بالا بیاور:
      systemctl restart ostap-api ostap-reverb ostap-queue

 ۴. گواهی HTTPS:
      certbot --nginx -d $DOMAIN -d www.$DOMAIN

 ۵. تست نهایی:
      curl -I https://$DOMAIN
      curl -s https://$DOMAIN/blog/gereftegi-lule | grep -c گرفتگی
      ↑ اگر صفر بود، try_files در nginx غلط است و سئو بی‌اثر شده.
─────────────────────────────────────────────────────────────
EOF

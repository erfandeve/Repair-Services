# استقرار اوستاپ روی سرور

سرور: `YOUR_SERVER_IP` — فرض: اوبونتو ۲۲.۰۴ یا ۲۴.۰۴.
همه‌ی دستورهای این فایل را **خودت** روی سرور می‌زنی.

---

## ۰) قبل از هر چیز — امنیت

پسورد root در یک گفت‌وگو ارسال شده، پس دیگر محرمانه نیست:

```bash
passwd                      # پسورد جدید
```

بعد از اینکه ورود با کلید SSH را تنظیم کردی، ورود با پسورد را ببند:

```bash
sed -i 's/^#*PermitRootLogin.*/PermitRootLogin prohibit-password/' /etc/ssh/sshd_config
sed -i 's/^#*PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
systemctl restart ssh
```

فایروال — فقط ۲۲ و ۸۰ و ۴۴۳ باز باشد. **۸۰۱۰ و ۸۰۸۰ هرگز نباید از بیرون در دسترس باشند**؛
nginx خودش از داخل به آن‌ها وصل می‌شود:

```bash
ufw allow 22 && ufw allow 80 && ufw allow 443 && ufw enable
```

---

## ۱) پیش‌نیازها

```bash
apt update && apt upgrade -y
apt install -y nginx mysql-server php8.3-cli php8.3-fpm php8.3-mysql php8.3-mbstring \
  php8.3-xml php8.3-curl php8.3-zip php8.3-gd php8.3-bcmath php8.3-intl \
  unzip git curl certbot python3-certbot-nginx
```

> پروژه PHP **8.3 به بالا** و Laravel 13 می‌خواهد. اگر مخزن اوبونتو PHP 8.3 ندارد:
> `add-apt-repository ppa:ondrej/php && apt update` و بعد نصب.

Composer:

```bash
curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer
```

Node (برای بیلد روی سرور لازم نیست — بیلد روی مک انجام می‌شود).

---

## ۲) دیتابیس

```bash
mysql_secure_installation
mysql -u root -p
```

```sql
CREATE DATABASE ostap CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'ostap'@'127.0.0.1' IDENTIFIED BY 'یک-پسورد-قوی';
GRANT ALL PRIVILEGES ON ostap.* TO 'ostap'@'127.0.0.1';
FLUSH PRIVILEGES;
EXIT;
```

---

## ۳) پوشه‌ها و فایل .env

```bash
mkdir -p /var/www/ostap/{frontend,backend}
chown -R www-data:www-data /var/www/ostap
```

از روی مک یک‌بار بک‌اند را بفرست (یا `deploy.sh` را بزن)، بعد روی سرور:

```bash
cd /var/www/ostap/backend
cp /path/to/env.production.example .env
nano .env            # DOMAIN و CHANGE_ME ها را پر کن
php artisan key:generate
php artisan migrate --force
php artisan db:seed --force      # فقط بار اول، برای دسته‌بندی خدمات و تنظیمات سایت
php artisan storage:link
```

> **هشدار:** `db:seed` کاربران نمونه می‌سازد (از جمله ادمین با پسورد `123456`).
> بعد از اولین ورود، پسورد ادمین را عوض کن و کاربران نمونه را از پنل حذف کن.
> `migrate:fresh` را روی سرور هیچ‌وقت نزن — کل دیتا پاک می‌شود.

---

## ۴) سرویس‌ها

سه سرویس لازم است. اگر `ostap-queue` بالا نباشد **نوتیفیکیشن موبایل کار نمی‌کند**،
و اگر `ostap-reverb` بالا نباشد **ریل‌تایم کار نمی‌کند** (کاربر باید رفرش کند).

```bash
cp ostap-api.service ostap-reverb.service ostap-queue.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now ostap-api ostap-reverb ostap-queue
systemctl status ostap-api ostap-reverb ostap-queue --no-pager
```

---

## ۵) nginx و HTTPS

```bash
sed -i 's/DOMAIN/ostupp.ir/g' nginx-ostupp.conf
cp nginx-ostupp.conf /etc/nginx/sites-available/ostap
ln -sf /etc/nginx/sites-available/ostap /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

certbot --nginx -d ostupp.ir -d www.ostupp.ir
```

**HTTPS اختیاری نیست.** بدون آن: وب‌پوش کار نمی‌کند، سرویس‌ورکر ثبت نمی‌شود،
و گوگل سایت بدون SSL را پایین‌تر رتبه می‌دهد.

---

## ۶) استقرار از مک

```bash
cd "/Users/erfandev/Desktop/new project tasis/deploy"
SERVER=root@YOUR_SERVER_IP DOMAIN=ostupp.ir ./deploy.sh
```

دفعات بعد اگر فقط فرانت عوض شده: `... ./deploy.sh --frontend-only`

---

## ۷) بررسی بعد از استقرار

```bash
curl -I https://ostupp.ir                                   # باید 200 بدهد
curl -s https://ostupp.ir/robots.txt | tail -2              # Sitemap باید دامنه‌ی درست باشد
curl -s https://ostupp.ir/sitemap.xml | grep -c "<loc>"     # باید 10 باشد
curl -s https://ostupp.ir/blog/gereftegi-lule | grep -c "گرفتگی"   # باید > 0 باشد
```

آخری مهم‌ترین تست سئوست: اگر عدد صفر بود یعنی nginx به‌جای فایل prerender‌شده
`index.html` ریشه را داده و **کل سئو بی‌اثر است** — بخش `try_files` را چک کن.

---

## ۸) کارهای سئو بعد از بالا آمدن سایت

۱. **Google Search Console** → دامنه را ثبت و تأیید کن → `sitemap.xml` را ثبت کن.
۲. همان کار را در **Bing Webmaster Tools** بکن (بینگ جاوااسکریپت را بدتر اجرا می‌کند؛
   به همین دلیل prerender برایش حیاتی است).
۳. لینک شبکه‌های اجتماعی را در تنظیمات سایت (پنل ادمین) پر کن — در `sameAs` ـه
   Organization می‌نشیند و به گوگل کمک می‌کند برند را بشناسد.
۴. آدرس و تلفن واقعی را در تنظیمات بگذار.
۵. چند هفته بعد در Search Console ببین با «اوستاپ» و «تعمیر آنلاین» چه جایگاهی داری.

---

## عیب‌یابی

| نشانه | علت محتمل |
|---|---|
| صفحه بالا می‌آید ولی دیتا ندارد | `ostap-api` پایین است یا `.env` دیتابیس غلط است |
| باید رفرش کنی تا تغییرات را ببینی | `ostap-reverb` پایین است یا `/app` در nginx پروکسی نشده |
| نوتیف موبایل نمی‌آید | `ostap-queue` پایین است، یا HTTPS نیست، یا کلید VAPID عوض شده |
| مقاله‌ها در سورس HTML متن ندارند | `try_files` غلط است — prerender بی‌اثر شده |
| خطای ۵۰۰ بعد از دیپلوی | `php artisan config:clear` بعد `config:cache`؛ لاگ: `storage/logs/` |

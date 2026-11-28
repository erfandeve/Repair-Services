/*
 * Service Worker اوستاپ — دریافت نوتیف Web Push.
 *
 * این فایل در پس‌زمینه‌ی گوشی/مرورگر زنده می‌ماند؛ حتی وقتی سایت بسته است،
 * سرویس پوشِ سیستم‌عامل آن را بیدار می‌کند تا نوتیف را نمایش دهد.
 */

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { title: 'اوستاپ', body: event.data ? event.data.text() : '' }
  }

  const title = data.title || 'اوستاپ'
  const options = {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/badge-96.png',
    dir: 'rtl',
    lang: 'fa',
    // اعلان‌های هم‌نوع جایگزین هم می‌شوند ولی دوباره صدا/لرزش می‌دهند
    tag: data.tag || undefined,
    renotify: Boolean(data.tag),
    vibrate: [180, 80, 180],
    data: { url: data.url || '/' },
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

// لمس نوتیف ⇒ همان صفحه‌ی مرتبط باز می‌شود (اگر تبی باز است، همان فوکوس می‌گیرد)
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const sameOrigin = windows.filter((c) => {
        try {
          return new URL(c.url).origin === self.location.origin
        } catch {
          return false
        }
      })

      // اگر همان صفحه از قبل باز است، فقط فوکوس بده — navigate لازم نیست و
      // روی iOS در حالت standalone گاهی اصلاً برنمی‌گردد.
      const exact = sameOrigin.find((c) => c.url === target)
      if (exact) {
        try {
          await exact.focus()
          return
        } catch {
          /* ادامه بده */
        }
      }

      for (const client of sameOrigin) {
        try {
          await client.focus()
          if ('navigate' in client) {
            // navigate روی بعضی مرورگرها معلق می‌ماند؛ بیش از ۲ ثانیه منتظرش نمی‌مانیم
            await Promise.race([
              client.navigate(target),
              new Promise((resolve) => setTimeout(resolve, 2000)),
            ])
          }
          return
        } catch {
          // این پنجره قابل استفاده نبود ⇒ بعدی، و در نهایت پنجره‌ی جدید
        }
      }

      await self.clients.openWindow(target)
    })(),
  )
})

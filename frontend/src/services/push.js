import api from './apiClient'

/**
 * نوتیف Web Push — ثبت دستگاه برای دریافت اعلان حتی وقتی سایت بسته است.
 *
 * محدودیت‌های پلتفرم (مهم):
 *   • فقط روی HTTPS (یا localhost روی خودِ همان دستگاه) کار می‌کند.
 *   • iPhone/iPad: فقط وقتی سایت «به صفحه‌ی اصلی اضافه» شده باشد (iOS 16.4+).
 *   • اندروید/دسکتاپ: مستقیم از مرورگر (Chrome, Edge, Firefox, Samsung Internet).
 */

export const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true

export const isPushSupported = () =>
  window.isSecureContext &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window

/**
 * وضعیت فعلی برای نمایش در UI:
 *   'unsupported' | 'ios-install' | 'insecure' | 'denied' | 'default' | 'granted'
 */
export function pushState() {
  if (!window.isSecureContext) return 'insecure'
  if (isIOS() && !isStandalone()) return 'ios-install'
  if (!isPushSupported()) return 'unsupported'
  return Notification.permission
}

/** ثبت Service Worker (یک بار، هنگام بالا آمدن اپ) */
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return null
  try {
    return await navigator.serviceWorker.register('/sw.js', { scope: '/' })
  } catch (err) {
    console.warn('Service worker registration failed', err)
    return null
  }
}

function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

async function getSubscription({ create }) {
  const reg = (await navigator.serviceWorker.getRegistration('/')) ?? (await registerServiceWorker())
  if (!reg) return null
  await navigator.serviceWorker.ready
  let sub = await reg.pushManager.getSubscription()
  if (!sub && create) {
    const { public_key } = await api.get('/push/public-key')
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(public_key),
    })
  }
  return sub
}

/**
 * فعال‌سازی نوتیف (باید با کلیک کاربر صدا زده شود؛ iOS بدون ژست کاربر اجازه نمی‌دهد).
 * @returns {Promise<'granted'|'denied'|'default'>}
 */
export async function enablePush() {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return permission
  const sub = await getSubscription({ create: true })
  if (sub) await api.post('/push/subscribe', sub.toJSON())
  return 'granted'
}

/**
 * اگر اجازه قبلاً داده شده، دستگاه را بی‌صدا به حساب فعلی متصل می‌کند
 * (مثلاً بعد از ورود با حساب دیگر روی همان گوشی).
 */
export async function syncPushSubscription() {
  if (!isPushSupported() || Notification.permission !== 'granted') return false
  try {
    const sub = await getSubscription({ create: true })
    if (sub) await api.post('/push/subscribe', sub.toJSON())
    return Boolean(sub)
  } catch (err) {
    console.warn('Push sync failed', err)
    return false
  }
}

/** قطع اتصال این دستگاه (هنگام خروج از حساب) */
export async function disablePush() {
  if (!isPushSupported()) return
  try {
    const sub = await getSubscription({ create: false })
    if (!sub) return
    await api.post('/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {})
    await sub.unsubscribe()
  } catch {
    /* ignore */
  }
}

export async function sendTestPush() {
  return api.post('/push/test')
}

import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { getToken } from './apiClient'

/**
 * اتصال ریل‌تایم به سرور WebSocket ـه Laravel Reverb.
 *
 * کانال‌ها:
 *   private-user.{id}    اعلان‌ها و تغییر داده‌های مربوط به همین کاربر
 *   private-technicians  صف درخواست‌های در دسترس (فقط متخصصان)
 *   private-admins       داشبورد و لیست‌های مدیریت (فقط ادمین)
 *
 * هر رویداد `live` روی یک «باس» داخلی پخش می‌شود؛ useApi به آن گوش می‌دهد و
 * داده‌ی صفحه را بی‌صدا تازه می‌کند، پس هیچ صفحه‌ای به رفرش نیاز ندارد.
 */

window.Pusher = Pusher

const listeners = new Set()
let echo = null
let currentUserId = null
let status = 'disconnected'
const statusListeners = new Set()

/** گوش‌دادن به رویدادهای زنده. خروجی: تابع لغو اشتراک */
export function onLive(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function emit(event) {
  listeners.forEach((fn) => {
    try {
      fn(event)
    } catch (err) {
      console.error('live listener error', err)
    }
  })
}

/** وضعیت فعلی اتصال ریل‌تایم: connected | connecting | disconnected */
export function realtimeStatus() {
  return status
}

export function onStatus(fn) {
  statusListeners.add(fn)
  fn(status)
  return () => statusListeners.delete(fn)
}

function setStatus(next) {
  if (status === next) return
  const wasOffline = status !== 'connected'
  status = next
  statusListeners.forEach((fn) => fn(status))
  // بعد از قطع و وصل، ممکن است رویدادی از دست رفته باشد ⇒ همه‌چیز تازه شود
  if (next === 'connected' && wasOffline) emit({ topic: '*', reconnect: true })
}

export function connectRealtime(user) {
  if (!user || !getToken()) return
  if (echo && currentUserId === user.id) return
  disconnectRealtime()

  const secure = window.location.protocol === 'https:'
  const port = Number(window.location.port) || (secure ? 443 : 80)

  echo = new Echo({
    broadcaster: 'reverb',
    key: import.meta.env.VITE_REVERB_APP_KEY,
    // از طریق proxy ـه Vite (مسیر /app) به Reverb می‌رسد
    wsHost: window.location.hostname,
    wsPort: port,
    wssPort: port,
    forceTLS: secure,
    enabledTransports: ['ws', 'wss'],
    authEndpoint: '/api/broadcasting/auth',
    auth: {
      headers: { Authorization: `Bearer ${getToken()}`, Accept: 'application/json' },
    },
  })
  currentUserId = user.id

  const handler = (payload) => emit(payload)

  echo.private(`user.${user.id}`).listen('.live', handler)
  if (user.role === 'technician') echo.private('technicians').listen('.live', handler)
  if (user.role === 'admin') echo.private('admins').listen('.live', handler)

  const conn = echo.connector.pusher.connection
  conn.bind('state_change', ({ current }) =>
    setStatus(current === 'connected' ? 'connected' : current === 'connecting' ? 'connecting' : 'disconnected'),
  )
}

export function disconnectRealtime() {
  if (echo) {
    try {
      echo.disconnect()
    } catch {
      /* ignore */
    }
  }
  echo = null
  currentUserId = null
  setStatus('disconnected')
}

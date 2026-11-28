import { useCallback, useEffect, useRef, useState } from 'react'
import { onLive, onStatus, realtimeStatus } from '@/services/realtime'

/**
 * هوک عمومی فراخوانی سرویس‌ها — ریل‌تایم.
 *
 * علاوه بر fetch اولیه، به رویدادهای زنده‌ی سرور گوش می‌دهد و هر وقت داده‌ای
 * تغییر کرد (درخواست جدید، پذیرش، پرداخت، پیشرفت کار…) داده را «بی‌صدا» تازه
 * می‌کند: بدون اسپینر و بدون پرش صفحه. برای خاموش‌کردن: `{ live: false }`.
 *
 * @param {Function} fn سرویسی که Promise برمی‌گرداند
 * @param {Array} deps وابستگی‌ها — با تغییرشان دوباره fetch می‌شود
 * @param {{enabled?: boolean, initial?: any, live?: boolean}} options
 */
export function useApi(fn, deps = [], { enabled = true, initial = null, live = true } = {}) {
  const [data, setData] = useState(initial)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState(null)
  const [nonce, setNonce] = useState(0)
  const mounted = useRef(true)
  const silentRef = useRef(false)
  const loadingRef = useRef(enabled)
  const fnRef = useRef(fn)
  fnRef.current = fn

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      return
    }
    let stale = false
    const silent = silentRef.current
    silentRef.current = false
    // تازه‌سازیِ ریل‌تایم بی‌صداست: محتوای فعلی تا رسیدن داده‌ی جدید می‌ماند
    if (!silent) {
      setLoading(true)
      setError(null)
    }

    Promise.resolve(fnRef.current())
      .then((res) => {
        if (!stale && mounted.current) {
          setData(res)
          if (silent) setError(null)
        }
      })
      .catch((err) => {
        // خطای تازه‌سازیِ پس‌زمینه، داده‌ی موجود را خراب نمی‌کند
        if (!stale && mounted.current && !silent) setError(err)
      })
      .finally(() => {
        /*
         * بدون شرطِ silent: اگر یک تازه‌سازیِ بی‌صدا وسط بارگذاری اولیه برسد،
         * اجرای اول stale می‌شود و این‌جا رد می‌شد، اجرای دوم هم silent بود و
         * آن هم رد می‌شد — نتیجه این بود که loading برای همیشه true می‌ماند و
         * صفحه تا رفتن به مسیر دیگر می‌چرخید.
         * برای اجرای بی‌صدا، loading از قبل false است و این خط بی‌اثر است.
         */
        if (!stale && mounted.current) setLoading(false)
      })

    return () => {
      stale = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled, nonce])

  // گوش‌دادن به رویدادهای زنده (با debounce تا چند رویداد پشت‌سرهم یک بار fetch شوند)
  useEffect(() => {
    if (!enabled || !live) return
    let timer = null
    const off = onLive(() => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (!mounted.current) return
        silentRef.current = true
        setNonce((n) => n + 1)
      }, 250)
    })
    return () => {
      clearTimeout(timer)
      off()
    }
  }, [enabled, live])

  /*
   * پشتیبان پولینگ.
   *
   * اگر WebSocket وصل نباشد هیچ رویداد زنده‌ای نمی‌رسد و صفحه تا رفرش دستی
   * به‌روز نمی‌شود. این اتفاق واقعاً می‌افتد: CDNهایی که WebSocket را پراکسی
   * نمی‌کنند، شبکه‌ی ضعیف، یا فایروال. در آن حالت هر ۱۵ ثانیه بی‌صدا تازه
   * می‌کنیم تا اپ قابل استفاده بماند. وقتی ریل‌تایم وصل است پولینگ خاموش است.
   */
  useEffect(() => {
    if (!enabled || !live) return
    let timer = null

    const apply = (st) => {
      clearInterval(timer)
      if (st === 'connected') return
      timer = setInterval(() => {
        // وسط یک بارگذاری در جریان، تازه‌سازی نمی‌فرستیم
        if (!mounted.current || document.hidden || loadingRef.current) return
        silentRef.current = true
        setNonce((n) => n + 1)
      }, 15000)
    }

    apply(realtimeStatus())
    const off = onStatus(apply)
    return () => {
      clearInterval(timer)
      off()
    }
  }, [enabled, live])

  loadingRef.current = loading

  const refetch = useCallback(() => setNonce((n) => n + 1), [])

  return { data, loading, error, refetch, setData }
}

/** برای اکشن‌ها (submit/accept/delete) — وضعیت loading و خطا را مدیریت می‌کند */
export function useAction(fn) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const run = useCallback(
    async (...args) => {
      setLoading(true)
      setError(null)
      try {
        return await fn(...args)
      } catch (err) {
        setError(err)
        throw err
      } finally {
        setLoading(false)
      }
    },
    [fn],
  )

  return { run, loading, error }
}

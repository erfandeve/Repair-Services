import axios from 'axios'

/**
 * کلاینت HTTP متصل به بک‌اند Laravel.
 *
 * توکن Sanctum در localStorage نگهداری می‌شود و روی هر درخواست به‌صورت
 * Bearer ارسال می‌گردد. خطاهای لاراول به همان شکل قبلی (ApiError با message و
 * errors) بازتولید می‌شوند تا صفحات فرانت‌اند بدون تغییر کار کنند.
 */

// نسبی ⇒ از طریق proxy ـه Vite به Laravel می‌رسد (روی گوشی/تونل هم کار می‌کند)
const BASE_URL = import.meta.env.VITE_API_URL ?? '/api'
const TOKEN_KEY = 'tasisatpro_token'

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export const setToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore */
  }
}

/** خطای API با همان شکل پاسخ خطای لاراول: { message, errors } */
export class ApiError extends Error {
  constructor(message, { status = 400, errors = {} } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

const http = axios.create({
  baseURL: BASE_URL,
  /*
   * بدون timeout، axios بی‌نهایت منتظر می‌ماند. روی موبایل — مخصوصاً وقتی اپ
   * از روی نوتیفیکیشن باز می‌شود و رادیو تازه بیدار شده — درخواست می‌تواند
   * معلق بماند و صفحه برای همیشه روی لودینگ گیر کند.
   */
  timeout: 20000,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
})

http.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

http.interceptors.response.use(
  (res) => res.data,
  (error) => {
    const res = error.response
    if (!res) {
      const timedOut = error.code === 'ECONNABORTED' || /timeout/i.test(error.message ?? '')
      return Promise.reject(
        new ApiError(
          timedOut
            ? 'پاسخی از سرور نرسید. اتصال اینترنت را بررسی کن و دوباره تلاش کن.'
            : 'ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کن.',
          { status: 0 },
        ),
      )
    }
    const data = res.data ?? {}
    // لاراول در خطای اعتبارسنجی، اولین پیام هر فیلد را داخل errors می‌گذارد
    const firstError = data.errors ? Object.values(data.errors)[0]?.[0] : null
    throw new ApiError(firstError || data.message || 'خطایی رخ داد.', {
      status: res.status,
      errors: data.errors ?? {},
    })
  },
)

export const api = {
  get: (url, config) => http.get(url, config),
  post: (url, data, config) => http.post(url, data, config),
  put: (url, data, config) => http.put(url, data, config),
  delete: (url, config) => http.delete(url, config),
}

export default api

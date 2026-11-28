import { create } from 'zustand'
import * as authService from '@/services/authService'
import { getToken, setToken } from '@/services/apiClient'
import { disconnectRealtime } from '@/services/realtime'
import { disablePush } from '@/services/push'

/**
 * وضعیت احراز هویت سراسری.
 * توکن، همان Bearer token سنکتوم است که در localStorage نگهداری می‌شود.
 */
export const useAuth = create((set, get) => ({
  user: null,
  token: getToken(),
  loading: true, // تا وقتی me() اولیه اجرا نشده

  /** بازیابی نشست هنگام بارگذاری اپ */
  init: async () => {
    if (!getToken()) return set({ loading: false, user: null, token: null })
    try {
      /*
       * شبکه‌ی ضعیفِ موبایل نباید اپ را روی صفحه‌ی لودینگ قفل کند. apiClient
       * خودش timeout دارد، ولی این مهلت دوم تضمین می‌کند حتی اگر درخواست به
       * هر دلیلی معلق بماند، کاربر دست‌کم به صفحه‌ی ورود برسد.
       */
      const user = await Promise.race([
        authService.me(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('auth timeout')), 25000)),
      ])
      set({ user, token: getToken(), loading: false })
    } catch {
      setToken(null)
      set({ user: null, token: null, loading: false })
    }
  },

  login: async (payload) => {
    const { token, user } = await authService.login(payload)
    set({ token, user })
    return user
  },

  register: async (payload) => {
    const { token, user } = await authService.register(payload)
    set({ token, user })
    return user
  },

  verifyOtp: async (payload) => {
    const { token, user } = await authService.verifyOtp(payload)
    set({ token, user })
    return user
  },

  logout: async () => {
    // اول دستگاه از حساب جدا شود (هنوز توکن داریم)، تا نوتیف‌های این کاربر
    // برای نفر بعدیِ همین گوشی نیاید
    await disablePush()
    disconnectRealtime()
    await authService.logout()
    set({ user: null, token: null })
  },

  /** پس از ویرایش پروفایل، کاربر جاری را تازه می‌کند */
  refresh: async () => {
    try {
      const user = await authService.me()
      set({ user })
      return user
    } catch {
      set({ user: null, token: null })
      return null
    }
  },

  setUser: (user) => set({ user }),

  isRole: (role) => get().user?.role === role,
}))

/** مسیر خانه‌ی هر نقش پس از ورود */
export const homeForRole = (role) =>
  role === 'admin' ? '/admin' : role === 'technician' ? '/tech' : '/panel'

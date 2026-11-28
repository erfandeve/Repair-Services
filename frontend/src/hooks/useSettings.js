import { create } from 'zustand'
import { useEffect } from 'react'
import * as catalogService from '@/services/catalogService'

/**
 * تنظیمات سایت (لوگو، تماس، شبکه‌های اجتماعی، اسلایدها) — یک‌بار خوانده و کش می‌شود.
 * معادل GET /api/settings که در بک‌اند با Cache::remember سرو خواهد شد.
 */
const store = create((set, get) => ({
  settings: null,
  loading: false,

  load: async () => {
    if (get().settings || get().loading) return
    set({ loading: true })
    try {
      set({ settings: await catalogService.getSettings(), loading: false })
    } catch {
      set({ loading: false })
    }
  },

  /** پس از ویرایش تنظیمات در پنل ادمین */
  update: (settings) => set({ settings }),
  invalidate: () => set({ settings: null }),
}))

export function useSettings() {
  const { settings, loading, load, update, invalidate } = store()
  useEffect(() => {
    load()
  }, [load])
  return { settings, loading, update, invalidate }
}

export const settingsStore = store

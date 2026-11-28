import { create } from 'zustand'

let counter = 0

/** نوتیفیکیشن‌های موقت گوشه‌ی صفحه */
export const useToast = create((set, get) => ({
  toasts: [],

  push: (toast) => {
    const id = ++counter
    set({ toasts: [...get().toasts, { id, type: 'info', duration: 4000, ...toast }] })
    setTimeout(() => get().dismiss(id), toast.duration ?? 4000)
    return id
  },

  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}))

export const toast = {
  success: (message, title = 'انجام شد') => useToast.getState().push({ type: 'success', title, message }),
  error: (message, title = 'خطا') => useToast.getState().push({ type: 'error', title, message }),
  info: (message, title = 'اطلاع') => useToast.getState().push({ type: 'info', title, message }),
  warn: (message, title = 'هشدار') => useToast.getState().push({ type: 'warn', title, message }),
}

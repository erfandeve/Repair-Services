import { useEffect, useState } from 'react'
import { BellRing, Share, SquarePlus, X } from 'lucide-react'
import { Button } from '@/components/ui'
import { enablePush, pushState } from '@/services/push'
import { useAuth } from '@/store/authStore'
import { toast } from '@/store/toastStore'

const DISMISS_KEY = 'tasisatpro_push_prompt_dismissed'

/** متن اختصاصی هر نقش: چرا نوتیف مهم است */
const WHY = {
  technician: 'درخواست‌های جدیدِ هم‌تخصص و هم‌منطقه‌ات را همان لحظه روی گوشی بگیر — اولین نفری که بپذیرد کار را می‌برد.',
  customer: 'وقتی استادکار درخواستت را پذیرفت، بازدید خواست یا کار تمام شد، روی گوشی باخبر شو.',
  admin: 'ثبت‌نام متخصص جدید، تیکت و گزارش تخلف را فوراً روی گوشی دریافت کن.',
}

/**
 * کارت فعال‌سازی نوتیف موبایل در بالای پنل. بسته به دستگاه راهنمای درست می‌دهد:
 * اندروید/دسکتاپ ⇒ دکمه‌ی فعال‌سازی، آیفون ⇒ راهنمای «افزودن به صفحه اصلی».
 */
export function PushPrompt() {
  const { user } = useAuth()
  const [state, setState] = useState(() => pushState())
  const [busy, setBusy] = useState(false)
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1'
    } catch {
      return false
    }
  })

  // اگر کاربر از تنظیمات مرورگر اجازه را عوض کرد، کارت به‌روز شود
  useEffect(() => {
    const t = setInterval(() => setState(pushState()), 3000)
    return () => clearInterval(t)
  }, [])

  if (dismissed || state === 'granted' || state === 'unsupported' || state === 'insecure') return null

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      /* ignore */
    }
    setDismissed(true)
  }

  const turnOn = async () => {
    setBusy(true)
    try {
      const result = await enablePush()
      setState(pushState())
      if (result === 'granted') toast.success('از این به بعد نوتیف‌ها روی همین دستگاه می‌آیند.', 'نوتیف فعال شد 🔔')
      else if (result === 'denied') toast.warn('اجازه‌ی نوتیف رد شد. از تنظیمات مرورگر می‌توانی فعالش کنی.')
    } catch (err) {
      toast.error(err.message ?? 'فعال‌سازی نوتیف ناموفق بود.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative mb-6 overflow-hidden rounded-2xl border border-neon-500/30 bg-gradient-to-l from-neon-500/[.09] to-electric-500/[.05] p-4 sm:p-5">
      <button
        onClick={dismiss}
        aria-label="بستن"
        className="absolute left-3 top-3 grid size-7 place-items-center rounded-lg text-slate-500 transition hover:bg-ink-700 hover:text-slate-200"
      >
        <X className="size-4" />
      </button>

      <div className="flex flex-wrap items-start gap-4 pl-8">
        <span className="grid size-11 shrink-0 animate-pulse-glow place-items-center rounded-xl bg-neon-500/15 text-neon-400">
          <BellRing className="size-5" />
        </span>

        <div className="min-w-[14rem] flex-1">
          <p className="text-[14px] font-bold text-slate-100">نوتیف روی گوشی را فعال کن</p>
          <p className="mt-1.5 text-[12.5px] leading-6 text-slate-400">{WHY[user?.role] ?? WHY.customer}</p>

          {state === 'ios-install' && (
            <ol className="mt-3 space-y-2 text-[12.5px] text-slate-300">
              <li className="flex items-center gap-2">
                <span className="grid size-5 place-items-center rounded-md bg-ink-700 text-[11px]">۱</span>
                در Safari دکمه‌ی
                <Share className="size-4 text-neon-400" />
                (اشتراک‌گذاری) را بزن
              </li>
              <li className="flex items-center gap-2">
                <span className="grid size-5 place-items-center rounded-md bg-ink-700 text-[11px]">۲</span>
                گزینه‌ی
                <SquarePlus className="size-4 text-neon-400" />
                «Add to Home Screen» را انتخاب کن
              </li>
              <li className="flex items-center gap-2">
                <span className="grid size-5 place-items-center rounded-md bg-ink-700 text-[11px]">۳</span>
                اوستاپ را از صفحه‌ی اصلی باز کن و همین‌جا «فعال‌سازی» را بزن
              </li>
            </ol>
          )}

          {state === 'denied' && (
            <p className="mt-3 rounded-lg border border-amber-glow/30 bg-amber-glow/[.07] p-3 text-[12px] leading-6 text-amber-glow">
              اجازه‌ی نوتیف قبلاً رد شده. روی آیکون قفلِ کنار آدرس سایت بزن ← Notifications ← Allow، بعد صفحه را تازه کن.
            </p>
          )}
        </div>

        {state === 'default' && (
          <Button onClick={turnOn} loading={busy} className="shrink-0">
            <BellRing className="size-4" />
            فعال‌سازی نوتیف
          </Button>
        )}
      </div>
    </div>
  )
}

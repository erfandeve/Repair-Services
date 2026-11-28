import { RefreshCw, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui'

/**
 * خطای بارگذاری داده.
 *
 * قطعیِ لحظه‌ای شبکه یا timeout یعنی «الان نشد»، نه «این صفحه وجود ندارد».
 * قبلاً هر خطایی صفحه‌ی ۴۰۴ را نشان می‌داد و کاربر — مخصوصاً روی اینترنت
 * موبایل که پاسخ دیر می‌رسید — فکر می‌کرد درخواست یا پرداختش پاک شده است.
 */
export function FetchError({ error, onRetry }) {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <span className="grid size-16 place-items-center rounded-2xl border border-amber-glow/30 bg-amber-glow/10 text-amber-glow">
        <WifiOff className="size-7" />
      </span>

      <h1 className="mt-6 text-[17px] font-extrabold text-slate-100">
        {offline ? 'اینترنت وصل نیست' : 'اطلاعات بارگذاری نشد'}
      </h1>

      <p className="mt-3 text-[13px] leading-7 text-slate-400">
        {error?.message ??
          'ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کن و دوباره تلاش کن.'}
      </p>

      <p className="mt-2 text-[12px] leading-6 text-slate-500">
        نگران نباش — اطلاعات و پرداخت‌های تو سر جایشان هستند.
      </p>

      <Button className="mt-7" onClick={onRetry}>
        <RefreshCw className="size-4" />
        تلاش دوباره
      </Button>
    </div>
  )
}

/** آیا این خطا واقعاً یعنی «پیدا نشد»؟ هر چیز دیگری خطای بارگذاری است. */
export const isMissing = (error) => [403, 404].includes(error?.status)

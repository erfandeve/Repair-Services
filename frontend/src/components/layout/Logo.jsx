import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

/**
 * لوگوی اوستاپ — تنها جایی که فایل لوگو استفاده می‌شود.
 *
 * رنگ اصلی لوگو سرمه‌ای تیره است و پس‌زمینه‌ی سایت هم تیره؛ برای همین نشان
 * روی یک کاشیِ سفید می‌نشیند تا خوانا بماند (همان کاری که برای نماد اینماد
 * هم می‌کنیم). خودِ فایل PNG شفاف است، پس هر جای دیگری هم قابل استفاده است.
 *
 * variant='mark'  → نشان + نوشته‌ی کنارش (هدر، سایدبار، صفحه‌ی ورود)
 * variant='full'  → لوگوی کامل همراه کلمه‌ی «اوستاپ» (فوتر، جاهای بزرگ‌تر)
 */
export function Logo({
  variant = 'mark',
  to = '/',
  size = 40,
  title = 'اوستاپ',
  subtitle = 'OSTAP',
  withText = true,
  className,
}) {
  const Wrapper = to ? Link : 'span'

  if (variant === 'full') {
    return (
      <Wrapper
        {...(to ? { to } : {})}
        className={cn('inline-block rounded-2xl bg-white p-3', className)}
      >
        <img
          src="/logo.png"
          alt="اوستاپ — پلتفرم تعمیر آنلاین تاسیسات"
          width={440}
          height={483}
          className="block h-auto w-[132px]"
        />
      </Wrapper>
    )
  }

  return (
    <Wrapper
      {...(to ? { to } : {})}
      className={cn('group flex shrink-0 items-center gap-2.5', className)}
    >
      <span
        className="grid shrink-0 place-items-center overflow-hidden rounded-xl bg-white p-1 ring-1 ring-neon-500/25 transition-all group-hover:ring-neon-500/60 group-hover:shadow-[0_0_24px_-6px_rgba(34,225,255,.8)]"
        style={{ width: size, height: size }}
      >
        <img
          src="/logo-mark.png"
          alt="اوستاپ"
          width={256}
          height={256}
          className="block size-full object-contain"
        />
      </span>

      {withText && (
        <span className="leading-tight">
          <span className="block text-[15px] font-extrabold text-slate-100">{title}</span>
          {subtitle && (
            <span className="block text-[10px] font-medium tracking-wide text-neon-500/80">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </Wrapper>
  )
}

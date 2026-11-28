import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, ShieldCheck, Sparkles, Timer } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn, formatNumber } from '@/lib/utils'

/**
 * هیرو سکشن با اسلایدر خودکار.
 *
 * تصویر به‌صورت بنر تمام‌عرض نمایش داده می‌شود، نه در ستون کناری: بنر اصلی
 * سایت یک تصویر عریض با متن و لوگوی چاپ‌شده روی خودش است و در نیمِ عرض صفحه
 * خوانا نمی‌ماند.
 *
 * اسلایدها از settings.hero_slides می‌آیند و در پنل ادمین قابل مدیریت‌اند.
 * هر اسلاید می‌تواند srcset اختیاری داشته باشد تا مرورگر اندازه‌ی مناسب را
 * دانلود کند (مهم برای LCP و سئو).
 */
export function Hero({ slides = [], stats }) {
  const [index, setIndex] = useState(0)
  const count = slides.length

  const next = useCallback(() => setIndex((i) => (i + 1) % Math.max(count, 1)), [count])
  const prev = useCallback(() => setIndex((i) => (i - 1 + count) % Math.max(count, 1)), [count])

  useEffect(() => {
    if (count < 2) return
    const t = setInterval(next, 6500)
    return () => clearInterval(t)
  }, [next, count])

  if (!count) return null
  const slide = slides[index]

  return (
    <section className="relative overflow-hidden">
      {/* هاله‌های نئونی پس‌زمینه */}
      <div className="pointer-events-none absolute -top-40 right-1/4 size-[34rem] rounded-full bg-electric-500/12 blur-[130px]" />
      <div className="pointer-events-none absolute -top-20 left-0 size-[26rem] rounded-full bg-neon-500/10 blur-[120px]" />

      <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8 lg:pb-20">
        {/* ───────────────── بنر اصلی ───────────────── */}
        <div className="relative overflow-hidden rounded-3xl border border-ink-600/80 bg-ink-850 shadow-panel">
          {slides.map((s, i) => (
            <img
              key={s.id}
              src={s.image}
              srcSet={s.srcset || undefined}
              sizes={s.srcset ? '(max-width: 1280px) 100vw, 1280px' : undefined}
              alt={s.image_alt || s.title}
              width={1672}
              height={941}
              /* فقط اسلاید اول برای LCP زودتر بارگذاری می‌شود */
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : 'low'}
              decoding={i === 0 ? 'sync' : 'async'}
              className={cn(
                'aspect-[16/9] w-full object-cover transition-all duration-[900ms]',
                i === index ? 'scale-100 opacity-100' : 'absolute inset-0 scale-105 opacity-0',
              )}
            />
          ))}

          {/* خط اسکن تکنولوژیک */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="h-24 w-full animate-scan bg-gradient-to-b from-transparent via-neon-500/12 to-transparent" />
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-ink-950/55 to-transparent" />

          {/* کارت شناور آمار — سمت چپ، تا روی متنِ خودِ تصویر نیفتد.
              تا وقتی عددی واقعی نداریم اصلاً نمایش داده نمی‌شود؛ «۰+ پروژه
              موفق» بدتر از نبودنِ کارت است. */}
          {stats && (stats.projects > 0 || stats.technicians > 0 || stats.cities > 0) && (
            <div className="glass absolute bottom-4 left-4 hidden gap-6 rounded-2xl px-6 py-3.5 sm:flex">
              {[
                { v: stats.projects, l: 'پروژه موفق' },
                { v: stats.technicians, l: 'متخصص فعال' },
                { v: stats.cities, l: 'شهر تحت پوشش' },
              ].map((x) => (
                <div key={x.l} className="text-center">
                  <p className="text-lg font-black text-neon-400">
                    {formatNumber(x.v)}
                    <span className="text-xs">+</span>
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-400">{x.l}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ───────────────── متن و دکمه‌ها ───────────────── */}
        <div className="mt-9 grid items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-neon-500/30 bg-neon-500/8 px-3.5 py-1.5 text-[11px] font-bold text-neon-400">
              <Sparkles className="size-3.5" />
              {slide.badge}
            </span>

            <p
              key={slide.id}
              className="mt-5 text-3xl font-black leading-[1.35] text-slate-50 sm:text-4xl lg:text-[2.6rem] lg:leading-[1.3]"
              style={{ animation: 'float .5s ease-out' }}
            >
              {slide.title.split('،').map((part, i, arr) => (
                <span key={i}>
                  {i === arr.length - 1 && arr.length > 1 ? (
                    <span className="text-gradient">{part}</span>
                  ) : (
                    part
                  )}
                  {i < arr.length - 1 && '، '}
                </span>
              ))}
            </p>

            <p className="mt-5 max-w-xl text-[15px] leading-8 text-slate-400">{slide.subtitle}</p>
          </div>

          <div className="lg:col-span-5 lg:pt-10">
            <div className="flex flex-wrap gap-3">
              <Button to={slide.cta.href} size="lg">
                {slide.cta.label}
                <ArrowLeft className="size-4.5" />
              </Button>
              <Button to="/services" variant="outline" size="lg">
                مشاهده خدمات
              </Button>
            </div>

            {/* تضمین‌ها */}
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3">
              {[
                { Icon: ShieldCheck, text: 'متخصصان تاییدشده' },
                { Icon: Timer, text: 'پاسخ در کمتر از ۲۴ ساعت' },
                { Icon: Sparkles, text: 'ضمانت کیفیت کار' },
              ].map(({ Icon, text }) => (
                <span key={text} className="flex items-center gap-2 text-[12px] text-slate-400">
                  <Icon className="size-4 text-lime-glow" />
                  {text}
                </span>
              ))}
            </div>

            {/* کنترل اسلایدر */}
            {count > 1 && (
              <div className="mt-8 flex items-center gap-4">
                <div className="flex gap-1.5">
                  {slides.map((s, i) => (
                    <button
                      key={s.id}
                      onClick={() => setIndex(i)}
                      aria-label={`اسلاید ${i + 1}`}
                      className={cn(
                        'h-1.5 rounded-full transition-all duration-500',
                        i === index
                          ? 'w-8 bg-neon-500 shadow-[0_0_12px_rgba(34,225,255,.8)]'
                          : 'w-1.5 bg-ink-600 hover:bg-ink-500',
                      )}
                    />
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={prev}
                    aria-label="قبلی"
                    className="grid size-9 place-items-center rounded-lg border border-ink-600 text-slate-400 transition hover:border-neon-500/50 hover:text-neon-400"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                  <button
                    onClick={next}
                    aria-label="بعدی"
                    className="grid size-9 place-items-center rounded-lg border border-ink-600 text-slate-400 transition hover:border-neon-500/50 hover:text-neon-400"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

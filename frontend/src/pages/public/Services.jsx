import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { Button, Skeleton } from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { PageHero } from '@/components/layout/PageHero'
import { useApi } from '@/hooks/useApi'
import * as catalog from '@/services/catalogService'
import { formatToman } from '@/lib/utils'
import { Seo, breadcrumbJsonLd, serviceJsonLd } from '@/components/Seo'
import { ROUTE_SEO } from '@/content/routeSeo'

/** نمونه کارهای هر تخصص — در بک‌اند می‌تواند فیلد JSON روی جدول categories باشد */
const SAMPLES = {
  plumbing: ['رفع نشتی لوله و شیرآلات', 'بازکردن گرفتگی فاضلاب', 'نصب و تعویض شیر مخلوط', 'لوله‌کشی آب سرد و گرم'],
  electrical: ['رفع اتصالی و پریدن فیوز', 'نصب و تعمیر تابلو برق', 'سیم‌کشی و کلید و پریز', 'نصب لوستر و روشنایی'],
  hvac: ['شارژ گاز کولر گازی', 'نصب اسپلیت و داکت اسپلیت', 'سرویس کولر آبی', 'رفع صدا و لرزش'],
  boiler: ['رفع ارور پکیج', 'سرویس سالانه و رسوب‌زدایی', 'تعمیر رادیاتور و شوفاژ', 'راه‌اندازی موتورخانه'],
  construction: ['بازسازی سرویس بهداشتی', 'کاشی‌کاری و سرامیک', 'گچ‌کاری و نقاشی', 'نازک‌کاری و تعمیرات جزئی'],
  doors: ['تعمیر قفل و لولا', 'درب اتوماتیک و کرکره', 'تنظیم پنجره دوجداره', 'نصب آیفون تصویری'],
}

export default function Services() {
  const { data: categories, loading } = useApi(() => catalog.listCategories(), [])

  return (
    <>
      <Seo {...ROUTE_SEO['/services']}
        jsonLd={[
          breadcrumbJsonLd([
            { name: 'خانه', url: '/' },
            { name: 'خدمات', url: '/services' },
          ]),
          ...(categories ?? []).map(serviceJsonLd),
        ]}
      />

      <PageHero
        badge="خدمات تاسیساتی"
        title="هر تخصصی که لازم داری، اینجاست"
        description="روی هر دسته کلیک کن، درخواستت را ثبت کن و منتظر پذیرش استادکار بمان. هزینه نهایی را متخصص پس از دیدن جزئیات اعلام می‌کند."
      />

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-2">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64" />)
            : categories?.map((c) => (
                <article
                  key={c.id}
                  id={c.slug}
                  className="panel group relative scroll-mt-24 overflow-hidden p-7 transition-all hover:border-neon-500/35"
                >
                  <span
                    className="pointer-events-none absolute -left-20 -top-20 size-48 rounded-full opacity-[.12] blur-3xl transition-opacity duration-500 group-hover:opacity-25"
                    style={{ background: c.color }}
                  />

                  <div className="flex items-start gap-4">
                    <IconTile name={c.icon} color={c.color} size="lg" />
                    <div className="flex-1">
                      <h2 className="text-lg font-black text-slate-100">{c.name}</h2>
                      <p className="mt-2 text-[13px] leading-7 text-slate-400">{c.description}</p>
                    </div>
                  </div>

                  <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                    {(SAMPLES[c.slug] ?? []).map((s) => (
                      <li key={s} className="flex items-center gap-2 text-[12.5px] text-slate-300">
                        <CheckCircle2 className="size-4 shrink-0 text-lime-glow/80" />
                        {s}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-ink-700/70 pt-5">
                    <span className="text-[12px] text-slate-500">
                      شروع قیمت از{' '}
                      <span className="font-bold text-slate-200">{formatToman(c.base_price)}</span>
                    </span>
                    <Button to={`/panel/requests/new?category=${c.id}`} size="sm">
                      ثبت درخواست
                      <ArrowLeft className="size-3.5" />
                    </Button>
                  </div>
                </article>
              ))}
        </div>
      </section>
    </>
  )
}

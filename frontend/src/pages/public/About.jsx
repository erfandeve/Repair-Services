import { Building2, HeartHandshake, ShieldCheck, Target, Users } from 'lucide-react'
import { Card } from '@/components/ui'
import { PageHero } from '@/components/layout/PageHero'
import { Seo } from '@/components/Seo'
import { ROUTE_SEO } from '@/content/routeSeo'
import { useSettings } from '@/hooks/useSettings'
import { formatNumber } from '@/lib/utils'

const VALUES = [
  {
    icon: ShieldCheck,
    title: 'اعتماد، نه شانس',
    text: 'مدارک هر متخصص پیش از فعال‌سازی حساب توسط تیم ما بررسی می‌شود. استادکار تاییدنشده هیچ درخواستی نمی‌بیند.',
  },
  {
    icon: HeartHandshake,
    title: 'پرداخت امانی',
    text: 'پول مشتری تا تایید اتمام کار نزد پلتفرم می‌ماند؛ نه متخصص نگران وصول است، نه مشتری نگران کیفیت.',
  },
  {
    icon: Target,
    title: 'شفافیت قیمت',
    text: 'مشتری بودجه‌اش را اعلام می‌کند و متخصص مبلغ نهایی را. هیچ هزینه‌ی پنهانی وسط کار اضافه نمی‌شود.',
  },
]

export default function About() {
  const { settings } = useSettings()
  const page = settings?.pages?.about
  const stats = settings?.stats

  return (
    <>
      <Seo {...ROUTE_SEO['/about']}
      />

      <PageHero
        badge="درباره ما"
        title={page?.title ?? 'درباره اوستاپ'}
        description={settings?.tagline}
      />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div>
            {page?.body?.split('\n\n').map((para, i) => (
              <p key={i} className="mb-5 text-[14.5px] leading-9 text-slate-300">
                {para}
              </p>
            ))}
          </div>

          {/* آمار */}
          <div className="grid h-fit grid-cols-2 gap-4">
            {[
              { icon: Building2, v: stats?.projects, l: 'پروژه انجام‌شده', suffix: '+' },
              { icon: Users, v: stats?.technicians, l: 'متخصص فعال', suffix: '+' },
              { icon: Target, v: stats?.cities, l: 'شهر تحت پوشش', suffix: '' },
              { icon: HeartHandshake, v: stats?.satisfaction, l: 'رضایت مشتری', suffix: '٪' },
            ].map(({ icon: Icon, v, l, suffix }) => (
              <Card key={l} className="text-center">
                <Icon className="mx-auto size-5 text-neon-500/70" />
                <p className="mt-3 text-2xl font-black text-gradient">
                  {formatNumber(v ?? 0)}
                  {suffix}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">{l}</p>
              </Card>
            ))}
          </div>
        </div>

        {/* ارزش‌ها */}
        <div className="mt-16 grid gap-5 md:grid-cols-3">
          {VALUES.map((v) => (
            <Card key={v.title} hover>
              <span className="grid size-12 place-items-center rounded-xl border border-neon-500/25 bg-neon-500/8 text-neon-400">
                <v.icon className="size-5.5" />
              </span>
              <h3 className="mt-4 text-[15px] font-bold text-slate-100">{v.title}</h3>
              <p className="mt-2.5 text-[13px] leading-7 text-slate-400">{v.text}</p>
            </Card>
          ))}
        </div>
      </section>
    </>
  )
}

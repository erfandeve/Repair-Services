import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, CheckCircle2, ClipboardList, CreditCard, Wrench } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { Seo, breadcrumbJsonLd, faqJsonLd } from '@/components/Seo'
import { getServiceLanding, SERVICE_LANDINGS } from '@/content/serviceLandings'
import NotFound from './NotFound'

const STEPS = [
  { icon: ClipboardList, title: 'درخواست را ثبت کن', text: 'شرح مشکل، عکس و آدرس — رایگان و بدون پیش‌پرداخت.' },
  { icon: BadgeCheck, title: 'استادکار می‌پذیرد', text: 'نزدیک‌ترین متخصصِ تاییدشده‌ی هم‌تخصص، کار را قبول می‌کند.' },
  { icon: CreditCard, title: 'پرداخت امن', text: 'قیمت پیش از شروع کار مشخص و مبلغ تا تحویل کار امانت است.' },
  { icon: Wrench, title: 'کار انجام می‌شود', text: 'پس از تایید تو، سهم استادکار آزاد می‌شود.' },
]

export default function ServiceLanding() {
  const { slug } = useParams()
  const svc = getServiceLanding(slug)
  if (!svc) return <NotFound />

  const others = SERVICE_LANDINGS.filter((s) => s.slug !== slug)

  return (
    <>
      <Seo
        title={svc.title}
        description={svc.description}
        keywords={svc.keywords}
        jsonLd={[
          breadcrumbJsonLd([
            { name: 'خانه', url: '/' },
            { name: 'خدمات', url: '/services' },
            { name: svc.keyword, url: `/services/${svc.slug}` },
          ]),
          faqJsonLd(svc.faqs),
          {
            '@context': 'https://schema.org',
            '@type': 'Service',
            serviceType: svc.keyword,
            name: svc.h1,
            description: svc.description,
            provider: { '@type': 'Organization', name: 'اوستاپ', url: 'https://ostupp.ir' },
            areaServed: { '@type': 'Country', name: 'ایران' },
          },
        ]}
      />

      <section className="mx-auto max-w-4xl px-4 pb-10 pt-14 sm:px-6 lg:px-8">
        <nav className="mb-6 flex items-center gap-2 text-[12px] text-slate-500">
          <Link to="/" className="transition hover:text-neon-400">خانه</Link>
          <span>›</span>
          <Link to="/services" className="transition hover:text-neon-400">خدمات</Link>
          <span>›</span>
          <span className="text-slate-400">{svc.keyword}</span>
        </nav>

        <Badge tone="neon" className="mb-4">
          <Wrench className="size-3" />
          {svc.keyword}
        </Badge>

        <h1 className="text-2xl font-black leading-[1.7] text-slate-50 sm:text-[30px]">{svc.h1}</h1>
        <p className="mt-5 text-[15px] leading-9 text-slate-400">{svc.intro}</p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button to="/panel/requests/new" size="lg">
            {svc.cta}
            <ArrowLeft className="size-4.5" />
          </Button>
          <Button to="/how-it-works" variant="outline" size="lg">
            چطور کار می‌کند؟
          </Button>
        </div>
      </section>

      {/* نشانه‌ها */}
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="text-xl font-black text-slate-50">{svc.symptoms.heading}</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {svc.symptoms.items.map((it) => (
            <li key={it} className="flex gap-3 rounded-xl border border-ink-700 bg-ink-850/50 p-4 text-[13.5px] leading-7 text-slate-300">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-rose-glow" />
              {it}
            </li>
          ))}
        </ul>
      </section>

      {/* خدمات */}
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="text-xl font-black text-slate-50">{svc.services.heading}</h2>
        <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
          {svc.services.items.map((it) => (
            <li key={it} className="flex items-start gap-2.5 text-[14px] leading-8 text-slate-300">
              <CheckCircle2 className="mt-1.5 size-4 shrink-0 text-lime-glow" />
              {it}
            </li>
          ))}
        </ul>
      </section>

      {/* راهنمای تفصیلی */}
      {svc.sections?.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
          {svc.sections.map((sec) => (
            <div key={sec.h} className="mt-8 first:mt-0">
              <h2 className="text-xl font-black text-slate-50">{sec.h}</h2>
              {sec.p.map((para, i) => (
                <p key={i} className="mt-4 text-[14.5px] leading-9 text-slate-300">
                  {para}
                </p>
              ))}
            </div>
          ))}
        </section>
      )}

      {/* مراحل */}
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="text-xl font-black text-slate-50">مراحل {svc.keyword} در اوستاپ</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <Card key={title} className="relative">
              <span className="absolute left-4 top-4 text-[11px] font-black text-ink-500">
                {(i + 1).toLocaleString('fa-IR')}
              </span>
              <Icon className="size-6 text-neon-400" />
              <h3 className="mt-3 text-[14px] font-bold text-slate-100">{title}</h3>
              <p className="mt-1.5 text-[12.5px] leading-7 text-slate-400">{text}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* پرسش‌ها */}
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="text-xl font-black text-slate-50">سوالات پرتکرار درباره‌ی {svc.keyword}</h2>
        <div className="mt-6 space-y-3">
          {svc.faqs.map((f) => (
            <details key={f.q} className="group rounded-xl border border-ink-700 bg-ink-850/50 p-4">
              <summary className="cursor-pointer list-none text-[14px] font-bold text-slate-200 transition group-open:text-neon-400">
                {f.q}
              </summary>
              <p className="mt-3 text-[13.5px] leading-8 text-slate-400">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA + لینک داخلی به بقیه‌ی خدمات */}
      <section className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 lg:px-8">
        <Card className="text-center">
          <h2 className="text-lg font-black text-slate-100">همین حالا {svc.keyword} را سفارش بده</h2>
          <p className="mx-auto mt-3 max-w-xl text-[13.5px] leading-8 text-slate-400">
            ثبت درخواست در اوستاپ رایگان است و تا وقتی استادکاری کار را نپذیرفته و قیمت نهایی را
            اعلام نکرده، ریالی پرداخت نمی‌کنی.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button to="/panel/requests/new" size="lg">
              {svc.cta}
              <ArrowLeft className="size-4.5" />
            </Button>
          </div>
        </Card>

        <div className="mt-8">
          <h2 className="mb-4 text-[15px] font-bold text-slate-200">خدمات دیگر اوستاپ</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {others.map((o) => (
              <Link
                key={o.slug}
                to={`/services/${o.slug}`}
                className="rounded-xl border border-ink-700 bg-ink-850/50 p-4 transition hover:border-neon-500/40"
              >
                <p className="text-[14px] font-bold text-slate-200">{o.keyword}</p>
                <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-7 text-slate-500">
                  {o.description}
                </p>
              </Link>
            ))}
            <Link
              to="/blog/ostap-chist"
              className="rounded-xl border border-ink-700 bg-ink-850/50 p-4 transition hover:border-neon-500/40"
            >
              <p className="text-[14px] font-bold text-slate-200">اوستاپ چیست؟</p>
              <p className="mt-1.5 text-[12.5px] leading-7 text-slate-500">
                معرفی کامل پلتفرم تعمیر آنلاین تاسیسات
              </p>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

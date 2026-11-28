import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  ClipboardList,
  CreditCard,
  HardHat,
  Quote,
  Star,
  UserCheck,
  Wallet,
  Wrench,
} from 'lucide-react'
import { Hero } from '@/components/home/Hero'
import { ProductSlider } from '@/components/home/ProductSlider'
import { Badge, Button, Rating, Skeleton } from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { useApi } from '@/hooks/useApi'
import { useSettings } from '@/hooks/useSettings'
import * as catalog from '@/services/catalogService'
import { Seo, faqJsonLd, orgJsonLd, websiteJsonLd } from '@/components/Seo'
import { ROUTE_SEO, HOME_BRAND } from '@/content/routeSeo'
import { HOME_FAQS } from '@/content/homeFaqs'
import { ARTICLES } from '@/content/articles'
import { SERVICE_LANDINGS } from '@/content/serviceLandings'
import { formatNumber, formatToman } from '@/lib/utils'

/* مراحل کار پلتفرم — همان workflow واقعی سیستم */
const STEPS = [
  {
    icon: ClipboardList,
    title: 'درخواستت را ثبت کن',
    text: 'نوع خدمت، شرح مشکل، بودجه، تصاویر و آدرس را در یک فرم چندمرحله‌ای وارد کن.',
  },
  {
    icon: UserCheck,
    title: 'متخصص می‌پذیرد',
    text: 'به استادکاران هم‌تخصص و هم‌منطقه اعلان می‌رود؛ اولین نفری که بپذیرد، کار را می‌گیرد.',
  },
  {
    icon: CreditCard,
    title: 'پرداخت امن',
    text: 'پس از پذیرش و اعلام زمان‌بندی، مبلغ را پرداخت می‌کنی و نزد پلتفرم امانت می‌ماند.',
  },
  {
    icon: BadgeCheck,
    title: 'کار انجام و تحویل',
    text: 'متخصص کار را در بازه اعلام‌شده انجام می‌دهد و تو پیشرفت را لحظه‌به‌لحظه می‌بینی.',
  },
]

export default function Home() {
  const { settings } = useSettings()
  const { data: categories, loading: catLoading } = useApi(() => catalog.listCategories(), [])
  const { data: featured, loading: prodLoading } = useApi(() => catalog.listFeaturedProducts(), [])
  const { data: technicians } = useApi(() => catalog.listTopTechnicians(4), [])
  const { data: reviews } = useApi(() => catalog.listLatestReviews(3), [])

  return (
    <>
      <Seo {...ROUTE_SEO['/']}
        jsonLd={[orgJsonLd(settings), websiteJsonLd(), faqJsonLd(HOME_FAQS)]}
      />

      <Hero slides={settings?.hero_slides ?? []} stats={settings?.stats} />

      {/* ─── متن سئو: معرفی برند و کلمه‌ی کلیدی اصلی ─── */}
      <section className="mx-auto max-w-4xl px-4 pt-4 sm:px-6 lg:px-8">
        <h1 className="text-center text-2xl font-black leading-[1.7] text-slate-50 sm:text-[26px]">
          اوستاپ؛ سامانه‌ی <span className="text-gradient">تعمیر آنلاین</span> تاسیسات ساختمان
        </h1>
        <p className="mt-5 text-center text-[14.5px] leading-9 text-slate-400">
          <strong className="text-slate-200">اوستاپ</strong> پلتفرم تعمیر آنلاین تاسیسات ساختمان است
          و مشتری را بدون واسطه به استادکار تاییدشده وصل می‌کند. کافی است درخواست تعمیر خود را در
          اوستاپ ثبت کنید تا نزدیک‌ترین متخصصِ هم‌تخصص و هم‌منطقه آن را بپذیرد. از رفع گرفتگی لوله و
          فنرزنی کفشور گرفته تا نصب و تعمیر آبگرمکن، نصب اسپلیت، تعمیر شیرآلات و نصب لوازم بهداشتی؛
          همه‌ی خدمات تاسیساتی را می‌توانید به‌صورت آنلاین سفارش دهید.
        </p>
        <p className="mt-4 text-center text-[14px] leading-9 text-slate-400">
          در تعمیر آنلاین با اوستاپ، قیمت پیش از شروع کار اعلام و ثبت می‌شود، مدارک استادکاران پیش از
          فعال‌سازی حساب بررسی می‌شود و پرداخت شما تا تحویل کار نزد اوستاپ امانت می‌ماند. ثبت درخواست
          رایگان است و تا وقتی استادکاری کار را نپذیرفته، ریالی پرداخت نمی‌کنید.
        </p>
      </section>

      {/* ───────────────────────── دسته‌بندی خدمات ───────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <Badge tone="neon" className="mb-4">
            <Wrench className="size-3" />
            تخصص‌های ما
          </Badge>
          <h2 className="text-2xl font-black text-slate-100 sm:text-[28px]">
            چه کاری برایت انجام دهیم؟
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-400">
            از یک نشتی کوچک تا بازسازی کامل — برای هر تخصص، استادکار تاییدشده داریم.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {catLoading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44" />)
            : categories?.map((c) => (
                <Link
                  key={c.id}
                  to={`/services#${c.slug}`}
                  className="panel group relative overflow-hidden p-6 transition-all duration-300 hover:-translate-y-1 hover:border-neon-500/40"
                >
                  {/* هاله رنگی دسته */}
                  <span
                    className="pointer-events-none absolute -left-16 -top-16 size-40 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-30"
                    style={{ background: c.color }}
                  />
                  <IconTile name={c.icon} color={c.color} size="lg" />
                  <h3 className="mt-5 text-base font-bold text-slate-100">{c.name}</h3>
                  <p className="mt-2 line-clamp-2 text-[13px] leading-6 text-slate-400">
                    {c.description}
                  </p>
                  <div className="mt-5 flex items-center justify-between border-t border-ink-700/70 pt-4">
                    <span className="text-[11px] text-slate-500">
                      شروع از{' '}
                      <span className="font-bold text-slate-300">{formatToman(c.base_price)}</span>
                    </span>
                    <span className="flex items-center gap-1 text-[12px] font-bold text-neon-400 opacity-0 transition-opacity group-hover:opacity-100">
                      ثبت درخواست
                      <ArrowLeft className="size-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
        </div>
      </section>

      {/* ───────────────────────────── مراحل کار ───────────────────────────── */}
      <section className="relative overflow-hidden border-y border-ink-800 bg-ink-950/50 py-20">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-neon-500/40 to-transparent" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="text-2xl font-black text-slate-100 sm:text-[28px]">
              چطور کار می‌کند؟
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-400">
              چهار قدم ساده، بدون چانه‌زنی و بدون ریسک پرداخت.
            </p>
          </div>

          <div className="relative grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {/* خط اتصال مراحل در دسکتاپ */}
            <div className="pointer-events-none absolute inset-x-12 top-8 hidden h-px bg-gradient-to-l from-ink-700 via-neon-500/30 to-ink-700 lg:block" />

            {STEPS.map((s, i) => (
              <div key={s.title} className="relative text-center">
                <span className="relative z-10 mx-auto grid size-16 place-items-center rounded-2xl border border-neon-500/25 bg-ink-900 text-neon-400 shadow-[0_0_30px_-12px_rgba(34,225,255,.9)]">
                  <s.icon className="size-6.5" />
                  <span className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-lg bg-gradient-to-l from-electric-500 to-neon-500 text-[11px] font-black text-ink-950">
                    {formatNumber(i + 1)}
                  </span>
                </span>
                <h3 className="mt-5 text-[15px] font-bold text-slate-100">{s.title}</h3>
                <p className="mx-auto mt-2.5 max-w-xs text-[13px] leading-7 text-slate-400">
                  {s.text}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex justify-center">
            <Button to="/how-it-works" variant="outline" size="lg">
              جزئیات بیشتر
              <ArrowLeft className="size-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* ─────────────────────── اسلایدر محصولات ویژه ─────────────────────── */}
      <ProductSlider
        products={featured}
        loading={prodLoading}
        title="محصولات ویژه فروشگاه"
        subtitle="ابزار و قطعات اصل، با قیمت مستقیم از تامین‌کننده"
      />

      {/* ──────────────────────── متخصصان برتر ────────────────────────
          تا وقتی هیچ متخصص تاییدشده‌ای ثبت‌نام نکرده، این بخش نمایش داده
          نمی‌شود؛ یک گرید خالی بدتر از نبودنِ بخش است. */}
      {technicians?.length > 0 && (
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-slate-100 sm:text-[28px]">استادکاران برتر</h2>
            <p className="mt-2 text-sm text-slate-400">
              مدارک همه‌ی متخصصان پیش از فعال‌سازی توسط تیم ما بررسی می‌شود.
            </p>
          </div>
          <Button to="/register?role=technician" variant="secondary" size="sm">
            <HardHat className="size-4" />
            استادکاری؟ عضو شو
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(technicians ?? []).map((t) => (
            <div key={t.id} className="panel p-5 text-center transition hover:border-neon-500/30">
              <img
                src={t.avatar}
                alt={t.name}
                className="mx-auto size-16 rounded-2xl border border-ink-600"
              />
              <h3 className="mt-4 text-[14px] font-bold text-slate-100">{t.name}</h3>
              <p className="mt-1 text-[11px] text-slate-500">
                {t.categories.map((c) => c.name).join(' • ')}
              </p>
              <div className="mt-3 flex justify-center">
                <Rating value={t.rating} count={t.reviews_count} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-ink-700/70 pt-4 text-center">
                <div>
                  <p className="text-sm font-black text-neon-400">{formatNumber(t.jobs_done)}</p>
                  <p className="text-[10px] text-slate-500">کار انجام‌شده</p>
                </div>
                <div>
                  <p className="text-sm font-black text-slate-200">
                    {formatNumber(t.experience_years)}
                  </p>
                  <p className="text-[10px] text-slate-500">سال سابقه</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* ───────────────────────────── نظرات ───────────────────────────── */}
      {reviews?.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-black text-slate-100 sm:text-[28px]">مشتریان چه می‌گویند</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {reviews.map((r) => (
              <div key={r.id} className="panel relative p-6">
                <Quote className="absolute left-5 top-5 size-8 text-ink-700" />
                <div className="flex gap-0.5">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="size-4 fill-amber-glow text-amber-glow" />
                  ))}
                </div>
                <p className="mt-4 text-[13px] leading-7 text-slate-300">«{r.comment}»</p>
                <div className="mt-5 flex items-center gap-3 border-t border-ink-700/70 pt-4">
                  <img
                    src={r.customer?.avatar}
                    alt={r.customer?.name}
                    className="size-9 rounded-xl border border-ink-600"
                  />
                  <div>
                    <p className="text-[13px] font-bold text-slate-200">{r.customer?.name}</p>
                    <p className="text-[11px] text-slate-500">
                      خدمت: {r.technician?.name}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ─── پرسش‌های متداول (FAQ schema برای نتایج غنی گوگل) ─── */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-center text-2xl font-black text-slate-100">
          سوال‌های پرتکرار درباره‌ی تعمیر آنلاین
        </h2>
        <div className="space-y-3">
          {HOME_FAQS.map((f) => (
            <details key={f.q} className="panel group cursor-pointer p-5">
              <summary className="list-none text-[14px] font-bold text-slate-200 marker:hidden">
                {f.q}
              </summary>
              <p className="mt-4 border-t border-ink-700/70 pt-4 text-[13.5px] leading-8 text-slate-400">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* ─── بخش برند: تقویت «اوستاپ» برای جست‌وجوی نام برند ─── */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-center text-xl font-black text-slate-100 sm:text-2xl">
          {HOME_BRAND.heading}
        </h2>
        {HOME_BRAND.paragraphs.map((p, i) => (
          <p key={i} className="mt-5 text-[14.5px] leading-9 text-slate-400">
            {p}
          </p>
        ))}
        <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
          {HOME_BRAND.bullets.map((b) => (
            <li key={b} className="flex items-start gap-2.5 text-[13.5px] leading-8 text-slate-300">
              <BadgeCheck className="mt-1.5 size-4 shrink-0 text-lime-glow" />
              {b}
            </li>
          ))}
        </ul>
        <div className="mt-7 text-center">
          <Button to="/blog/ostap-chist" variant="outline">
            معرفی کامل اوستاپ
            <ArrowLeft className="size-4" />
          </Button>
        </div>
      </section>

      {/* ─── خدمات پرجست‌وجو: لینک داخلی به صفحات فرود ─── */}
      <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
        <h2 className="mb-5 text-center text-xl font-black text-slate-100">
          پرجست‌وجوترین خدمات اوستاپ
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {SERVICE_LANDINGS.map((v) => (
            <Link
              key={v.slug}
              to={`/services/${v.slug}`}
              className="panel p-5 transition hover:border-neon-500/40"
            >
              <Badge tone="neon">
                <Wrench className="size-3" />
                {v.keyword}
              </Badge>
              <h3 className="mt-3 text-[14px] font-bold leading-7 text-slate-100">{v.h1}</h3>
              <p className="mt-2 line-clamp-2 text-[12.5px] leading-6 text-slate-400">
                {v.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* ─── مقالات آموزشی (لینک داخلی برای سئو) ─── */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-slate-100">راهنماهای آموزشی</h2>
            <p className="mt-2 text-sm text-slate-400">
              پیش از ثبت درخواست، این راهنماها را بخوانید.
            </p>
          </div>
          <Link
            to="/blog"
            className="flex items-center gap-1.5 text-[13px] font-semibold text-neon-400 hover:underline"
          >
            همه مقالات
            <ArrowLeft className="size-4" />
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {ARTICLES.slice(0, 3).map((a) => (
            <Link key={a.slug} to={`/blog/${a.slug}`} className="panel p-5 transition hover:border-neon-500/40">
              <Badge tone="neon">{a.category}</Badge>
              <h3 className="mt-3 text-[14px] font-bold leading-7 text-slate-100">{a.title}</h3>
              <p className="mt-2 line-clamp-2 text-[12.5px] leading-6 text-slate-400">{a.excerpt}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ────────────────────────────── CTA ────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="panel relative overflow-hidden px-6 py-14 text-center sm:px-12">
          <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-electric-500/20 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 size-72 rounded-full bg-neon-500/15 blur-[100px]" />

          <span className="mx-auto grid size-14 place-items-center rounded-2xl border border-neon-500/30 bg-neon-500/10 text-neon-400 shadow-[0_0_36px_-12px_rgba(34,225,255,1)]">
            <Wallet className="size-6" />
          </span>
          <h2 className="mt-6 text-2xl font-black text-slate-50 sm:text-3xl">
            مشکل تاسیساتی‌ات را <span className="text-gradient">همین حالا</span> ثبت کن
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-slate-400">
            ثبت درخواست رایگان است. تا وقتی متخصصی کار را نپذیرفته و زمان‌بندی نداده، ریالی پرداخت
            نمی‌کنی.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button to="/panel/requests/new" size="lg">
              ثبت درخواست تعمیر
              <ArrowLeft className="size-4.5" />
            </Button>
            <Button to="/contact" variant="secondary" size="lg">
              مشاوره تلفنی
            </Button>
          </div>
        </div>
      </section>
    </>
  )
}

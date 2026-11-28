import { Link } from 'react-router-dom'
import { Clock, Mail, MapPin, MessageCircle, Phone, PhoneCall, Send, ShieldCheck } from 'lucide-react'
import { AparatIcon, InstagramIcon, LinkedinIcon, YoutubeIcon } from '@/components/ui/BrandIcons'
import { Logo } from '@/components/layout/Logo'
import { useSettings } from '@/hooks/useSettings'

const QUICK = [
  { to: '/services', label: 'خدمات تاسیساتی' },
  { to: '/services/tamir-abgarmkan', label: 'تعمیر آبگرمکن' },
  { to: '/services/tamir-split', label: 'تعمیر اسپلیت' },
  { to: '/services/tamir-online-manzel', label: 'تعمیر آنلاین منزل' },
  { to: '/shop', label: 'فروشگاه محصولات' },
  { to: '/how-it-works', label: 'چطور کار می‌کند؟' },
  { to: '/blog', label: 'مجله آموزشی' },
  { to: '/about', label: 'درباره ما' },
  { to: '/terms', label: 'قوانین و مقررات' },
]

const FOR_TECH = [
  { to: '/register?role=technician', label: 'ثبت‌نام متخصص' },
  { to: '/login', label: 'ورود متخصص' },
  { to: '/how-it-works#technician', label: 'راهنمای استادکاران' },
  { to: '/contact', label: 'پشتیبانی' },
]

export function Footer() {
  const { settings } = useSettings()
  const s = settings ?? {}
  const socials = s.socials ?? {}

  return (
    <footer className="relative mt-24 border-t border-ink-700/80 bg-ink-950/70">
      {/* نوار خطر صنعتی بالای فوتر */}
      <div className="hazard-stripes h-1 w-full opacity-60" />

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* برند */}
        <div className="lg:col-span-4">
          {/* در فوتر جا هست، پس لوگوی کامل (نشان + «اوستاپ») نمایش داده می‌شود */}
          <Logo variant="full" />

          <p className="mt-5 max-w-sm text-[13px] leading-7 text-slate-400">
            پلتفرم واسط میان مشتریان و استادکاران تاسیساتی تاییدشده. درخواستت را ثبت کن، متخصص
            نزدیک تو آن را می‌پذیرد و پرداخت تو تا پایان کار نزد ما امانت می‌ماند.
          </p>

          {/*
            نماد اعتماد الکترونیکی (اینماد) — عیناً همان کدی که اینماد می‌دهد.

            اینماد صریحاً گفته هیچ attribute اضافه‌ای نباید به لینک اضافه شود؛
            مخصوصاً rel="noreferrer" یا noopener، چون هدر Referer را حذف می‌کنند
            و اعتبارسنجی‌شان شکست می‌خورد. پس فقط referrerPolicy و code می‌مانند.

            نماد همیشه نمایش داده می‌شود (بدون منطق مخفی‌سازی)، چون اینماد
            بررسی می‌کند که لوگو واقعاً روی صفحه باشد.
          */}
          <div className="mt-6 flex items-center gap-3">
            <a
              referrerPolicy="origin"
              target="_blank"
              href="https://trustseal.enamad.ir/?id=8155085&Code=MZ6GGoHdrbrNaoWrGj0H7yfiimHHDiC1"
              className="inline-block rounded-xl bg-white p-1.5"
            >
              <img
                referrerPolicy="origin"
                src="https://trustseal.enamad.ir/logo.aspx?id=8155085&Code=MZ6GGoHdrbrNaoWrGj0H7yfiimHHDiC1"
                alt=""
                style={{ cursor: 'pointer' }}
                code="MZ6GGoHdrbrNaoWrGj0H7yfiimHHDiC1"
                className="block h-[90px] w-[90px] object-contain"
              />
            </a>

            <span className="inline-flex items-center gap-2 rounded-xl border border-lime-glow/25 bg-lime-glow/8 px-3 py-2 text-[11px] font-semibold text-lime-glow">
              <ShieldCheck className="size-4" />
              پرداخت امن
            </span>
          </div>
        </div>

        {/* لینک‌های سریع */}
        <div className="lg:col-span-2">
          <h4 className="mb-4 text-[13px] font-bold text-slate-200">دسترسی سریع</h4>
          <ul className="space-y-2.5">
            {QUICK.map((l) => (
              <li key={l.to}>
                <Link
                  to={l.to}
                  className="text-[13px] text-slate-400 transition hover:text-neon-400"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* استادکاران */}
        <div className="lg:col-span-2">
          <h4 className="mb-4 text-[13px] font-bold text-slate-200">استادکاران</h4>
          <ul className="space-y-2.5">
            {FOR_TECH.map((l) => (
              <li key={l.label}>
                <Link
                  to={l.to}
                  className="text-[13px] text-slate-400 transition hover:text-neon-400"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* تماس */}
        <div className="lg:col-span-4">
          <h4 className="mb-4 text-[13px] font-bold text-slate-200">تماس با ما</h4>
          <ul className="space-y-3.5 text-[13px] text-slate-400">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-neon-500/70" />
              <span className="leading-6">
                {s.address}
                {s.postal_code && (
                  <span className="mt-1 block text-[12px] text-slate-500">
                    کد پستی: <span dir="ltr">{s.postal_code}</span>
                  </span>
                )}
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="size-4 shrink-0 text-neon-500/70" />
              <a href={`tel:${s.phone}`} dir="ltr" className="transition hover:text-neon-400">
                {s.phone}
              </a>
            </li>
            {s.landline && (
              <li className="flex items-center gap-2.5">
                <PhoneCall className="size-4 shrink-0 text-neon-500/70" />
                <a href={`tel:${s.landline}`} dir="ltr" className="transition hover:text-neon-400">
                  {s.landline}
                </a>
              </li>
            )}
            <li className="flex items-center gap-2.5">
              <Mail className="size-4 shrink-0 text-neon-500/70" />
              <a href={`mailto:${s.email}`} className="transition hover:text-neon-400">
                {s.email}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 size-4 shrink-0 text-neon-500/70" />
              <span className="leading-6">{s.working_hours}</span>
            </li>
          </ul>

          <div className="mt-6 flex gap-2.5">
            {[
              { href: socials.youtube, Icon: YoutubeIcon, label: 'یوتیوب اوستاپ' },
              { href: socials.aparat, Icon: AparatIcon, label: 'آپارات اوستاپ' },
              { href: socials.instagram, Icon: InstagramIcon, label: 'اینستاگرام اوستاپ' },
              { href: socials.telegram, Icon: Send, label: 'تلگرام اوستاپ' },
              { href: socials.whatsapp, Icon: MessageCircle, label: 'واتساپ اوستاپ' },
              { href: socials.linkedin, Icon: LinkedinIcon, label: 'لینکدین اوستاپ' },
            ]
              .filter((x) => x.href)
              .map(({ href, Icon, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="grid size-10 place-items-center rounded-xl border border-ink-600 bg-ink-850/60 text-slate-400 transition-all hover:border-neon-500/50 hover:text-neon-400 hover:shadow-[0_0_20px_-8px_rgba(34,225,255,.9)]"
                >
                  <Icon className="size-4" />
                </a>
              ))}
          </div>
        </div>
      </div>

      <div className="border-t border-ink-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 sm:flex-row sm:px-6 lg:px-8">
          <p className="text-[12px] text-slate-500">
            © ۱۴۰۵ {s.site_name ?? 'اوستاپ'} — تمامی حقوق محفوظ است.
          </p>
          <p className="text-[12px] text-slate-600">
            ساخته‌شده با React و Laravel
          </p>
        </div>
      </div>
    </footer>
  )
}

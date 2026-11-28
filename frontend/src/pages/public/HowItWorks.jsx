import {
  BadgeCheck,
  Bell,
  CalendarClock,
  ClipboardList,
  CreditCard,
  HandCoins,
  MessageSquare,
  Star,
  UserCheck,
  Wallet,
} from 'lucide-react'
import { Button, Card } from '@/components/ui'
import { PageHero } from '@/components/layout/PageHero'
import { Seo } from '@/components/Seo'
import { ROUTE_SEO } from '@/content/routeSeo'
import { formatNumber } from '@/lib/utils'

const CUSTOMER_STEPS = [
  {
    icon: ClipboardList,
    title: 'ثبت درخواست',
    text: 'در یک فرم چندمرحله‌ای، نوع خدمت، شرح مشکل، حداکثر بودجه، تصاویر محل و آدرس دقیق (همراه انتخاب روی نقشه) را وارد می‌کنی.',
  },
  {
    icon: Bell,
    title: 'اعلان به متخصصان',
    text: 'سیستم درخواست را فقط به استادکارانی نشان می‌دهد که تخصص و منطقه‌شان با درخواست تو می‌خواند.',
  },
  {
    icon: UserCheck,
    title: 'پذیرش توسط اولین متخصص',
    text: 'اولین کسی که بپذیرد، مالک درخواست می‌شود و درخواست بلافاصله از دید بقیه خارج می‌شود. مبلغ نهایی و زمان‌بندی را همان‌جا اعلام می‌کند.',
  },
  {
    icon: CreditCard,
    title: 'پرداخت امن',
    text: 'در پنل خودت متخصص را می‌بینی، مبلغ نهایی را تایید و پرداخت می‌کنی. پول تا پایان کار نزد پلتفرم امانت می‌ماند.',
  },
  {
    icon: CalendarClock,
    title: 'انجام کار',
    text: 'متخصص کار را در بازه زمانی اعلام‌شده انجام می‌دهد و درصد پیشرفت را به‌روز می‌کند؛ تو همه را زنده می‌بینی.',
  },
  {
    icon: Star,
    title: 'تحویل و امتیاز',
    text: 'پس از تکمیل کار، به متخصص امتیاز و نظر می‌دهی. امتیاز تو روی رتبه او در پلتفرم اثر مستقیم دارد.',
  },
]

const TECH_STEPS = [
  {
    icon: BadgeCheck,
    title: 'ثبت‌نام و تایید مدارک',
    text: 'تخصص‌ها، سابقه، شهرهای تحت پوشش و مدارک فنی‌ات را ثبت می‌کنی. تیم ما مدارک را بررسی و حساب را فعال می‌کند.',
  },
  {
    icon: Bell,
    title: 'دریافت اعلان درخواست‌ها',
    text: 'به‌محض ثبت درخواست مرتبط با تخصص و منطقه‌ات، اعلان می‌گیری و می‌توانی جزئیات و تصاویر را ببینی.',
  },
  {
    icon: HandCoins,
    title: 'پذیرش و اعلام قیمت',
    text: 'کار را می‌پذیری، مبلغ نهایی و تعداد روز لازم را اعلام می‌کنی. رقابت با بقیه فقط بر سر سرعت پذیرش است.',
  },
  {
    icon: Wallet,
    title: 'تسویه پس از تکمیل',
    text: 'پس از تایید پرداخت مشتری کار را شروع می‌کنی و با تکمیل آن، سهم تو (پس از کسر کمیسیون پلتفرم) به موجودی‌ات اضافه می‌شود.',
  },
]

export default function HowItWorks() {
  return (
    <>
      <Seo {...ROUTE_SEO['/how-it-works']}
      />

      <PageHero
        badge="راهنمای پلتفرم"
        title="چطور کار می‌کند؟"
        description="یک مسیر شفاف از ثبت درخواست تا تحویل کار — بدون چانه‌زنی، بدون واسطه، بدون ریسک پرداخت."
      />

      {/* مسیر مشتری */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="mb-2 text-xl font-black text-slate-100">اگر مشتری هستی</h2>
        <p className="mb-10 text-sm text-slate-400">شش قدم از مشکل تا تعمیر.</p>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {CUSTOMER_STEPS.map((s, i) => (
            <Card key={s.title} hover className="relative">
              <span className="absolute left-5 top-5 text-4xl font-black text-ink-700/70">
                {formatNumber(i + 1)}
              </span>
              <span className="grid size-12 place-items-center rounded-xl border border-neon-500/25 bg-neon-500/8 text-neon-400">
                <s.icon className="size-5.5" />
              </span>
              <h3 className="mt-4 text-[15px] font-bold text-slate-100">{s.title}</h3>
              <p className="mt-2.5 text-[13px] leading-7 text-slate-400">{s.text}</p>
            </Card>
          ))}
        </div>

        <div className="mt-8">
          <Button to="/panel/requests/new" size="lg">
            ثبت اولین درخواست
          </Button>
        </div>
      </section>

      {/* مسیر متخصص */}
      <section
        id="technician"
        className="scroll-mt-24 border-y border-ink-800 bg-ink-950/50 py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-2 text-xl font-black text-slate-100">اگر استادکار هستی</h2>
          <p className="mb-10 text-sm text-slate-400">
            کارِ نزدیک خودت را بگیر، بدون هزینه‌ی جذب مشتری.
          </p>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TECH_STEPS.map((s, i) => (
              <Card key={s.title} hover>
                <span className="grid size-12 place-items-center rounded-xl border border-amber-glow/25 bg-amber-glow/8 text-amber-glow">
                  <s.icon className="size-5.5" />
                </span>
                <h3 className="mt-4 text-[15px] font-bold text-slate-100">
                  <span className="ml-1.5 text-amber-glow/70">{formatNumber(i + 1)}.</span>
                  {s.title}
                </h3>
                <p className="mt-2.5 text-[13px] leading-7 text-slate-400">{s.text}</p>
              </Card>
            ))}
          </div>

          <div className="mt-8">
            <Button to="/register?role=technician" variant="amber" size="lg">
              ثبت‌نام به‌عنوان متخصص
            </Button>
          </div>
        </div>
      </section>

      {/* سوالات متداول */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-center text-xl font-black text-slate-100">سوالات پرتکرار</h2>
        <div className="space-y-3">
          {[
            {
              q: 'ثبت درخواست هزینه دارد؟',
              a: 'خیر. ثبت درخواست کاملاً رایگان است و تا وقتی متخصصی آن را نپذیرفته و مبلغ نهایی را اعلام نکرده، هیچ پرداختی انجام نمی‌دهی.',
            },
            {
              q: 'اگر متخصص کار را ناقص انجام دهد چه می‌شود؟',
              a: 'مبلغ پرداختی تا تایید اتمام کار نزد پلتفرم امانت می‌ماند. در صورت اختلاف، از طریق تیکت پشتیبانی موضوع بررسی و طبق رویه بازگشت وجه اقدام می‌شود.',
            },
            {
              q: 'چرا فقط یک متخصص می‌تواند درخواست را بپذیرد؟',
              a: 'تا از سردرگمی و چانه‌زنی جلوگیری شود. اولین متخصصِ واجد شرایط که بپذیرد، مالک کار می‌شود و درخواست بلافاصله برای بقیه بسته می‌شود.',
            },
            {
              q: 'کمیسیون پلتفرم چقدر است؟',
              a: 'ده درصد از مبلغ هر پروژه به‌عنوان کارمزد پلتفرم کسر می‌شود و مابقی به موجودی متخصص واریز می‌گردد.',
            },
          ].map((f) => (
            <details
              key={f.q}
              className="panel group cursor-pointer p-5 transition hover:border-neon-500/25"
            >
              <summary className="flex list-none items-center justify-between gap-4 text-[14px] font-bold text-slate-200 marker:hidden">
                {f.q}
                <MessageSquare className="size-4 shrink-0 text-neon-500/60 transition group-open:rotate-12" />
              </summary>
              <p className="mt-4 border-t border-ink-700/70 pt-4 text-[13px] leading-7 text-slate-400">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}

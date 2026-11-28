import { Link, Outlet } from 'react-router-dom'
import { ShieldCheck, Sparkles } from 'lucide-react'
import { Logo } from '@/components/layout/Logo'

/** قاب مشترک صفحات ورود/ثبت‌نام — ستون راست فرم، ستون چپ برندینگ */
export function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.15fr_1fr]">
      {/* فرم */}
      <div className="flex flex-col px-5 py-8 sm:px-10">
        <Logo size={42} className="self-start" />

        <div className="flex flex-1 justify-center py-10">
          <div className="flex w-full flex-col justify-center">
            <Outlet />
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-600">
          © ۱۴۰۵ اوستاپ — استفاده از سرویس به‌معنی پذیرش{' '}
          <Link to="/terms" className="text-slate-500 underline-offset-4 hover:underline">
            قوانین
          </Link>{' '}
          است.
        </p>
      </div>

      {/* برندینگ */}
      <aside className="relative hidden overflow-hidden border-r border-ink-800 bg-ink-950/60 lg:sticky lg:top-0 lg:block lg:h-screen">
        <div className="pointer-events-none absolute -right-24 top-10 size-[30rem] rounded-full bg-electric-500/15 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-0 -left-20 size-[26rem] rounded-full bg-neon-500/12 blur-[110px]" />

        <div className="relative flex h-full flex-col justify-center px-14">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-neon-500/30 bg-neon-500/8 px-3.5 py-1.5 text-[11px] font-bold text-neon-400">
            <Sparkles className="size-3.5" />
            پلتفرم خدمات تاسیساتی
          </span>

          <h2 className="mt-7 text-3xl font-black leading-[1.5] text-slate-50">
            استادکار قابل‌اعتماد،
            <br />
            <span className="text-gradient">فاصله‌اش با تو یک درخواست است.</span>
          </h2>

          <p className="mt-5 max-w-md text-[14px] leading-8 text-slate-400">
            درخواستت را ثبت کن، اولین متخصص تاییدشده‌ای که آن را بپذیرد کار را تحویل می‌گیرد و
            پرداخت تو تا پایان کار نزد ما امانت می‌ماند.
          </p>

          <ul className="mt-10 space-y-4">
            {[
              'احراز هویت و تایید مدارک همه‌ی متخصصان',
              'پرداخت امانی و ضمانت بازگشت وجه',
              'مشاهده لحظه‌ای پیشرفت کار در پنل',
            ].map((t) => (
              <li key={t} className="flex items-center gap-3 text-[13.5px] text-slate-300">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-lime-glow/25 bg-lime-glow/8 text-lime-glow">
                  <ShieldCheck className="size-4" />
                </span>
                {t}
              </li>
            ))}
          </ul>

          {/* شبکه بلوپرینت */}
          <div
            className="pointer-events-none absolute inset-0 -z-10 opacity-[.35]"
            style={{
              backgroundImage:
                'linear-gradient(to left, rgba(34,225,255,.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,225,255,.05) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
        </div>
      </aside>
    </div>
  )
}

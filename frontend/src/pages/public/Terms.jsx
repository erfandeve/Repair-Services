import { PageHero } from '@/components/layout/PageHero'
import { Seo } from '@/components/Seo'
import { ROUTE_SEO } from '@/content/routeSeo'
import { useSettings } from '@/hooks/useSettings'

export default function Terms() {
  const { settings } = useSettings()
  const page = settings?.pages?.terms

  return (
    <>
      <Seo {...ROUTE_SEO['/terms']}
      />

      <PageHero badge="قوانین" title={page?.title ?? 'قوانین و مقررات'} />
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="panel p-8">
          <p className="text-[14.5px] leading-9 text-slate-300">{page?.body}</p>

          <ol className="mt-8 space-y-4 border-t border-ink-700 pt-8">
            {[
              'ثبت درخواست رایگان است و هیچ هزینه‌ای پیش از پذیرش متخصص دریافت نمی‌شود.',
              'هر درخواست تنها توسط یک متخصص قابل پذیرش است و پس از پذیرش برای سایرین بسته می‌شود.',
              'مبلغ پرداختی مشتری تا تایید اتمام کار نزد پلتفرم امانت نگهداری می‌شود.',
              'کمیسیون پلتفرم ۱۰٪ از مبلغ هر پروژه است که از سهم متخصص کسر می‌گردد.',
              'مسئولیت صحت مدارک ارائه‌شده توسط متخصص بر عهده‌ی خود اوست؛ پلتفرم مدارک را بررسی و تایید می‌کند.',
              'در صورت بروز اختلاف، رسیدگی از طریق سامانه تیکتینگ انجام می‌شود.',
            ].map((rule, i) => (
              <li key={i} className="flex gap-3 text-[13.5px] leading-8 text-slate-400">
                <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-neon-500/10 text-[11px] font-black text-neon-400">
                  {(i + 1).toLocaleString('fa-IR')}
                </span>
                {rule}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  )
}

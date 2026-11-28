import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Clock, Hash, Mail, MapPin, Phone, PhoneCall, Send } from 'lucide-react'
import { Button, Card, Input, Textarea } from '@/components/ui'
import { PageHero } from '@/components/layout/PageHero'
import { Seo } from '@/components/Seo'
import { ROUTE_SEO } from '@/content/routeSeo'
import { useSettings } from '@/hooks/useSettings'
import { useAction } from '@/hooks/useApi'
import * as catalog from '@/services/catalogService'
import { toast } from '@/store/toastStore'
import { isValidIranMobile } from '@/lib/utils'

const schema = z.object({
  name: z.string().min(3, 'نام را کامل وارد کنید.'),
  phone: z.string().refine(isValidIranMobile, 'شماره موبایل معتبر نیست.'),
  email: z.string().email('ایمیل معتبر نیست.').optional().or(z.literal('')),
  subject: z.string().min(3, 'موضوع را وارد کنید.'),
  message: z.string().min(10, 'پیام باید حداقل ۱۰ کاراکتر باشد.'),
})

export default function Contact() {
  const { settings } = useSettings()
  const s = settings ?? {}

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) })

  const { run, loading } = useAction(catalog.submitContactForm)

  const onSubmit = async (values) => {
    try {
      const res = await run(values)
      toast.success(res.message)
      reset()
    } catch (err) {
      toast.error(err.message ?? 'ارسال پیام ناموفق بود.')
    }
  }

  return (
    <>
      <Seo {...ROUTE_SEO['/contact']}
      />

      <PageHero
        badge="تماس با ما"
        title={s.pages?.contact?.title ?? 'تماس با ما'}
        description={s.pages?.contact?.body}
      />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
          {/* اطلاعات تماس */}
          <div className="space-y-4">
            {[
              { Icon: Phone, title: 'موبایل پشتیبانی', value: s.phone, href: `tel:${s.phone}`, ltr: true },
              s.landline && {
                Icon: PhoneCall,
                title: 'تلفن ثابت',
                value: s.landline,
                href: `tel:${s.landline}`,
                ltr: true,
              },
              { Icon: Mail, title: 'ایمیل', value: s.email, href: `mailto:${s.email}`, ltr: true },
              { Icon: MapPin, title: 'نشانی دفتر', value: s.address },
              s.postal_code && { Icon: Hash, title: 'کد پستی', value: s.postal_code, ltr: true },
              { Icon: Clock, title: 'ساعات کاری', value: s.working_hours },
            ]
              .filter(Boolean)
              .map(({ Icon, title, value, href, ltr }) => (
              <Card key={title} className="flex items-start gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-neon-500/25 bg-neon-500/8 text-neon-400">
                  <Icon className="size-5" />
                </span>
                <div className="pt-0.5">
                  <p className="text-[12px] text-slate-500">{title}</p>
                  {href ? (
                    <a
                      href={href}
                      dir={ltr ? 'ltr' : undefined}
                      className="mt-1 block text-[13.5px] font-semibold leading-7 text-slate-200 transition hover:text-neon-400 ltr:text-left"
                    >
                      {value}
                    </a>
                  ) : (
                    <p
                      dir={ltr ? 'ltr' : undefined}
                      className="mt-1 text-[13.5px] font-semibold leading-7 text-slate-200 ltr:text-left"
                    >
                      {value}
                    </p>
                  )}
                </div>
                </Card>
              ))}

            <Card className="border-amber-glow/25 bg-amber-glow/5">
              <p className="text-[13px] font-bold text-amber-glow">خط اضطراری ۲۴ ساعته</p>
              <p className="mt-2 text-[12.5px] leading-7 text-slate-400">
                نشت گاز، برق‌گرفتگی یا ترکیدگی لوله؟ بدون ثبت درخواست، مستقیم تماس بگیرید:
              </p>
              <a
                href={`tel:${s.support_phone}`}
                className="mt-3 block text-lg font-black text-amber-glow"
              >
                {s.support_phone}
              </a>
            </Card>
          </div>

          {/* فرم */}
          <Card>
            <h2 className="text-base font-bold text-slate-100">پیام بگذارید</h2>
            <p className="mt-1.5 text-[12.5px] text-slate-500">
              کارشناسان ما در اولین فرصت کاری با شما تماس می‌گیرند.
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="نام و نام خانوادگی"
                  required
                  placeholder="مثلاً سارا محمدی"
                  error={errors.name?.message}
                  {...register('name')}
                />
                <Input
                  label="شماره موبایل"
                  required
                  inputMode="numeric"
                  placeholder="09123456789"
                  dir="ltr"
                  className="text-left"
                  error={errors.phone?.message}
                  {...register('phone')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="ایمیل (اختیاری)"
                  type="email"
                  dir="ltr"
                  className="text-left"
                  placeholder="you@example.com"
                  error={errors.email?.message}
                  {...register('email')}
                />
                <Input
                  label="موضوع"
                  required
                  placeholder="مثلاً همکاری، شکایت، سوال"
                  error={errors.subject?.message}
                  {...register('subject')}
                />
              </div>

              <Textarea
                label="متن پیام"
                required
                rows={6}
                placeholder="پیام خود را بنویسید…"
                error={errors.message?.message}
                {...register('message')}
              />

              <Button type="submit" size="lg" loading={loading} className="w-full">
                <Send className="size-4.5" />
                ارسال پیام
              </Button>
            </form>
          </Card>
        </div>
      </section>
    </>
  )
}

import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, CreditCard, Lock, ShieldCheck, XCircle } from 'lucide-react'
import { Badge, Button, Card, Input, PageLoader } from '@/components/ui'
import { useApi, useAction } from '@/hooks/useApi'
import * as paymentService from '@/services/paymentService'
import { toast } from '@/store/toastStore'
import { formatToman } from '@/lib/utils'
import { PAYMENT_TYPE, PAYMENT_TYPE_META } from '@/lib/constants'
import NotFound from '@/pages/public/NotFound'
import { FetchError, isMissing } from '@/components/ui/FetchError'

/**
 * درگاه پرداخت شبیه‌سازی‌شده — برای هزینه‌ی کار، هزینه‌ی اضافه و کمیسیون.
 * برای اتصال زرین‌پال، این صفحه با redirect به درگاه واقعی جایگزین می‌شود و
 * تنها verifyPayment روی callback باقی می‌ماند.
 */
export default function Payment() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: payment, loading, error } = useApi(() => paymentService.getPayment(id), [id])
  const [result, setResult] = useState(null)
  const [card, setCard] = useState('')
  const verify = useAction(paymentService.verifyPayment)

  if (loading) return <PageLoader label="اتصال به درگاه پرداخت…" />
  // ۴۰۴/۴۰۳ یعنی واقعاً وجود ندارد؛ خطای شبکه یا timeout فقط یعنی الان نشد
  if (error && isMissing(error)) return <NotFound />
  if (error) return <FetchError error={error} onRetry={() => window.location.reload()} />
  if (!payment) return <NotFound />

  const typeMeta = PAYMENT_TYPE_META[payment.type] ?? { label: 'پرداخت' }
  const isCommission = payment.type === PAYMENT_TYPE.COMMISSION
  const backTo = isCommission
    ? '/tech/wallet'
    : payment.request_id
      ? `/panel/requests/${payment.request_id}`
      : '/panel'

  const finish = async (success) => {
    try {
      const res = await verify.run(payment.id, {
        success,
        card_mask: card ? `${card.slice(0, 4)}-****-****-${card.slice(-4)}` : undefined,
      })
      setResult(res)
      if (success) toast.success('پرداخت با موفقیت انجام شد.')
      else toast.error('تراکنش ناموفق بود.')
    } catch (err) {
      toast.error(err.message ?? 'خطا در تایید تراکنش.')
    }
  }

  /* ── نتیجه تراکنش ── */
  if (result) {
    const ok = result.status === 'success'
    return (
      <div className="mx-auto max-w-lg py-10">
        <Card className="p-8 text-center">
          <span
            className={`mx-auto grid size-16 place-items-center rounded-2xl border ${
              ok
                ? 'border-lime-glow/30 bg-lime-glow/10 text-lime-glow shadow-[0_0_36px_-12px_rgba(53,208,127,1)]'
                : 'border-rose-glow/30 bg-rose-glow/10 text-rose-glow'
            }`}
          >
            {ok ? <CheckCircle2 className="size-8" /> : <XCircle className="size-8" />}
          </span>

          <h1 className="mt-6 text-xl font-black text-slate-50">
            {ok ? 'پرداخت موفق بود' : 'پرداخت ناموفق'}
          </h1>
          <p className="mt-2.5 text-[13px] leading-7 text-slate-400">
            {ok
              ? isCommission
                ? 'بدهی کمیسیون شما تسویه شد. اکنون می‌توانید کار جدید بپذیرید.'
                : payment.type === PAYMENT_TYPE.PAYMENT
                  ? 'هزینه پرداخت شد و تا تحویل کار نزد اوستاپ امانت می‌ماند.'
                  : 'پرداخت ثبت شد و به استادکار اطلاع داده شد.'
              : 'مبلغی از حساب تو کسر نشد. می‌توانی دوباره تلاش کنی.'}
          </p>

          <div className="mt-7 space-y-3 rounded-xl border border-ink-700 bg-ink-850/60 p-5 text-right">
            {[
              { label: 'نوع', value: typeMeta.label },
              { label: 'مبلغ', value: formatToman(result.amount) },
              { label: 'کد پیگیری', value: result.ref_code, mono: true },
              { label: 'کارت', value: result.card_mask ?? '—', mono: true },
              result.request && { label: 'درخواست', value: result.request.title },
            ]
              .filter(Boolean)
              .map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-4 border-b border-ink-800 pb-3 last:border-0 last:pb-0"
                >
                  <span className="text-[12px] text-slate-500">{row.label}</span>
                  <span
                    dir={row.mono ? 'ltr' : undefined}
                    className={`text-[12.5px] font-bold text-slate-200 ${row.mono ? 'font-mono' : ''}`}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
          </div>

          <div className="mt-7 flex gap-3">
            <Button to={backTo} className="flex-1" variant={ok ? 'primary' : 'secondary'}>
              بازگشت
            </Button>
            {!ok && (
              <Button onClick={() => navigate(0)} variant="primary" className="flex-1">
                تلاش مجدد
              </Button>
            )}
          </div>
        </Card>
      </div>
    )
  }

  /* ── صفحه درگاه ── */
  return (
    <div className="mx-auto max-w-lg py-10">
      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-ink-700 bg-ink-850/70 p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-neon-500/12 text-neon-400">
              <CreditCard className="size-4.5" />
            </span>
            <div>
              <p className="text-[13px] font-bold text-slate-100">درگاه پرداخت امن</p>
              <p className="text-[10.5px] text-slate-500">اوستاپ</p>
            </div>
          </div>
          <Badge tone="lime">
            <Lock className="size-3" />
            SSL
          </Badge>
        </div>

        <div className="p-6">
          <div className="rounded-xl border border-ink-700 bg-ink-850/50 p-5 text-center">
            <Badge tone={typeMeta.tone ?? 'electric'} className="mb-3">
              {typeMeta.label}
            </Badge>
            <p className="text-[12px] text-slate-500">مبلغ قابل پرداخت</p>
            <p className="mt-2 text-3xl font-black text-gradient">{formatToman(payment.amount)}</p>
            {payment.request && (
              <p className="mt-3 text-[12px] leading-6 text-slate-400">بابت: {payment.request.title}</p>
            )}
          </div>

          <div className="mt-6 space-y-4">
            <Input
              label="شماره کارت"
              dir="ltr"
              className="text-left font-mono tracking-wider"
              inputMode="numeric"
              maxLength={16}
              placeholder="6219 8610 0000 0000"
              value={card}
              onChange={(e) => setCard(e.target.value.replace(/\D/g, ''))}
              hint="این یک درگاه شبیه‌سازی‌شده است — شماره واقعی وارد نکن."
            />

            <div className="grid grid-cols-3 gap-3">
              <Input label="CVV2" dir="ltr" className="text-left" maxLength={4} placeholder="***" />
              <Input label="ماه" dir="ltr" className="text-left" maxLength={2} placeholder="۰۵" />
              <Input label="سال" dir="ltr" className="text-left" maxLength={2} placeholder="۰۷" />
            </div>
          </div>

          {!isCommission && (
            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-lime-glow/25 bg-lime-glow/[.06] p-3.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-lime-glow" />
              <p className="text-[11.5px] leading-6 text-slate-400">
                {payment.type === PAYMENT_TYPE.PAYMENT
                  ? 'این مبلغ تا تحویل کار نزد اوستاپ امانت می‌ماند و پس از تایید اتمام کار به استادکار پرداخت می‌شود.'
                  : 'مبلغ تا تایید اتمام کار نزد پلتفرم امانت می‌ماند.'}
              </p>
            </div>
          )}

          <div className="mt-6 space-y-2.5">
            <Button
              size="lg"
              className="w-full"
              loading={verify.loading}
              onClick={() => finish(true)}
            >
              <Lock className="size-4.5" />
              پرداخت {formatToman(payment.amount)}
            </Button>

            <Button
              variant="ghost"
              className="w-full"
              disabled={verify.loading}
              onClick={() => finish(false)}
            >
              انصراف / شبیه‌سازی تراکنش ناموفق
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}

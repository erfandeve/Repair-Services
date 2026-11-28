import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  BadgeCheck,
  Banknote,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Eye,
  ImageOff,
  MapPin,
  MessageSquarePlus,
  Phone,
  Plus,
  Receipt,
  ShieldAlert,
  Star,
  Wallet,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Modal,
  PageLoader,
  ProgressBar,
  Rating,
  Select,
  Textarea,
} from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { RequestStatus } from '@/components/panel/StatusBadge'
import { RequestTimeline } from '@/components/panel/RequestTimeline'
import { useAuth } from '@/store/authStore'
import { useApi, useAction } from '@/hooks/useApi'
import * as requestService from '@/services/requestService'
import * as paymentService from '@/services/paymentService'
import * as reviewService from '@/services/reviewService'
import { toast } from '@/store/toastStore'
import { cn, formatDate, formatDateTime, formatToman } from '@/lib/utils'
import { REQUEST_STATUS } from '@/lib/constants'
import NotFound from '@/pages/public/NotFound'
import { FetchError, isMissing } from '@/components/ui/FetchError'

export default function RequestDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()

  const { data: r, loading, error, refetch } = useApi(() => requestService.getRequest(id), [id])
  const [rejectOpen, setRejectOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [lightbox, setLightbox] = useState(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [violationOpen, setViolationOpen] = useState(false)

  const payAction = useAction(paymentService.initiatePayment)
  const approveAction = useAction(requestService.approveQuote)
  const rejectAction = useAction(requestService.rejectQuote)

  /*
   * بازگشت از درگاه: زیبال کاربر را با ?payment=... به همین صفحه برمی‌گرداند.
   * بدون این پیام، کاربر بعد از یک پرداخت ناموفق هیچ توضیحی نمی‌دید و فکر
   * می‌کرد سایت خراب شده است.
   */
  useEffect(() => {
    const result = searchParams.get('payment')
    if (!result) return

    const messages = {
      success: ['success', 'پرداخت با موفقیت انجام شد.'],
      already: ['info', 'این پرداخت قبلاً ثبت شده بود.'],
      failed: ['error', 'پرداخت انجام نشد یا لغو شد. مبلغی از حساب شما کم نشده است.'],
      mismatch: ['error', 'مبلغ تاییدشده با مبلغ تراکنش نخواند. با پشتیبانی تماس بگیرید.'],
      notfound: ['error', 'تراکنش پیدا نشد. اگر مبلغی کم شده، با پشتیبانی تماس بگیرید.'],
    }
    const [tone, text] = messages[result] ?? ['info', 'نتیجه‌ی پرداخت نامشخص است.']
    toast[tone](text)

    searchParams.delete('payment')
    setSearchParams(searchParams, { replace: true })
    refetch()
  }, [searchParams, setSearchParams, refetch])

  if (loading) return <PageLoader />
  // ۴۰۴/۴۰۳ یعنی واقعاً وجود ندارد؛ خطای شبکه یا timeout فقط یعنی الان نشد
  if (error && isMissing(error)) return <NotFound />
  if (error) return <FetchError error={error} onRetry={refetch} />
  if (!r) return <NotFound />

  /*
   * گیتِ پذیرش قوانین: صفحه‌ی معرفی متخصص + سلب مسئولیت نقدی.
   *
   * قبلاً فقط در وضعیت «پذیرفته‌شده» نشان داده می‌شد. ولی استادکار می‌تواند
   * بلافاصله بعد از پذیرش قیمت بدهد؛ آن وقت وضعیت «قیمت اعلام‌شده» می‌شود و
   * این گیت دیگر نمی‌آمد — در حالی که کارت تایید قیمت و کارت پرداخت هر دو
   * terms_accepted می‌خواهند. نتیجه: مشتری در بن‌بست می‌ماند؛ نه می‌توانست
   * قوانین را بپذیرد، نه قیمت را تایید کند، نه پرداخت کند.
   */
  if (
    [REQUEST_STATUS.ACCEPTED, REQUEST_STATUS.QUOTED].includes(r.status) &&
    !r.terms_accepted
  ) {
    return <RevealGate request={r} onDone={refetch} />
  }

  const approveQuote = async () => {
    try {
      await approveAction.run(r.id)
      toast.success('قیمت تایید شد. حالا می‌توانی پرداخت کنی.')
      refetch()
    } catch (err) {
      toast.error(err.message ?? 'تایید قیمت ناموفق بود.')
    }
  }

  const rejectQuote = async () => {
    try {
      await rejectAction.run(r.id, rejectReason.trim() || undefined)
      toast.info('قیمت رد شد. استادکار می‌تواند قیمت تازه اعلام کند.')
      setRejectOpen(false)
      setRejectReason('')
      refetch()
    } catch (err) {
      toast.error(err.message ?? 'ثبت نشد.')
    }
  }

  const pay = async () => {
    try {
      const { redirect_url } = await payAction.run({ request_id: r.id })
      paymentService.goToPayment(redirect_url, navigate)
    } catch (err) {
      toast.error(err.message ?? 'شروع پرداخت ناموفق بود.')
    }
  }

  const cancel = async () => {
    try {
      await requestService.cancelRequest(r.id, { reason: 'لغو توسط مشتری' })
      toast.info('درخواست لغو شد.')
      refetch()
    } catch (err) {
      toast.error(err.message ?? 'لغو ناموفق بود.')
    }
  }

  const amountDue = r.amount_due ?? 0

  return (
    <>
      <Link
        to="/panel/requests"
        className="mb-5 inline-flex items-center gap-1.5 text-[12.5px] text-slate-500 transition hover:text-neon-400"
      >
        <ArrowRight className="size-3.5" />
        بازگشت به لیست درخواست‌ها
      </Link>

      <PanelHeader
        title={r.title}
        description={`درخواست #${r.id.toLocaleString('fa-IR')} • ${r.service ?? r.category?.name} • ثبت در ${formatDate(r.created_at)}`}
        badge={<RequestStatus status={r.status} dot />}
        action={
          [REQUEST_STATUS.PENDING].includes(r.status) && (
            <Button variant="secondary" onClick={() => setCancelOpen(true)}>
              <Ban className="size-4" />
              لغو درخواست
            </Button>
          )
        }
      />

      <Card className="mb-6">
        <RequestTimeline request={r} />
      </Card>

      {/* ══ منتظر اعلام قیمت توسط استادکار ══ */}
      {r.status === REQUEST_STATUS.ACCEPTED && r.terms_accepted && (
        <Card className="mb-6">
          <p className="text-[13.5px] font-bold text-slate-100">در انتظار اعلام قیمت</p>
          <p className="mt-2 text-[12.5px] leading-7 text-slate-400">
            استادکار درخواست را پذیرفته و در حال بررسی است. به‌زودی هزینه و دستمزد را اعلام
            می‌کند — ممکن است ابتدا درخواست بازدید حضوری بدهد. تا تایید تو، هیچ پرداختی انجام
            نمی‌شود.
          </p>
        </Card>
      )}

      {/* ══ قیمت اعلام شد: تایید یا رد ══ */}
      {r.status === REQUEST_STATUS.QUOTED && r.terms_accepted && !r.quote?.approved_at && (
        <Card className="mb-6 border-electric-500/35 bg-electric-500/[.06]">
          <p className="text-[14px] font-bold text-electric-400">
            استادکار قیمت را اعلام کرد: {formatToman(r.final_price)}
          </p>

          <div className="mt-4 space-y-2 rounded-xl border border-ink-700 bg-ink-900/40 p-4 text-[13px]">
            <p className="flex justify-between">
              <span className="text-slate-400">دستمزد</span>
              <span className="text-slate-200">{formatToman(r.quote?.labor ?? 0)}</span>
            </p>
            {r.quote?.parts > 0 && (
              <p className="flex justify-between">
                <span className="text-slate-400">قطعات</span>
                <span className="text-slate-200">{formatToman(r.quote.parts)}</span>
              </p>
            )}
            <p className="flex justify-between border-t border-ink-700 pt-2 font-bold">
              <span className="text-slate-300">مبلغ کل</span>
              <span className="text-electric-400">{formatToman(r.final_price)}</span>
            </p>
          </div>

          {r.quote?.note && (
            <p className="mt-3 rounded-xl border border-ink-700 bg-ink-850/60 p-3 text-[12.5px] leading-7 text-slate-400">
              توضیح استادکار: {r.quote.note}
            </p>
          )}

          <p className="mt-4 text-[12px] leading-7 text-slate-500">
            با تایید، مرحله‌ی پرداخت باز می‌شود. اگر قیمت را نمی‌پذیری، رد کن تا استادکار قیمت
            تازه‌ای اعلام کند.
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button loading={approveAction.loading} onClick={approveQuote}>
              <CheckCircle2 className="size-4" />
              تایید قیمت
            </Button>
            <Button variant="outline" onClick={() => setRejectOpen(true)}>
              قیمت را نمی‌پذیرم
            </Button>
          </div>
        </Card>
      )}

      {/* ══ اقدام لازم: پرداخت کل هزینه ══ */}
      {r.status === REQUEST_STATUS.QUOTED && r.terms_accepted && r.quote?.approved_at &&
        r.settlement?.status !== 'awaiting_confirm' && (
          <Card className="mb-6 border-amber-glow/35 bg-amber-glow/[.06]">
            <div className="flex flex-wrap items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-amber-glow/15 text-amber-glow">
                <CreditCard className="size-5.5" />
              </span>
              <div className="min-w-[13rem] flex-1">
                <p className="text-[14px] font-bold text-amber-glow">
                  پرداخت هزینه‌ی کار ({formatToman(amountDue)})
                </p>
                <p className="mt-1.5 text-[12.5px] leading-6 text-slate-400">
                  برای شروع کار، کل هزینه‌ی توافق‌شده پرداخت می‌شود. این مبلغ تا تحویل کار نزد
                  اوستاپ امانت می‌ماند و پس از آن به استادکار پرداخت می‌شود.
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <Button variant="amber" size="lg" loading={payAction.loading} onClick={pay}>
                    <CreditCard className="size-4" />
                    پرداخت آنلاین
                  </Button>
                  <CashDeclareButton request={r} onDone={refetch} />
                </div>
              </div>
            </div>
          </Card>
        )}

      {/* ══ هزینه‌ی اضافه‌ی تاییدشده که هنوز پرداخت نشده ══ */}
      {[REQUEST_STATUS.PAID, REQUEST_STATUS.IN_PROGRESS].includes(r.status) && amountDue > 0 && (
        <ActionCard
          tone="amber"
          icon={Plus}
          title={`هزینه‌ی اضافه پرداخت‌نشده (${formatToman(amountDue)})`}
          body="هزینه‌ی اضافه‌ای که تایید کردی هنوز پرداخت نشده. تا پرداخت آن، ادامه‌ی کار متوقف می‌ماند."
          action={
            <Button variant="amber" loading={payAction.loading} onClick={pay}>
              پرداخت هزینه اضافه
            </Button>
          }
        />
      )}

      {/* ══ پاسخ به درخواست بازدید ══ */}
      {r.visit?.status === 'requested' && (
        <VisitResponseCard request={r} onDone={refetch} />
      )}

      {/* ══ پاسخ به درخواست هزینه‌ی اضافه ══ */}
      {r.active_extra && <ExtraResponseCard request={r} extra={r.active_extra} onDone={refetch} />}

      {/* ══ در حین کار: سوالات و ثبت تخلف ══ */}
      {r.status === REQUEST_STATUS.IN_PROGRESS && (
        <Card className="mb-6 border-electric-500/30 bg-electric-500/[.05]">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-electric-500/12 text-electric-400">
              <ShieldAlert className="size-5" />
            </span>
            <div className="flex-1">
              <p className="text-[13.5px] font-bold text-slate-100">کار در جریان است — چند سوال</p>
              <ul className="mt-3 space-y-2 text-[12.5px] text-slate-400">
                <li className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-electric-400" />
                  آیا متخصص خارج از پلتفرم درخواست وجه نقد کرد؟
                </li>
                <li className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-electric-400" />
                  آیا تخلف یا رفتار نامناسبی از استادکار دیدی؟
                </li>
              </ul>
              <p className="mt-3 text-[11.5px] leading-6 text-slate-500">
                اگر پاسخ هر کدام «بله» است، لطفاً ثبت کن تا پشتیبانی پیگیری کند.
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => setViolationOpen(true)}
              >
                <AlertTriangle className="size-4" />
                ثبت تخلف
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* ══ منتظر تایید نقدیِ متخصص ══ */}
      {r.settlement?.status === 'awaiting_confirm' && (
        <ActionCard
          tone="electric"
          icon={Banknote}
          title="در انتظار تایید استادکار"
          body="اعلام پرداخت نقدی تو ثبت شد. تا وقتی استادکار دریافت وجه را تایید نکند، کار شروع نمی‌شود."
        />
      )}

      {r.settlement?.status === 'disputed' && (
        <ActionCard
          tone="rose"
          icon={AlertTriangle}
          title="اختلاف در پرداخت"
          body="استادکار دریافت وجه نقد را تایید نکرد. پشتیبانی در حال بررسی است."
        />
      )}

      {/* ══ اقدام لازم: ثبت نظر ══ */}
      {r.status === REQUEST_STATUS.COMPLETED && !r.review && (
        <ActionCard
          tone="lime"
          icon={Star}
          title="کار با موفقیت تکمیل شد"
          body="تجربه‌ات را ثبت کن — امتیاز تو روی رتبه استادکار اثر مستقیم دارد."
          action={
            <Button variant="success" onClick={() => setReviewOpen(true)}>
              ثبت امتیاز و نظر
            </Button>
          }
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card>
            <div className="flex items-start gap-4">
              <IconTile name={r.category?.icon} color={r.category?.color} size="lg" />
              <div>
                <p className="text-[11.5px] text-slate-500">خدمت</p>
                <p className="mt-1 text-[14px] font-bold text-slate-100">
                  {r.service ?? r.category?.name}
                </p>
                <p className="mt-0.5 text-[11.5px] text-slate-500">{r.category?.name}</p>
              </div>
            </div>

            <div className="mt-6 border-t border-ink-700/70 pt-5">
              <p className="text-[12px] font-semibold text-slate-400">شرح مشکل</p>
              <p className="mt-2.5 whitespace-pre-wrap text-[13.5px] leading-8 text-slate-300">
                {r.description}
              </p>
            </div>

            <div className="mt-6 border-t border-ink-700/70 pt-5">
              <p className="mb-3 text-[12px] font-semibold text-slate-400">تصاویر ارسالی</p>
              {r.images?.length ? (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {r.images.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setLightbox(img)}
                      className="aspect-square overflow-hidden rounded-xl border border-ink-600 transition hover:border-neon-500/50"
                    >
                      <img src={img} alt="" className="size-full object-cover" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="flex items-center gap-2 text-[12.5px] text-slate-600">
                  <ImageOff className="size-4" />
                  تصویری ارسال نشده
                </p>
              )}
            </div>
          </Card>

          {/* پیشرفت کار */}
          {[REQUEST_STATUS.IN_PROGRESS, REQUEST_STATUS.COMPLETED].includes(
            r.status,
          ) && (
            <Card>
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-bold text-slate-100">پیشرفت کار</p>
                <span className="text-[13px] font-black text-neon-400">
                  {r.progress.toLocaleString('fa-IR')}٪
                </span>
              </div>
              <ProgressBar value={r.progress} className="mt-3" />

              {r.progress_notes?.length > 0 && (
                <ul className="mt-5 space-y-3 border-t border-ink-700/70 pt-5">
                  {r.progress_notes
                    .slice()
                    .reverse()
                    .map((n, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-neon-500" />
                        <div>
                          <p className="text-[12.5px] leading-6 text-slate-300">{n.note}</p>
                          <p className="mt-0.5 text-[10.5px] text-slate-600">
                            {formatDateTime(n.at)} — {n.progress.toLocaleString('fa-IR')}٪
                          </p>
                        </div>
                      </li>
                    ))}
                </ul>
              )}
            </Card>
          )}

          {/* هزینه‌های اضافه */}
          {r.extra_requests?.length > 0 && (
            <Card>
              <p className="mb-4 text-[13px] font-bold text-slate-100">درخواست‌های هزینه‌ی اضافه</p>
              <div className="space-y-3">
                {r.extra_requests.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-ink-700 bg-ink-850/50 p-4"
                  >
                    <div>
                      <p className="text-[13px] font-bold text-slate-200">{formatToman(ex.amount)}</p>
                      <p className="mt-1 text-[12px] leading-6 text-slate-400">{ex.reason}</p>
                    </div>
                    <Badge
                      tone={
                        ex.status === 'approved'
                          ? 'lime'
                          : ex.status === 'rejected'
                            ? 'rose'
                            : 'amber'
                      }
                    >
                      {ex.status === 'approved'
                        ? 'تاییدشده'
                        : ex.status === 'rejected'
                          ? 'ردشده'
                          : 'در انتظار'}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {r.review && (
            <Card>
              <p className="text-[13px] font-bold text-slate-100">نظر ثبت‌شده‌ی تو</p>
              <div className="mt-3">
                <Rating value={r.review.rating} size="md" />
              </div>
              <p className="mt-3 text-[13px] leading-7 text-slate-300">«{r.review.comment}»</p>
            </Card>
          )}
        </div>

        {/* ستون کناری */}
        <div className="space-y-6">
          <TechnicianCard request={r} />

          <Card>
            <p className="mb-4 text-[13px] font-bold text-slate-100">جزئیات مالی</p>
            <div className="space-y-3.5">
              {[
                {
                  label: 'مبلغ نهایی توافق',
                  value: r.final_price ? formatToman(r.final_price) : 'هنوز اعلام نشده',
                  highlight: Boolean(r.final_price),
                },
                r.paid_amount > 0 && {
                  label: 'پرداخت‌شده',
                  value: formatToman(r.paid_amount) + (r.is_cash ? ' (نقدی)' : ''),
                },
                amountDue > 0 && { label: 'باقیمانده', value: formatToman(amountDue) },
                { label: 'شروع کار', value: r.timeline ? formatDate(r.timeline.start_date) : '—' },
                { label: 'مدت کار', value: r.timeline ? `${r.timeline.days.toLocaleString('fa-IR')} روز` : '—' },
              ]
                .filter(Boolean)
                .map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between border-b border-ink-800 pb-3 last:border-0 last:pb-0"
                  >
                    <span className="text-[12px] text-slate-500">{row.label}</span>
                    <span
                      className={cn(
                        'text-[12.5px] font-bold',
                        row.highlight ? 'text-neon-400' : 'text-slate-200',
                      )}
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
            </div>

            {r.paid_amount > 0 && (
              <Link
                to="/panel/payments"
                className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-lime-glow/30 bg-lime-glow/8 py-2.5 text-[12px] font-bold text-lime-glow transition hover:bg-lime-glow/12"
              >
                <Receipt className="size-4" />
                مشاهده رسیدهای پرداخت
              </Link>
            )}
          </Card>

          <Card>
            <p className="mb-3 flex items-center gap-2 text-[13px] font-bold text-slate-100">
              <MapPin className="size-4 text-neon-400" />
              آدرس محل کار
            </p>
            <p className="text-[12.5px] leading-7 text-slate-400">
              {r.address.province}، {r.address.city}
              <br />
              {r.address.line}
            </p>
          </Card>

          <Button to={`/panel/tickets/new?request=${r.id}`} variant="secondary" className="w-full">
            <MessageSquarePlus className="size-4" />
            مشکلی در این درخواست هست؟
          </Button>
        </div>
      </div>

      <Modal open={Boolean(lightbox)} onClose={() => setLightbox(null)} title="تصویر" size="lg">
        <img src={lightbox} alt="" className="w-full rounded-xl" />
      </Modal>

      {/* رد کردن قیمت */}
      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="رد قیمت اعلام‌شده"
        description="استادکار می‌تواند پس از این قیمت تازه‌ای اعلام کند."
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejectOpen(false)}>
              انصراف
            </Button>
            <Button variant="danger" onClick={rejectQuote} loading={rejectAction.loading}>
              رد کن
            </Button>
          </>
        }
      >
        <Textarea
          label="دلیل (اختیاری)"
          rows={3}
          hint="نوشتن دلیل کمک می‌کند استادکار قیمت واقع‌بینانه‌تری بدهد."
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={cancel}
        title="لغو درخواست"
        message="مطمئنی می‌خواهی این درخواست را لغو کنی؟ پس از لغو، دیگر برای متخصصان نمایش داده نمی‌شود."
        confirmLabel="بله، لغو کن"
      />

      <ReviewModal open={reviewOpen} onClose={() => setReviewOpen(false)} request={r} onDone={refetch} />
      <ViolationModal
        open={violationOpen}
        onClose={() => setViolationOpen(false)}
        request={r}
        onDone={refetch}
      />
    </>
  )
}

/* ═══════════════════════════════════ کارت اقدام عمومی ═══ */

function ActionCard({ tone, icon: Icon, title, body, action }) {
  const tones = {
    amber: 'border-amber-glow/35 bg-amber-glow/[.06] text-amber-glow',
    lime: 'border-lime-glow/30 bg-lime-glow/[.05] text-lime-glow',
    electric: 'border-electric-500/30 bg-electric-500/[.05] text-electric-400',
    rose: 'border-rose-glow/30 bg-rose-glow/[.05] text-rose-glow',
  }
  return (
    <Card className={cn('mb-6', tones[tone])}>
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-current/15">
          <Icon className="size-5.5" />
        </span>
        <div className="min-w-[12rem] flex-1">
          <p className="text-[14px] font-bold">{title}</p>
          <p className="mt-1.5 text-[12.5px] leading-6 text-slate-400">{body}</p>
        </div>
        {action}
      </div>
    </Card>
  )
}

/* ═══════════════ گیت معرفی متخصص + سلب مسئولیت نقدی ═══ */

function RevealGate({ request: r, onDone }) {
  const { user } = useAuth()
  const { run, loading } = useAction(requestService.acceptTerms)

  const accept = async () => {
    try {
      await run(r.id, user.id)
      toast.success('قوانین پذیرفته شد. اطلاعات متخصص نمایش داده شد.')
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'خطا در پذیرش قوانین.')
    }
  }

  const t = r.technician

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        to="/panel/requests"
        className="mb-5 inline-flex items-center gap-1.5 text-[12.5px] text-slate-500 transition hover:text-neon-400"
      >
        <ArrowRight className="size-3.5" />
        بازگشت
      </Link>

      <Card className="p-7 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl border border-lime-glow/30 bg-lime-glow/10 text-lime-glow shadow-[0_0_36px_-12px_rgba(53,208,127,1)]">
          <BadgeCheck className="size-8" />
        </span>
        <h1 className="mt-5 text-xl font-black text-slate-50">متخصص برای کار شما پیدا شد!</h1>
        <p className="mt-2 text-[13px] text-slate-400">
          برای «{r.title}» یک استادکار تاییدشده آماده است.
        </p>

        {/* معرفی متخصص (بدون شماره تماس تا پیش از پذیرش قوانین) */}
        <div className="mt-6 flex items-center gap-4 rounded-2xl border border-ink-700 bg-ink-850/60 p-5 text-right">
          <img src={t?.avatar} alt="" className="size-16 rounded-2xl border border-ink-600" />
          <div className="flex-1">
            <p className="text-[15px] font-black text-slate-100">{t?.name}</p>
            <div className="mt-1.5">
              <Rating value={t?.rating} count={t?.reviews_count} />
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-[11.5px] text-slate-500">
              <span>{t?.experience_years?.toLocaleString('fa-IR')} سال سابقه</span>
              <span>{t?.jobs_done?.toLocaleString('fa-IR')} کار انجام‌شده</span>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {t?.categories?.map((c) => (
            <Badge key={c.id} tone="slate">
              {c.name}
            </Badge>
          ))}
        </div>

        {/* مبلغ */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-ink-700 bg-ink-850/50 p-4">
            <p className="text-[11px] text-slate-500">مبلغ نهایی توافق</p>
            <p className="mt-1 text-[15px] font-black text-slate-100">
              {formatToman(r.final_price)}
            </p>
          </div>
          <div className="rounded-xl border border-neon-500/30 bg-neon-500/[.06] p-4">
            <p className="text-[11px] text-neon-400/80">قابل پرداخت پیش از شروع کار</p>
            <p className="mt-1 text-[15px] font-black text-neon-400">
              {formatToman(r.amount_due ?? r.final_price)}
            </p>
          </div>
        </div>

        {/* هشدار سلب مسئولیت نقدی — بزرگ و برجسته */}
        <div className="mt-6 rounded-2xl border-2 border-amber-glow/40 bg-amber-glow/[.08] p-5 text-right">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-amber-glow/15 text-amber-glow">
              <ShieldAlert className="size-5" />
            </span>
            <p className="text-[14px] font-black text-amber-glow">توجه مهم — سلب مسئولیت</p>
          </div>
          <p className="mt-3 text-[13px] font-semibold leading-8 text-slate-200">
            در صورتی که هزینه و اجرت کار را به‌صورت{' '}
            <span className="text-amber-glow">نقدی و خارج از پلتفرم</span> با خودِ استادکار تسویه
            کنید، سایت اوستاپ{' '}
            <span className="text-amber-glow">هیچ‌گونه مسئولیتی</span> در قبال مشکلات احتمالی نخواهد
            داشت. برای برخورداری از ضمانت و پشتیبانی، پرداخت را از طریق پلتفرم انجام دهید.
          </p>
        </div>

        <Button size="lg" className="mt-6 w-full" loading={loading} onClick={accept}>
          <BadgeCheck className="size-4.5" />
          قوانین را می‌پذیرم و اطلاعات متخصص را می‌بینم
        </Button>
        <p className="mt-3 text-[11px] text-slate-500">
          پس از پذیرش، شماره تماس استادکار نمایش داده می‌شود و می‌توانید هزینه را پرداخت کنید.
        </p>
      </Card>
    </div>
  )
}

/* ═══════════════════════════════════ کارت متخصص ═══ */

function TechnicianCard({ request: r }) {
  const t = r.technician
  // شماره تماس فقط پس از پذیرش قوانین
  const showPhone = r.terms_accepted

  return (
    <Card>
      <p className="mb-4 text-[13px] font-bold text-slate-100">متخصص پذیرنده</p>
      {t ? (
        <>
          <div className="flex items-center gap-3.5">
            <img src={t.avatar} alt="" className="size-14 rounded-2xl border border-ink-600" />
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-slate-100">{t.name}</p>
              <div className="mt-1.5">
                <Rating value={t.rating} count={t.reviews_count} />
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-700/70 pt-4 text-center">
            <div>
              <p className="text-[15px] font-black text-neon-400">
                {t.jobs_done.toLocaleString('fa-IR')}
              </p>
              <p className="text-[10.5px] text-slate-500">کار انجام‌شده</p>
            </div>
            <div>
              <p className="text-[15px] font-black text-slate-200">
                {t.experience_years.toLocaleString('fa-IR')}
              </p>
              <p className="text-[10.5px] text-slate-500">سال سابقه</p>
            </div>
          </div>

          {showPhone ? (
            <Button href={`tel:${t.phone}`} variant="outline" className="mt-4 w-full">
              <Phone className="size-4" />
              {t.phone}
            </Button>
          ) : (
            <p className="mt-4 rounded-lg border border-dashed border-ink-600 p-3 text-center text-[11.5px] text-slate-500">
              شماره تماس پس از پذیرش قوانین نمایش داده می‌شود.
            </p>
          )}
        </>
      ) : (
        <div className="py-4 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-xl border border-dashed border-ink-600 text-slate-600">
            <CalendarClock className="size-5" />
          </div>
          <p className="mt-3 text-[12.5px] leading-6 text-slate-500">
            هنوز متخصصی این درخواست را نپذیرفته است.
            <br />
            به‌محض پذیرش، اطلاع می‌گیری.
          </p>
        </div>
      )}
    </Card>
  )
}

/* ═══════════════════════════════════ پاسخ به بازدید ═══ */

function VisitResponseCard({ request: r, onDone }) {
  const { user } = useAuth()
  const { run, loading } = useAction(requestService.respondVisit)

  const respond = async (accept) => {
    try {
      await run(r.id, user.id, accept)
      toast.success(accept ? 'بازدید تایید شد.' : 'بازدید رد شد.')
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  return (
    <Card className="mb-6 border-neon-500/30 bg-neon-500/[.05]">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-neon-500/12 text-neon-400">
          <Eye className="size-5.5" />
        </span>
        <div className="min-w-[12rem] flex-1">
          <p className="text-[14px] font-bold text-neon-400">متخصص تقاضای بازدید حضوری دارد</p>
          <p className="mt-1.5 text-[12.5px] leading-6 text-slate-400">
            استادکار می‌خواهد ابتدا حضوری از محل بازدید کند. با موافقت شما، آدرس و شماره تماس‌تان
            برای او نمایش داده می‌شود.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Button variant="ghost" disabled={loading} onClick={() => respond(false)}>
            رد
          </Button>
          <Button loading={loading} onClick={() => respond(true)}>
            موافقت با بازدید
          </Button>
        </div>
      </div>
    </Card>
  )
}

/* ═══════════════════════════════════ پاسخ به هزینه اضافه ═══ */

function ExtraResponseCard({ request: r, extra, onDone }) {
  const { user } = useAuth()
  const { run, loading } = useAction(requestService.respondExtra)

  const respond = async (approve) => {
    try {
      await run(r.id, user.id, extra.id, approve)
      toast.success(approve ? 'هزینه‌ی اضافه تایید شد.' : 'هزینه‌ی اضافه رد شد.')
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  return (
    <Card className="mb-6 border-amber-glow/35 bg-amber-glow/[.06]">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-amber-glow/15 text-amber-glow">
          <Plus className="size-5.5" />
        </span>
        <div className="flex-1">
          <p className="text-[14px] font-bold text-amber-glow">متخصص درخواست هزینه‌ی بیشتر دارد</p>
          <div className="mt-3 rounded-xl border border-ink-700 bg-ink-850/50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-slate-500">مبلغ اضافه</span>
              <span className="text-[15px] font-black text-amber-glow">
                {formatToman(extra.amount)}
              </span>
            </div>
            <p className="mt-2.5 border-t border-ink-800 pt-2.5 text-[12.5px] leading-6 text-slate-300">
              دلیل: {extra.reason}
            </p>
          </div>
          <p className="mt-3 text-[11.5px] text-slate-500">
            با تایید، این مبلغ به مبلغ نهایی افزوده می‌شود و باید پیش از ادامه‌ی کار پرداخت شود.
          </p>
          <div className="mt-4 flex gap-2.5">
            <Button variant="ghost" disabled={loading} onClick={() => respond(false)}>
              رد درخواست
            </Button>
            <Button variant="amber" loading={loading} onClick={() => respond(true)}>
              تایید و افزودن به مبلغ
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
}

/* ═══════════════════════════════════ اعلام پرداخت نقدی ═══ */

function CashDeclareButton({ request: r, onDone }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const { run, loading } = useAction(requestService.settleCash)

  const declare = async () => {
    try {
      await run(r.id, user.id)
      toast.info('اعلام پرداخت نقدی ثبت شد. منتظر تایید استادکار بمانید.')
      setOpen(false)
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Banknote className="size-4" />
        نقدی پرداخت می‌کنم
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={declare}
        danger={false}
        title="پرداخت نقدی به استادکار"
        confirmLabel="بله، نقدی پرداخت می‌کنم"
        message="با این کار به استادکار اطلاع می‌رود تا دریافت وجه نقد را تایید کند و بعد کار شروع شود. توجه: پرداخت نقدی خارج از پلتفرم مشمول ضمانت اوستاپ نیست."
      />
    </>
  )
}

/* ═══════════════════════════════════ ثبت تخلف ═══ */

function ViolationModal({ open, onClose, request, onDone }) {
  const { user } = useAuth()
  const [type, setType] = useState('درخواست وجه نقد خارج از پلتفرم')
  const [description, setDescription] = useState('')
  const { run, loading } = useAction(requestService.reportViolation)

  const submit = async () => {
    if (description.trim().length < 10) return toast.error('توضیح تخلف را کامل‌تر بنویس.')
    try {
      await run(request.id, user.id, { type, description })
      toast.success('تخلف ثبت شد. پشتیبانی پیگیری می‌کند.')
      setDescription('')
      onClose()
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'ثبت تخلف ناموفق بود.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ثبت تخلف استادکار"
      description="گزارش شما محرمانه بررسی می‌شود."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            انصراف
          </Button>
          <Button variant="danger" onClick={submit} loading={loading}>
            ثبت تخلف
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Select
          label="نوع تخلف"
          value={type}
          onChange={(e) => setType(e.target.value)}
          options={[
            { value: 'درخواست وجه نقد خارج از پلتفرم', label: 'درخواست وجه نقد خارج از پلتفرم' },
            { value: 'رفتار نامناسب', label: 'رفتار نامناسب' },
            { value: 'کیفیت پایین کار', label: 'کیفیت پایین کار' },
            { value: 'تاخیر یا عدم حضور', label: 'تاخیر یا عدم حضور' },
            { value: 'سایر', label: 'سایر' },
          ]}
        />
        <Textarea
          label="توضیحات"
          rows={5}
          placeholder="دقیقاً چه اتفاقی افتاد؟"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
    </Modal>
  )
}

/* ═══════════════════════════════════ ثبت نظر ═══ */

function ReviewModal({ open, onClose, request, onDone }) {
  const { user } = useAuth()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const { run, loading } = useAction(reviewService.createReview)

  const submit = async () => {
    if (comment.trim().length < 5) return toast.error('نظرت را کمی کامل‌تر بنویس.')
    try {
      await run(request.id, user.id, { rating, comment })
      toast.success('نظرت ثبت شد. ممنون!')
      onClose()
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'ثبت نظر ناموفق بود.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="امتیاز به متخصص"
      description={request.technician?.name}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            بعداً
          </Button>
          <Button onClick={submit} loading={loading}>
            ثبت نظر
          </Button>
        </>
      }
    >
      <div className="flex justify-center gap-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} onClick={() => setRating(i)} className="transition hover:scale-110">
            <Star
              className={cn(
                'size-9 transition',
                i <= rating ? 'fill-amber-glow text-amber-glow' : 'fill-ink-700 text-ink-700',
              )}
            />
          </button>
        ))}
      </div>
      <p className="mt-3 text-center text-[12.5px] font-semibold text-slate-400">
        {['', 'خیلی بد', 'بد', 'متوسط', 'خوب', 'عالی'][rating]}
      </p>

      <Textarea
        label="نظرت درباره کیفیت کار"
        rows={4}
        className="mt-5"
        placeholder="کیفیت کار، نظم، برخورد و قیمت چطور بود؟"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
    </Modal>
  )
}

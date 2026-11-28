import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  Eye,
  Hammer,
  ImageOff,
  MapPin,
  Phone,
  Plus,
  Receipt,
  User,
  Wallet,
  X,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Modal,
  PageLoader,
  ProgressBar,
  Input,
  Textarea,
} from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { RequestStatus } from '@/components/panel/StatusBadge'
import { RequestTimeline } from '@/components/panel/RequestTimeline'
import { useAuth } from '@/store/authStore'
import { useApi, useAction } from '@/hooks/useApi'
import * as requestService from '@/services/requestService'
import { toast } from '@/store/toastStore'
import { cn, formatDate, formatInputNumber, formatToman, toEnglishDigits } from '@/lib/utils'
import { REQUEST_STATUS } from '@/lib/constants'
import NotFound from '@/pages/public/NotFound'
import { FetchError, isMissing } from '@/components/ui/FetchError'

export default function JobDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { data: r, loading, error, refetch } = useApi(() => requestService.getRequest(id), [id])

  const [quoteOpen, setQuoteOpen] = useState(false)
  const [quoteForm, setQuoteForm] = useState({ labor: '', parts: '', note: '', days: '' })
  const [extraOpen, setExtraOpen] = useState(false)
  const [progressOpen, setProgressOpen] = useState(false)
  const [finishOpen, setFinishOpen] = useState(false)
  const [cashOpen, setCashOpen] = useState(false)
  const [lightbox, setLightbox] = useState(null)

  const visitAction = useAction(requestService.requestVisit)
  const quoteAction = useAction(requestService.submitQuote)
  const startAction = useAction(requestService.startJob)
  const cashAction = useAction(requestService.confirmCash)

  if (loading) return <PageLoader />
  // ۴۰۴/۴۰۳ یعنی واقعاً وجود ندارد؛ خطای شبکه یا timeout فقط یعنی الان نشد
  if (error && isMissing(error)) return <NotFound />
  if (error) return <FetchError error={error} onRetry={refetch} />
  if (!r) return <NotFound />

  // اطلاعات تماس و آدرس دقیق مشتری فقط پس از تایید بازدید یا پرداخت مشتری
  const showCustomer =
    r.visit?.status === 'accepted' ||
    r.is_paid ||
    [REQUEST_STATUS.IN_PROGRESS, REQUEST_STATUS.COMPLETED].includes(r.status)

  const canRequestVisit =
    [REQUEST_STATUS.ACCEPTED, REQUEST_STATUS.PAID].includes(r.status) &&
    ['none', 'rejected'].includes(r.visit?.status)

  const canRequestExtra =
    r.visit?.status === 'accepted' &&
    !r.active_extra &&
    [REQUEST_STATUS.PAID, REQUEST_STATUS.ACCEPTED].includes(r.status)

  const requestVisit = async () => {
    try {
      await visitAction.run(r.id, user.id)
      toast.success('درخواست بازدید برای مشتری ارسال شد.')
      refetch()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  const start = async () => {
    try {
      await startAction.run(r.id, user.id)
      toast.success('کار شروع شد.')
      refetch()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  const submitQuote = async () => {
    const labor = Number(String(quoteForm.labor).replace(/[^\d]/g, ''))
    const parts = Number(String(quoteForm.parts).replace(/[^\d]/g, '')) || 0
    if (!labor || labor + parts < 10000) {
      toast.error('دستمزد را وارد کن؛ مجموع باید دست‌کم ۱۰٬۰۰۰ تومان باشد.')
      return
    }
    try {
      await quoteAction.run(r.id, {
        labor,
        parts,
        note: quoteForm.note.trim() || undefined,
        days: Number(quoteForm.days) || undefined,
      })
      toast.success('قیمت برای مشتری ارسال شد.')
      setQuoteOpen(false)
      refetch()
    } catch (err) {
      toast.error(err.message ?? 'ثبت قیمت ناموفق بود.')
    }
  }

  const confirmCash = async (received) => {
    try {
      await cashAction.run(r.id, user.id, received)
      toast[received ? 'success' : 'info'](
        received ? 'دریافت وجه تایید شد.' : 'عدم دریافت ثبت شد؛ پشتیبانی پیگیری می‌کند.',
      )
      refetch()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  return (
    <>
      <Link
        to="/tech/jobs"
        className="mb-5 inline-flex items-center gap-1.5 text-[12.5px] text-slate-500 transition hover:text-neon-400"
      >
        <ArrowRight className="size-3.5" />
        بازگشت به کارهای من
      </Link>

      <PanelHeader
        title={r.title}
        description={`#${r.id.toLocaleString('fa-IR')} • ${r.service} • سهم تو: ${formatToman(r.technician_net)}`}
        badge={<RequestStatus status={r.status} dot />}
      />

      <Card className="mb-6">
        <RequestTimeline request={r} />
      </Card>

      {/* ══ نوار اقدام‌های متخصص ══ */}
      <Card className="mb-6">
        <p className="mb-4 text-[13px] font-bold text-slate-100">اقدامات</p>

        {/* پذیرفته شده — باید قیمت اعلام شود */}
        {r.status === REQUEST_STATUS.ACCEPTED && (
          <div className="rounded-xl border border-amber-glow/25 bg-amber-glow/[.05] p-4">
            <p className="text-[12.5px] leading-6 text-slate-300">
              کار را پذیرفتی. حالا باید{' '}
              <span className="font-bold text-amber-glow">هزینه را اعلام کنی</span> — یا همین حالا،
              یا اول بازدید حضوری بگیر و بعد قیمت بده. تا تایید مشتری، پرداختی انجام نمی‌شود.
            </p>
            {r.quote?.reject_reason && (
              <p className="mt-3 rounded-lg border border-rose-glow/25 bg-rose-glow/[.06] p-3 text-[12px] leading-6 text-rose-glow">
                مشتری قیمت قبلی را نپذیرفت — دلیل: {r.quote.reject_reason}
              </p>
            )}
          </div>
        )}

        {/* قیمت اعلام شده — منتظر تایید یا پرداخت */}
        {r.status === REQUEST_STATUS.QUOTED && (
          <div className="rounded-xl border border-electric-500/25 bg-electric-500/[.05] p-4">
            <p className="text-[12.5px] leading-6 text-slate-300">
              قیمت اعلام‌شده: <span className="font-bold text-electric-400">{formatToman(r.final_price)}</span>
              {r.quote?.approved_at
                ? ' — مشتری تایید کرد، منتظر پرداخت باش.'
                : ' — منتظر تایید مشتری.'}
            </p>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2.5">
          {/* اعلام یا اصلاح قیمت */}
          {[REQUEST_STATUS.ACCEPTED, REQUEST_STATUS.QUOTED].includes(r.status) &&
            !r.quote?.approved_at && (
              <Button onClick={() => setQuoteOpen(true)}>
                <Receipt className="size-4" />
                {r.status === REQUEST_STATUS.QUOTED ? 'اصلاح قیمت' : 'اعلام هزینه و دستمزد'}
              </Button>
            )}

          {/* بازدید */}
          {canRequestVisit && (
            <Button variant="secondary" loading={visitAction.loading} onClick={requestVisit}>
              <Eye className="size-4" />
              درخواست بازدید حضوری
            </Button>
          )}
          {r.visit?.status === 'requested' && (
            <Badge tone="amber" className="py-2.5">
              <Clock className="size-3.5" />
              بازدید در انتظار پاسخ مشتری
            </Badge>
          )}
          {r.visit?.status === 'accepted' && (
            <Badge tone="lime" className="py-2.5">
              <CheckCircle2 className="size-3.5" />
              بازدید تاییدشده — اطلاعات مشتری در دسترس است
            </Badge>
          )}
          {r.visit?.status === 'rejected' && (
            <Badge tone="rose" className="py-2.5">
              مشتری بازدید را رد کرد
            </Badge>
          )}

          {/* هزینه اضافه */}
          {canRequestExtra && (
            <Button variant="secondary" onClick={() => setExtraOpen(true)}>
              <Plus className="size-4" />
              درخواست هزینه بیشتر
            </Button>
          )}
          {r.active_extra && (
            <Badge tone="amber" className="py-2.5">
              هزینه اضافه در انتظار تایید مشتری
            </Badge>
          )}

          {/* شروع کار */}
          {r.status === REQUEST_STATUS.PAID && (
            <Button loading={startAction.loading} onClick={start} disabled={Boolean(r.active_extra)}>
              <Hammer className="size-4" />
              شروع کار
            </Button>
          )}

          {/* حین کار: پیشرفت + پایان */}
          {r.status === REQUEST_STATUS.IN_PROGRESS && (
            <>
              <Button variant="secondary" onClick={() => setProgressOpen(true)}>
                به‌روزرسانی پیشرفت
              </Button>
              <Button variant="success" onClick={() => setFinishOpen(true)}>
                <CheckCircle2 className="size-4" />
                پایان کار
              </Button>
            </>
          )}



          {/* تایید دریافت نقدی */}
          {r.settlement?.status === 'awaiting_confirm' && (
            <div className="w-full rounded-xl border border-amber-glow/30 bg-amber-glow/[.06] p-4">
              <p className="flex items-center gap-2 text-[13px] font-bold text-amber-glow">
                <Banknote className="size-4.5" />
                مشتری اعلام پرداخت نقدی کرد
              </p>
              <p className="mt-2 text-[12.5px] leading-6 text-slate-400">
                آیا کل مبلغ {formatToman(r.final_price ?? 0)} را نقدی دریافت کردید؟ با تایید، کار
                «پرداخت‌شده» می‌شود و کمیسیون آن ({formatToman(r.commission)}) به بدهی شما اضافه
                می‌شود که باید در سایت پرداخت کنید.
              </p>
              <div className="mt-3 flex gap-2.5">
                <Button variant="ghost" onClick={() => confirmCash(false)} disabled={cashAction.loading}>
                  <X className="size-4" />
                  دریافت نکردم
                </Button>
                <Button variant="amber" onClick={() => setCashOpen(true)}>
                  <CheckCircle2 className="size-4" />
                  بله، دریافت کردم
                </Button>
              </div>
            </div>
          )}

          {r.status === REQUEST_STATUS.COMPLETED && (
            <Badge tone="lime" className="py-2.5">
              <CheckCircle2 className="size-3.5" />
              تکمیل شد — سهم تو آزاد شد
            </Badge>
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card>
            <div className="flex items-start gap-4">
              <IconTile name={r.category?.icon} color={r.category?.color} size="lg" />
              <div>
                <p className="text-[11.5px] text-slate-500">خدمت</p>
                <p className="mt-1 text-[14px] font-bold text-slate-100">{r.service}</p>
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
              <p className="mb-3 text-[12px] font-semibold text-slate-400">تصاویر</p>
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
            </Card>
          )}
        </div>

        {/* ستون کناری */}
        <div className="space-y-6">
          {/* مشتری */}
          <Card>
            <p className="mb-4 text-[13px] font-bold text-slate-100">اطلاعات مشتری</p>
            {showCustomer ? (
              <>
                <div className="flex items-center gap-3.5">
                  <img
                    src={r.customer?.avatar}
                    alt=""
                    className="size-12 rounded-2xl border border-ink-600"
                  />
                  <div>
                    <p className="text-[14px] font-bold text-slate-100">{r.customer?.name}</p>
                    <p className="text-[11px] text-slate-500">مشتری</p>
                  </div>
                </div>
                <Button href={`tel:${r.customer?.phone}`} variant="outline" className="mt-4 w-full">
                  <Phone className="size-4" />
                  {r.customer?.phone}
                </Button>
                <div className="mt-4 rounded-xl border border-ink-700 bg-ink-850/50 p-4">
                  <p className="flex items-center gap-2 text-[12px] font-bold text-slate-200">
                    <MapPin className="size-3.5 text-neon-400" />
                    آدرس دقیق
                  </p>
                  <p className="mt-2 text-[12.5px] leading-7 text-slate-400">
                    {r.address.province}، {r.address.city}
                    <br />
                    {r.address.line}
                  </p>
                  {r.address.lat && (
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${r.address.lat}&mlon=${r.address.lng}#map=17/${r.address.lat}/${r.address.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2.5 inline-block text-[11.5px] font-semibold text-neon-400 hover:underline"
                    >
                      مشاهده روی نقشه
                    </a>
                  )}
                </div>
              </>
            ) : (
              <div className="py-4 text-center">
                <div className="mx-auto grid size-12 place-items-center rounded-xl border border-dashed border-ink-600 text-slate-600">
                  <User className="size-5" />
                </div>
                <p className="mt-3 text-[12.5px] leading-6 text-slate-500">
                  اطلاعات تماس و آدرس دقیق مشتری پس از تایید بازدید یا پرداخت مشتری نمایش داده
                  می‌شود.
                </p>
              </div>
            )}
          </Card>

          {/* مالی */}
          <Card>
            <p className="mb-4 text-[13px] font-bold text-slate-100">جزئیات مالی</p>
            <div className="space-y-3.5">
              {[
                { label: 'مبلغ نهایی', value: formatToman(r.final_price) },
                { label: 'پرداخت مشتری', value: r.paid_amount ? formatToman(r.paid_amount) + (r.is_cash ? ' (نقدی)' : '') : 'پرداخت نشده' },
                { label: 'کمیسیون پلتفرم', value: formatToman(r.commission) },
                { label: 'سهم خالص تو', value: formatToman(r.technician_net), highlight: true },
                { label: 'زمان‌بندی', value: r.timeline ? formatDate(r.timeline.start_date) : '—' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between border-b border-ink-800 pb-3 last:border-0 last:pb-0"
                >
                  <span className="text-[12px] text-slate-500">{row.label}</span>
                  <span
                    className={cn(
                      'text-[12.5px] font-bold',
                      row.highlight ? 'text-lime-glow' : 'text-slate-200',
                    )}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* مودال‌ها */}
      <Modal open={Boolean(lightbox)} onClose={() => setLightbox(null)} title="تصویر" size="lg">
        <img src={lightbox} alt="" className="w-full rounded-xl" />
      </Modal>

      {/* اعلام هزینه و دستمزد */}
      <Modal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        title={r.status === REQUEST_STATUS.QUOTED ? 'اصلاح قیمت' : 'اعلام هزینه و دستمزد'}
        description="این مبلغ برای مشتری ارسال می‌شود. تا تایید نکند، پرداختی انجام نمی‌شود."
        footer={
          <>
            <Button variant="ghost" onClick={() => setQuoteOpen(false)}>
              انصراف
            </Button>
            <Button onClick={submitQuote} loading={quoteAction.loading}>
              ارسال برای مشتری
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="دستمزد (تومان)"
            inputMode="numeric"
            value={formatInputNumber(quoteForm.labor)}
            onChange={(e) =>
              setQuoteForm((f) => ({ ...f, labor: toEnglishDigits(e.target.value).replace(/\D/g, '') }))
            }
            required
          />
          <Input
            label="هزینه قطعات (تومان)"
            inputMode="numeric"
            hint="اگر قطعه‌ای لازم نیست خالی بگذار."
            value={formatInputNumber(quoteForm.parts)}
            onChange={(e) =>
              setQuoteForm((f) => ({ ...f, parts: toEnglishDigits(e.target.value).replace(/\D/g, '') }))
            }
          />
          <Input
            label="چند روز طول می‌کشد؟"
            inputMode="numeric"
            value={quoteForm.days}
            onChange={(e) =>
              setQuoteForm((f) => ({ ...f, days: toEnglishDigits(e.target.value).replace(/\D/g, '') }))
            }
          />
          <Textarea
            label="توضیح برای مشتری"
            rows={3}
            hint="بنویس دقیقاً چه کاری انجام می‌دهی و چه قطعه‌ای تعویض می‌شود."
            value={quoteForm.note}
            onChange={(e) => setQuoteForm((f) => ({ ...f, note: e.target.value }))}
          />

          <div className="rounded-xl border border-ink-700 bg-ink-850/60 p-3">
            <p className="flex items-center justify-between text-[13px]">
              <span className="text-slate-400">مبلغ کل</span>
              <span className="font-black text-neon-400">
                {formatToman(
                  (Number(String(quoteForm.labor).replace(/[^\d]/g, '')) || 0) +
                    (Number(String(quoteForm.parts).replace(/[^\d]/g, '')) || 0),
                )}
              </span>
            </p>
          </div>
        </div>
      </Modal>

      <ExtraModal request={r} open={extraOpen} onClose={() => setExtraOpen(false)} onDone={refetch} />
      <ProgressModal
        request={r}
        open={progressOpen}
        onClose={() => setProgressOpen(false)}
        onDone={refetch}
      />
      <FinishModal
        request={r}
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        onDone={refetch}
      />
      <ConfirmDialog
        open={cashOpen}
        onClose={() => setCashOpen(false)}
        onConfirm={() => confirmCash(true)}
        danger={false}
        title="تایید دریافت وجه نقد"
        confirmLabel="بله، دریافت کردم"
        message="با تایید، معادل کمیسیون این مبلغ به بدهی شما اضافه می‌شود و تا پرداخت آن در سایت، نمی‌توانید کار جدید بپذیرید."
      />
    </>
  )
}

/* ------------------------------------------------------ درخواست هزینه اضافه */

function ExtraModal({ request, open, onClose, onDone }) {
  const { user } = useAuth()
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const { run, loading } = useAction(requestService.requestExtra)

  const submit = async () => {
    if (!Number(amount) || Number(amount) < 10000) return toast.error('مبلغ معتبر وارد کن.')
    if (reason.trim().length < 10) return toast.error('دلیل افزایش هزینه را توضیح بده.')
    try {
      await run(request.id, user.id, { amount: Number(amount), reason })
      toast.success('درخواست هزینه‌ی اضافه برای مشتری ارسال شد.')
      setAmount('')
      setReason('')
      onClose()
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="درخواست هزینه بیشتر"
      description="پس از بازدید، اگر کار بیش از برآورد اولیه بود، مبلغ اضافه را ثبت کن."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            انصراف
          </Button>
          <Button variant="amber" onClick={submit} loading={loading}>
            ارسال به مشتری
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="مبلغ اضافه (تومان)"
          required
          inputMode="numeric"
          dir="ltr"
          className="text-left text-lg font-bold"
          suffix="تومان"
          placeholder="مثلاً 300,000"
          value={formatInputNumber(amount)}
          onChange={(e) => setAmount(toEnglishDigits(e.target.value).replace(/\D/g, ''))}
        />
        <Textarea
          label="توضیح دلیل افزایش"
          required
          rows={4}
          placeholder="مثلاً: پس از بازدید مشخص شد شیر اصلی هم باید تعویض شود…"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <p className="rounded-xl border border-ink-700 bg-ink-850/50 p-3.5 text-[11.5px] leading-6 text-slate-500">
          مبلغ فعلی: {formatToman(request.final_price)} — پس از تایید مشتری، این
          مبلغ افزوده می‌شود.
        </p>
      </div>
    </Modal>
  )
}

/* ---------------------------------------------------------- به‌روزرسانی پیشرفت */

function ProgressModal({ request, open, onClose, onDone }) {
  const { user } = useAuth()
  const [progress, setProgress] = useState(request.progress ?? 10)
  const [note, setNote] = useState('')
  const { run, loading } = useAction(requestService.updateProgress)

  const submit = async () => {
    try {
      await run(request.id, user.id, { progress: Number(progress), note })
      toast.success('پیشرفت به‌روزرسانی شد.')
      setNote('')
      onClose()
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="به‌روزرسانی پیشرفت"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            انصراف
          </Button>
          <Button onClick={submit} loading={loading}>
            ثبت
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <div className="flex items-center justify-between">
            <label className="text-[13px] font-medium text-slate-300">درصد پیشرفت</label>
            <span className="text-[15px] font-black text-neon-400">
              {Number(progress).toLocaleString('fa-IR')}٪
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={99}
            value={progress}
            onChange={(e) => setProgress(e.target.value)}
            className="mt-3 w-full accent-[var(--color-neon-500)]"
          />
          <p className="mt-2 text-[11px] text-slate-500">
            برای اتمام کامل، از دکمه‌ی «پایان کار» استفاده کن.
          </p>
        </div>
        <Textarea
          label="توضیح (اختیاری)"
          rows={3}
          placeholder="مثلاً: لوله‌کشی انجام شد، فردا تست نهایی…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ پایان کار */

function FinishModal({ request, open, onClose, onDone }) {
  const { user } = useAuth()
  const [note, setNote] = useState('')
  const { run, loading } = useAction(requestService.finishJob)

  const submit = async () => {
    try {
      await run(request.id, user.id, { note })
      toast.success('کار به پایان رسید و سهم تو آزاد شد.')
      onClose()
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="اعلام پایان کار"
      description="هزینه از قبل پرداخت شده؛ با پایان کار سهم تو آزاد می‌شود."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            انصراف
          </Button>
          <Button variant="success" onClick={submit} loading={loading}>
            <CheckCircle2 className="size-4" />
            پایان کار
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-lime-glow/25 bg-lime-glow/[.06] p-3.5">
          <Wallet className="mt-0.5 size-4 shrink-0 text-lime-glow" />
          <p className="text-[12px] leading-6 text-slate-400">
            با ثبت پایان کار، سهم خالص تو ({formatToman(request.technician_net)}) به کیف
            پول اضافه می‌شود. اگر تسویه نقدی باشد، باید کمیسیون آن را در سایت پرداخت کنی.
          </p>
        </div>
        <Textarea
          label="توضیح نهایی (اختیاری)"
          rows={3}
          placeholder="خلاصه‌ای از کاری که انجام شد…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
    </Modal>
  )
}

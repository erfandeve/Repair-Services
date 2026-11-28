import { useState } from 'react'
import { BadgeCheck, Check, FileText, MapPin, Phone, ShieldX, Star, X } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  PageLoader,
  Rating,
  Tabs,
  Textarea,
} from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { VerificationStatus } from '@/components/panel/StatusBadge'
import { useApi, useAction } from '@/hooks/useApi'
import * as adminService from '@/services/adminService'
import { toast } from '@/store/toastStore'
import { formatNumber } from '@/lib/utils'


const TABS = [
  { value: 'pending', label: 'در انتظار تایید' },
  { value: 'approved', label: 'تاییدشده' },
  { value: 'rejected', label: 'ردشده' },
  { value: 'all', label: 'همه' },
]

export default function AdminTechnicians() {
  const [status, setStatus] = useState('pending')
  const [selected, setSelected] = useState(null)

  /*
   * مدارک در لیست برگردانده نمی‌شوند (base64 و سنگین‌اند)، پس هنگام باز کردن
   * جزئیات، نسخه‌ی کامل از سرور گرفته می‌شود.
   */
  const openTechnician = async (t) => {
    setSelected(t)
    try {
      const full = await adminService.getTechnician(t.id)
      setSelected(full)
    } catch {
      /* اگر نشد، همان خلاصه نمایش داده می‌شود */
    }
  }
  const { data: technicians, loading, refetch } = useApi(
    () => adminService.listTechnicians({ verification_status: status }),
    [status],
  )

  const counts = useApi(() => adminService.listTechnicians({ verification_status: 'pending' }), [])

  return (
    <>
      <PanelHeader
        title="تایید متخصصان"
        description="مدارک متخصصان را بررسی و حساب آن‌ها را فعال یا رد کنید."
      />

      <Tabs
        tabs={TABS.map((t) =>
          t.value === 'pending' ? { ...t, count: counts.data?.length } : t,
        )}
        value={status}
        onChange={setStatus}
        className="mb-6"
      />

      {loading ? (
        <PageLoader />
      ) : technicians?.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {technicians.map((t) => (
            <Card key={t.id} className="flex flex-col">
              <div className="flex items-start gap-3.5">
                <img src={t.avatar} alt="" className="size-14 rounded-2xl border border-ink-600" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[14.5px] font-bold text-slate-100">{t.name}</p>
                    <VerificationStatus status={t.verification_status} />
                  </div>
                  <p dir="ltr" className="mt-1 text-right font-mono text-[11.5px] text-slate-500">
                    {t.phone}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {t.categories.map((c) => (
                      <Badge key={c.id} tone="slate">
                        {c.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <p className="mt-3.5 line-clamp-2 text-[12.5px] leading-6 text-slate-400">{t.bio}</p>

              <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-slate-500">
                <span>{formatNumber(t.experience_years)} سال سابقه</span>
                <span className="flex items-center gap-1">
                  <MapPin className="size-3" />
                  {t.cities.join('، ')}
                </span>
                <span className="flex items-center gap-1">
                  <FileText className="size-3" />
                  {formatNumber(t.documents_count ?? t.documents?.length ?? 0)} مدرک
                </span>
              </div>

              <div className="mt-4 border-t border-ink-700/70 pt-4">
                <Button variant="secondary" className="w-full" onClick={() => openTechnician(t)}>
                  بررسی مدارک و پرونده
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState icon={BadgeCheck} title="متخصصی در این وضعیت نیست" />
      )}

      <ReviewModal
        technician={selected}
        onClose={() => setSelected(null)}
        onDone={() => {
          refetch()
          counts.refetch()
        }}
      />
    </>
  )
}

function ReviewModal({ technician, onClose, onDone }) {
  const [note, setNote] = useState('')
  const [lightbox, setLightbox] = useState(null)
  const { run, loading } = useAction(adminService.setVerification)

  if (!technician) return null
  const t = technician

  const decide = async (verdict) => {
    if (verdict === 'rejected' && note.trim().length < 5) {
      return toast.error(
        t.verification_status === 'approved'
          ? 'دلیل لغو تایید را بنویسید (حداقل ۵ کاراکتر).'
          : 'دلیل رد را برای متخصص بنویسید (حداقل ۵ کاراکتر).',
      )
    }
    try {
      await run(t.id, verdict, note)
      toast.success(
        verdict === 'approved'
          ? 'متخصص تایید و فعال شد.'
          : t.verification_status === 'approved'
            ? 'تایید متخصص لغو شد.'
            : 'مدارک رد شد.',
      )
      setNote('')
      onClose()
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  return (
    <>
      <Modal
        open={Boolean(technician)}
        onClose={onClose}
        title={`پرونده‌ی ${t.name}`}
        description={t.phone}
        size="lg"
        footer={
          t.verification_status !== 'approved' ? (
            <>
              <Button variant="danger" onClick={() => decide('rejected')} loading={loading}>
                <ShieldX className="size-4" />
                رد مدارک
              </Button>
              <Button variant="success" onClick={() => decide('approved')} loading={loading}>
                <Check className="size-4" />
                تایید و فعال‌سازی
              </Button>
            </>
          ) : (
            <Button variant="danger" onClick={() => decide('rejected')} loading={loading}>
              لغو تایید
            </Button>
          )
        }
      >
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            <img src={t.avatar} alt="" className="size-16 rounded-2xl border border-ink-600" />
            <div>
              <p className="text-[15px] font-bold text-slate-100">{t.name}</p>
              <div className="mt-1.5">
                <Rating value={t.rating} count={t.reviews_count} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'سابقه', value: `${formatNumber(t.experience_years)} سال` },
              { label: 'کار انجام‌شده', value: formatNumber(t.jobs_done) },
              { label: 'تخصص‌ها', value: formatNumber(t.categories.length) },
              { label: 'شهرها', value: formatNumber(t.cities.length) },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-ink-700 bg-ink-850/50 p-3 text-center">
                <p className="text-[15px] font-black text-slate-100">{s.value}</p>
                <p className="mt-1 text-[10.5px] text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>

          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-slate-400">معرفی و سوابق</p>
            <p className="text-[13px] leading-7 text-slate-300">{t.bio}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="mb-2 text-[12px] font-semibold text-slate-400">تخصص‌ها</p>
              <div className="flex flex-wrap gap-1.5">
                {t.categories.map((c) => (
                  <Badge key={c.id} tone="neon">
                    {c.name}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-[12px] font-semibold text-slate-400">مناطق تحت پوشش</p>
              <p className="text-[12.5px] leading-6 text-slate-300">{t.cities.join('، ')}</p>
            </div>
          </div>

          {/* هویت */}
          <div className="rounded-xl border border-ink-700 bg-ink-900/40 p-3">
            <p className="text-[11px] text-slate-500">کد ملی</p>
            <p dir="ltr" className="mt-1 text-left text-[13px] font-bold text-slate-100">
              {t.national_code ?? '—'}
            </p>
          </div>

          {/* مدارک */}
          <div>
            <p className="mb-2.5 text-[12px] font-semibold text-slate-400">مدارک بارگذاری‌شده</p>
            {t.documents?.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {t.documents.map((doc, i) => (
                  <button
                    key={i}
                    onClick={() => setLightbox(doc)}
                    className="overflow-hidden rounded-xl border border-ink-600 text-right transition hover:border-neon-500/50"
                  >
                    <img
                      src={doc.file}
                      alt={doc.label ?? doc.name}
                      className="aspect-video w-full object-cover"
                    />
                    <p className="truncate p-2 text-[11px] text-slate-300">
                      {doc.label ?? doc.name}
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-amber-glow/30 bg-amber-glow/[.05] p-3 text-[12px] text-amber-glow">
                این متخصص مدرکی بارگذاری نکرده است.
              </p>
            )}

            {/* مدارک ناقص باید پیش از تایید به چشم بیاید */}
            {t.missing_documents?.length > 0 && (
              <p className="mt-3 rounded-xl border border-rose-glow/30 bg-rose-glow/[.06] p-3 text-[12px] leading-6 text-rose-glow">
                مدارک بارگذاری‌نشده: {t.missing_documents.join('، ')}
              </p>
            )}
          </div>

          {/*
            این فیلد باید همیشه باشد: برای متخصصِ تاییدشده هم دکمه‌ی «لغو تایید»
            دلیل می‌خواهد، و اگر فیلد نباشد ادمین در بن‌بست می‌ماند.
          */}
          <Textarea
            label={
              t.verification_status === 'approved'
                ? 'دلیل لغو تایید (به متخصص نمایش داده می‌شود)'
                : 'یادداشت / دلیل رد (به متخصص نمایش داده می‌شود)'
            }
            rows={2}
            placeholder={
              t.verification_status === 'approved'
                ? 'مثلاً: مدارک منقضی شده و نیاز به بارگذاری مجدد دارد…'
                : 'مثلاً: تصویر کارت مهارت واضح نیست…'
            }
            hint="برای رد یا لغو تایید، نوشتن دلیل الزامی است."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </Modal>

      <Modal open={Boolean(lightbox)} onClose={() => setLightbox(null)} title={lightbox?.name} size="lg">
        <img src={lightbox?.file} alt="" className="w-full rounded-xl" />
      </Modal>
    </>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Banknote, Check, Receipt, X } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageLoader,
  Tabs,
  Textarea,
} from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { useApi, useAction } from '@/hooks/useApi'
import * as adminService from '@/services/adminService'
import { toast } from '@/store/toastStore'
import { formatDateTime, formatToman } from '@/lib/utils'

const TABS = [
  { value: 'pending', label: 'در انتظار بررسی' },
  { value: 'paid', label: 'واریز شده' },
  { value: 'rejected', label: 'رد شده' },
  { value: '', label: 'همه' },
]

const STATUS = {
  pending: { label: 'در انتظار بررسی', tone: 'amber' },
  paid: { label: 'واریز شد', tone: 'lime' },
  rejected: { label: 'رد شد', tone: 'rose' },
}

export default function AdminWithdrawals() {
  const [status, setStatus] = useState('pending')
  const [selected, setSelected] = useState(null)
  const [action, setAction] = useState('paid')
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')

  const { data: items, loading, refetch } = useApi(
    () => adminService.listWithdrawals({ status: status || undefined }),
    [status],
  )
  const resolve = useAction(adminService.resolveWithdrawal)

  const open = (w, act) => {
    setSelected(w)
    setAction(act)
    setReference('')
    setNote('')
  }

  const submit = async () => {
    if (action === 'rejected' && !note.trim()) {
      toast.error('برای رد کردن، دلیل را بنویس تا برای استادکار ارسال شود.')
      return
    }
    try {
      await resolve.run(selected.id, {
        action,
        reference: reference.trim() || undefined,
        admin_note: note.trim() || undefined,
      })
      toast.success(
        action === 'paid'
          ? 'تسویه ثبت شد و به استادکار اطلاع داده شد.'
          : 'درخواست رد شد و مبلغ به موجودی استادکار بازگشت.',
      )
      setSelected(null)
      refetch()
    } catch (err) {
      toast.error(err.message ?? 'ثبت نتیجه ناموفق بود.')
    }
  }

  return (
    <>
      <PanelHeader
        title="تسویه‌ی بانکی استادکاران"
        description="درخواست‌های برداشت موجودی. مبلغ هنگام ثبت درخواست از موجودی کسر و رزرو می‌شود؛ رد کردن آن را برمی‌گرداند."
      />

      <Tabs tabs={TABS} value={status} onChange={setStatus} className="mb-6" />

      {loading ? (
        <PageLoader />
      ) : items?.length ? (
        <div className="space-y-3.5">
          {items.map((w) => (
            <Card key={w.id} className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[15px] font-black text-lime-glow">
                    {formatToman(w.amount)}
                  </span>
                  <Badge tone={STATUS[w.status]?.tone}>{STATUS[w.status]?.label}</Badge>
                </div>
                <p className="mt-1.5 text-[13px] font-semibold text-slate-200">
                  {w.technician_name}
                  <span className="mr-2 font-mono text-[12px] font-normal text-slate-500">
                    {w.technician_phone}
                  </span>
                </p>
                <p className="mt-1 font-mono text-[12.5px] text-slate-400" dir="ltr">
                  IR{w.iban}
                </p>
                <p className="mt-1 text-[12px] text-slate-500">
                  صاحب حساب: {w.holder_name} — ثبت: {formatDateTime(w.created_at)}
                </p>
                {w.reference && (
                  <p className="mt-1 text-[12px] text-lime-glow/90">پیگیری: {w.reference}</p>
                )}
                {w.admin_note && (
                  <p className="mt-1 text-[12px] text-slate-500">یادداشت: {w.admin_note}</p>
                )}

                {/*
                  قبل از واریز باید بشود چک کرد که این مبلغ واقعاً طلبِ اوست:
                  کارها، تاریخ‌ها و کمیسیونِ همین استادکار.
                */}
                <Link
                  to={`/admin/finance?tab=technicians&tech=${w.technician_id}`}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-electric-400 transition hover:text-neon-400"
                >
                  <Receipt className="size-3.5" />
                  دیدن ریز کارها و کمیسیون این استادکار
                </Link>
              </div>

              {w.status === 'pending' && (
                <div className="flex gap-2">
                  <Button size="sm" variant="success" onClick={() => open(w, 'paid')}>
                    <Check className="size-4" />
                    واریز شد
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => open(w, 'rejected')}>
                    <X className="size-4" />
                    رد کن
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Banknote}
          title="درخواستی نیست"
          description="هیچ درخواست تسویه‌ای در این وضعیت ثبت نشده است."
        />
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={action === 'paid' ? 'تایید واریز' : 'رد درخواست تسویه'}
        description={
          selected
            ? `${selected.technician_name} — ${formatToman(selected.amount)} به شبای IR${selected.iban}`
            : ''
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelected(null)}>
              انصراف
            </Button>
            <Button
              variant={action === 'paid' ? 'success' : 'danger'}
              onClick={submit}
              loading={resolve.loading}
            >
              {action === 'paid' ? 'ثبت واریز' : 'رد کن'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {action === 'paid' ? (
            <>
              <Input
                label="شماره پیگیری واریز"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                hint="برای استادکار نمایش داده می‌شود."
              />
              <p className="rounded-xl border border-amber-glow/25 bg-amber-glow/8 p-3 text-[12px] leading-7 text-amber-glow">
                واریز را ابتدا در بانک انجام بده، بعد اینجا ثبت کن. این دکمه پولی جابه‌جا نمی‌کند و
                فقط وضعیت را ثبت می‌کند.
              </p>
            </>
          ) : (
            <Textarea
              label="دلیل رد"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              hint="برای استادکار ارسال می‌شود. مبلغ به موجودی او برمی‌گردد."
              required
            />
          )}
        </div>
      </Modal>
    </>
  )
}

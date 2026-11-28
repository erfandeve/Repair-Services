import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Banknote,
  CalendarDays,
  Coins,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react'
import { Badge, Button, Card, EmptyState, Input, Modal, PageLoader, Table } from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { useAuth } from '@/store/authStore'
import { useApi, useAction } from '@/hooks/useApi'
import * as technicianService from '@/services/technicianService'
import * as paymentService from '@/services/paymentService'
import { toast } from '@/store/toastStore'
import { formatDate, formatToman } from '@/lib/utils'

export default function TechnicianWallet() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: earnings, loading, refetch } = useApi(
    () => technicianService.getEarnings(user.id),
    [user.id],
  )
  const { data: withdrawals, refetch: refetchWithdrawals } = useApi(
    () => technicianService.listWithdrawals(),
    [],
  )
  const payCommission = useAction(paymentService.initiateCommission)
  const submitWithdrawal = useAction(technicianService.requestWithdrawal)

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ amount: '', iban: '', holder_name: '' })
  const [formError, setFormError] = useState({})

  if (loading) return <PageLoader />

  const goPayCommission = async () => {
    try {
      const { redirect_url } = await payCommission.run({ technician_user_id: user.id })
      paymentService.goToPayment(redirect_url, navigate)
    } catch (err) {
      toast.error(err.message ?? 'خطا در شروع پرداخت.')
    }
  }


  const pendingWithdrawal = (withdrawals ?? []).find((w) => w.status === 'pending')

  const openWithdrawal = () => {
    setForm({
      amount: String(earnings.balance || ''),
      iban: earnings.iban ?? '',
      holder_name: earnings.bank_holder_name ?? user.name ?? '',
    })
    setFormError({})
    setModalOpen(true)
  }

  const doWithdraw = async () => {
    const amount = Number(String(form.amount).replace(/[^\d]/g, ''))
    const iban = String(form.iban).replace(/[^\d]/g, '')
    const errs = {}
    if (!amount || amount < 100000) errs.amount = 'حداقل مبلغ تسویه ۱۰۰٬۰۰۰ تومان است.'
    else if (amount > earnings.balance) errs.amount = 'بیشتر از موجودی قابل برداشت است.'
    if (iban.length !== 24) errs.iban = 'شماره شبا باید ۲۴ رقم باشد (بدون IR).'
    if (!form.holder_name || form.holder_name.trim().length < 3) errs.holder_name = 'نام صاحب حساب را کامل وارد کن.'
    setFormError(errs)
    if (Object.keys(errs).length) return

    try {
      await submitWithdrawal.run({ amount, iban, holder_name: form.holder_name.trim() })
      toast.success('درخواست تسویه ثبت شد. پس از بررسی، مبلغ به حسابت واریز می‌شود.')
      setModalOpen(false)
      refetch()
      refetchWithdrawals()
    } catch (err) {
      toast.error(err.message ?? 'ثبت درخواست تسویه ناموفق بود.')
    }
  }

  const cards = [
    { icon: WalletIcon, label: 'موجودی قابل برداشت', value: earnings.balance, tone: '#35d07f' },
    { icon: TrendingUp, label: 'درآمد این ماه', value: earnings.this_month, tone: '#22e1ff' },
    { icon: CalendarDays, label: 'در جریان (تخمینی)', value: earnings.pending, tone: '#2e7dff' },
    { icon: Coins, label: 'کل کمیسیون پرداختی', value: earnings.fees, tone: '#f5a524' },
  ]

  const columns = [
    { key: 'title', label: 'کار', render: (h) => <span className="font-semibold text-slate-200">{h.title}</span> },
    { key: 'amount', label: 'مبلغ کل', render: (h) => formatToman(h.amount) },
    {
      key: 'share',
      label: 'سهم تو',
      render: (h) => <span className="font-bold text-lime-glow">{formatToman(h.share)}</span>,
    },
    {
      key: 'method',
      label: 'روش پرداخت',
      render: (h) => (
        <Badge tone={h.method === 'cash' ? 'amber' : 'neon'}>
          {h.method === 'cash' ? 'نقدی' : 'آنلاین'}
        </Badge>
      ),
    },
    { key: 'settled_at', label: 'تاریخ', render: (h) => formatDate(h.settled_at) },
  ]

  return (
    <>
      <PanelHeader title="کیف پول و درآمد" description="موجودی، درآمد و بدهی کمیسیون تو." />

      {/* بدهی کمیسیون */}
      {earnings.commission_due > 0 && (
        <Card className="mb-6 border-rose-glow/40 bg-rose-glow/[.07]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-rose-glow/15 text-rose-glow">
              <AlertTriangle className="size-5.5" />
            </span>
            <div className="min-w-[12rem] flex-1">
              <p className="text-[14px] font-bold text-rose-glow">
                بدهی کمیسیون: {formatToman(earnings.commission_due)}
              </p>
              <p className="mt-1.5 text-[12.5px] leading-6 text-slate-400">
                این مبلغ بابت کمیسیون کارهایی است که نقدی پرداخت شده‌اند. تا پرداخت آن،{' '}
                <span className="font-bold text-rose-glow">نمی‌توانید کار جدید بپذیرید</span>.
              </p>
            </div>
            <Button variant="danger" loading={payCommission.loading} onClick={goPayCommission}>
              <Banknote className="size-4" />
              پرداخت کمیسیون
            </Button>
          </div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <span
              className="grid size-11 place-items-center rounded-xl border"
              style={{
                color: c.tone,
                borderColor: `${c.tone}40`,
                background: `${c.tone}12`,
                boxShadow: `0 0 24px -12px ${c.tone}`,
              }}
            >
              <c.icon className="size-5" />
            </span>
            <p className="mt-4 text-[11.5px] text-slate-500">{c.label}</p>
            <p className="mt-1 text-lg font-black text-slate-100">{formatToman(c.value)}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[12px] text-slate-500">موجودی قابل برداشت</p>
          <p className="mt-1 text-2xl font-black text-lime-glow">{formatToman(earnings.balance)}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Button
            variant="success"
            onClick={openWithdrawal}
            disabled={earnings.balance <= 0 || !!pendingWithdrawal || earnings.is_blocked}
          >
            درخواست تسویه به حساب بانکی
          </Button>
          {pendingWithdrawal && (
            <p className="text-[11.5px] text-amber-400">
              یک درخواست {formatToman(pendingWithdrawal.amount)} در انتظار بررسی است.
            </p>
          )}
          {!pendingWithdrawal && earnings.is_blocked && (
            <p className="text-[11.5px] text-rose-glow/90">
              تا تسویه‌ی بدهی کمیسیون امکان برداشت نیست.
            </p>
          )}
          {!pendingWithdrawal && !earnings.is_blocked && earnings.balance <= 0 && (
            <p className="text-[11.5px] text-slate-500">موجودی قابل برداشتی نداری.</p>
          )}
        </div>
      </Card>

      <div className="mt-8">
        <h2 className="mb-4 text-base font-bold text-slate-100">تاریخچه درآمد</h2>
        <Table
          columns={columns}
          rows={earnings.history}
          keyField="request_id"
          empty={
            <EmptyState icon={WalletIcon} title="هنوز درآمدی ثبت نشده" description="پس از تکمیل اولین کار، اینجا نمایش داده می‌شود." />
          }
        />
      </div>

      {/* تاریخچه‌ی درخواست‌های تسویه */}
      {withdrawals?.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-4 text-base font-bold text-slate-100">درخواست‌های تسویه</h2>
          <Table
            columns={[
              { key: 'created_at', label: 'تاریخ', render: (w) => formatDate(w.created_at) },
              { key: 'amount', label: 'مبلغ', render: (w) => formatToman(w.amount) },
              {
                key: 'iban',
                label: 'شبا',
                render: (w) => <span className="font-mono text-[12px] text-slate-400">IR{w.iban}</span>,
              },
              {
                key: 'status',
                label: 'وضعیت',
                render: (w) => (
                  <Badge tone={w.status === 'paid' ? 'lime' : w.status === 'rejected' ? 'rose' : 'amber'}>
                    {w.status === 'paid' ? 'واریز شد' : w.status === 'rejected' ? 'رد شد' : 'در انتظار بررسی'}
                  </Badge>
                ),
              },
              {
                key: 'note',
                label: 'توضیح',
                render: (w) => (
                  <span className="text-[12px] text-slate-500">
                    {w.reference ? `پیگیری: ${w.reference}` : (w.admin_note ?? '—')}
                  </span>
                ),
              },
            ]}
            rows={withdrawals}
          />
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="درخواست تسویه به حساب بانکی"
        description={`موجودی قابل برداشت: ${formatToman(earnings.balance)}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              انصراف
            </Button>
            <Button variant="success" onClick={doWithdraw} loading={submitWithdrawal.loading}>
              ثبت درخواست
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="مبلغ (تومان)"
            inputMode="numeric"
            value={form.amount}
            onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            error={formError.amount}
            hint="حداقل ۱۰۰٬۰۰۰ تومان"
            required
          />
          <Input
            label="شماره شبا (۲۴ رقم، بدون IR)"
            inputMode="numeric"
            dir="ltr"
            placeholder="123456789012345678901234"
            value={form.iban}
            onChange={(e) => setForm((f) => ({ ...f, iban: e.target.value }))}
            error={formError.iban}
            required
          />
          <Input
            label="نام صاحب حساب"
            value={form.holder_name}
            onChange={(e) => setForm((f) => ({ ...f, holder_name: e.target.value }))}
            error={formError.holder_name}
            hint="باید دقیقاً با نام صاحب حساب بانکی یکی باشد."
            required
          />
          <p className="rounded-xl border border-ink-700 bg-ink-850/60 p-3 text-[12px] leading-7 text-slate-400">
            مبلغ بلافاصله از موجودی قابل برداشت تو کسر و رزرو می‌شود. پس از بررسی و واریز توسط
            پشتیبانی، وضعیت به «واریز شد» تغییر می‌کند. اگر درخواست رد شود، مبلغ به موجودی‌ات
            برمی‌گردد.
          </p>
        </div>
      </Modal>
    </>
  )
}

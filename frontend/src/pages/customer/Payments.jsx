import { Link } from 'react-router-dom'
import { Receipt, Wallet } from 'lucide-react'
import { Card, EmptyState, PageLoader, Table } from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { PaymentStatus } from '@/components/panel/StatusBadge'
import { useAuth } from '@/store/authStore'
import { useApi } from '@/hooks/useApi'
import * as paymentService from '@/services/paymentService'
import { formatDateTime, formatToman } from '@/lib/utils'

export default function Payments() {
  const { user } = useAuth()
  const { data: payments, loading } = useApi(() => paymentService.listUserPayments(user.id), [user.id])

  if (loading) return <PageLoader />

  const total = (payments ?? [])
    .filter((p) => p.status === 'success')
    .reduce((s, p) => s + p.amount, 0)

  const columns = [
    {
      key: 'ref_code',
      label: 'کد پیگیری',
      render: (p) => (
        <span dir="ltr" className="font-mono text-[12px] text-slate-300">
          {p.ref_code}
        </span>
      ),
    },
    {
      key: 'request',
      label: 'بابت',
      render: (p) =>
        p.request ? (
          <Link
            to={`/panel/requests/${p.request.id}`}
            className="text-[12.5px] font-semibold text-slate-200 transition hover:text-neon-400"
          >
            {p.request.title}
          </Link>
        ) : (
          '—'
        ),
    },
    {
      key: 'amount',
      label: 'مبلغ',
      render: (p) => (
        <span className="font-bold text-neon-400">{formatToman(p.amount)}</span>
      ),
    },
    {
      key: 'card',
      label: 'کارت',
      render: (p) => (
        <span dir="ltr" className="font-mono text-[11.5px] text-slate-500">
          {p.card_mask ?? '—'}
        </span>
      ),
    },
    {
      key: 'created_at',
      label: 'تاریخ',
      render: (p) => <span className="text-[12px] text-slate-400">{formatDateTime(p.created_at)}</span>,
    },
    { key: 'status', label: 'وضعیت', render: (p) => <PaymentStatus status={p.status} /> },
  ]

  return (
    <>
      <PanelHeader title="پرداخت‌ها و رسیدها" description="تاریخچه کامل تراکنش‌های تو." />

      <Card className="mb-6 flex items-center gap-4">
        <span className="grid size-12 place-items-center rounded-xl border border-lime-glow/30 bg-lime-glow/10 text-lime-glow">
          <Wallet className="size-5" />
        </span>
        <div>
          <p className="text-[11.5px] text-slate-500">مجموع پرداخت موفق</p>
          <p className="mt-0.5 text-lg font-black text-slate-100">{formatToman(total)}</p>
        </div>
      </Card>

      <Table
        columns={columns}
        rows={payments ?? []}
        empty={
          <EmptyState
            icon={Receipt}
            title="هنوز پرداختی نداشته‌ای"
            description="پس از پذیرش درخواست توسط متخصص، پرداخت انجام می‌شود."
          />
        }
      />
    </>
  )
}

import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Hammer,
  Plus,
  Wallet,
} from 'lucide-react'
import { Button, Card, EmptyState, PageLoader, ProgressBar } from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { RequestStatus } from '@/components/panel/StatusBadge'
import { useAuth } from '@/store/authStore'
import { useApi } from '@/hooks/useApi'
import * as requestService from '@/services/requestService'
import * as paymentService from '@/services/paymentService'
import { formatToman, timeAgo } from '@/lib/utils'
import { REQUEST_STATUS } from '@/lib/constants'

export default function CustomerDashboard() {
  const { user } = useAuth()
  const { data: res, loading } = useApi(
    () => requestService.listCustomerRequests(user.id, { per_page: 100 }),
    [user.id],
  )
  const { data: payments } = useApi(() => paymentService.listUserPayments(user.id), [user.id])

  if (loading) return <PageLoader />

  const requests = res?.data ?? []
  const active = requests.filter((r) =>
    [REQUEST_STATUS.ACCEPTED, REQUEST_STATUS.PAID, REQUEST_STATUS.IN_PROGRESS].includes(r.status),
  )
  // درخواست‌هایی که منتظر پرداخت مشتری‌اند (هزینه‌ی کار یا هزینه‌ی اضافه)
  const awaitingPayment = requests.filter(
    (r) =>
      (r.status === REQUEST_STATUS.ACCEPTED && r.settlement?.status !== 'awaiting_confirm') ||
      ([REQUEST_STATUS.PAID, REQUEST_STATUS.IN_PROGRESS].includes(r.status) && r.amount_due > 0),
  )
  const completed = requests.filter((r) => r.status === REQUEST_STATUS.COMPLETED)
  const spent = (payments ?? [])
    .filter((p) => p.status === 'success')
    .reduce((s, p) => s + p.amount, 0)

  const stats = [
    { icon: ClipboardList, label: 'کل درخواست‌ها', value: requests.length, tone: '#22e1ff' },
    { icon: Hammer, label: 'در جریان', value: active.length, tone: '#2e7dff' },
    { icon: CheckCircle2, label: 'انجام‌شده', value: completed.length, tone: '#35d07f' },
    { icon: Wallet, label: 'مجموع پرداخت', value: formatToman(spent), tone: '#f5a524', isText: true },
  ]

  return (
    <>
      <PanelHeader
        title={`سلام ${user.name.split(' ')[0]} 👋`}
        description="خلاصه‌ی وضعیت درخواست‌های تعمیر تو."
        action={
          <Button to="/panel/requests/new">
            <Plus className="size-4" />
            درخواست جدید
          </Button>
        }
      />

      {/* آمار */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="flex items-center gap-4">
            <span
              className="grid size-12 shrink-0 place-items-center rounded-xl border"
              style={{
                color: s.tone,
                borderColor: `${s.tone}40`,
                background: `${s.tone}12`,
                boxShadow: `0 0 24px -12px ${s.tone}`,
              }}
            >
              <s.icon className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11.5px] text-slate-500">{s.label}</p>
              <p className="mt-0.5 truncate text-lg font-black text-slate-100">
                {s.isText ? s.value : s.value.toLocaleString('fa-IR')}
              </p>
            </div>
          </Card>
        ))}
      </div>

      {/* هشدار پرداخت معلق */}
      {awaitingPayment.length > 0 && (
        <Card className="mt-6 border-amber-glow/30 bg-amber-glow/[.05]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-glow/12 text-amber-glow">
              <CreditCard className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-bold text-amber-glow">
                {awaitingPayment.length.toLocaleString('fa-IR')} درخواست در انتظار پرداخت
              </p>
              <p className="mt-1 text-[12.5px] text-slate-400">
                متخصص کار را پذیرفته؛ تا وقتی پرداخت انجام نشود کار شروع نمی‌شود.
              </p>
            </div>
            <Button to={`/panel/requests/${awaitingPayment[0].id}`} variant="amber" size="sm">
              پرداخت کن
              <ArrowLeft className="size-3.5" />
            </Button>
          </div>
        </Card>
      )}

      {/* کارهای در جریان */}
      <div className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-100">درخواست‌های در جریان</h2>
          <Link
            to="/panel/requests"
            className="flex items-center gap-1 text-[12.5px] font-semibold text-neon-400 hover:underline"
          >
            همه درخواست‌ها
            <ArrowLeft className="size-3.5" />
          </Link>
        </div>

        {active.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {active.map((r) => (
              <Link key={r.id} to={`/panel/requests/${r.id}`}>
                <Card hover className="h-full">
                  <div className="flex items-start gap-3.5">
                    <IconTile name={r.category?.icon} color={r.category?.color} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-1 text-[14px] font-bold text-slate-100">
                          {r.title}
                        </h3>
                        <RequestStatus status={r.status} dot />
                      </div>
                      <p className="mt-1.5 text-[11.5px] text-slate-500">
                        {r.category?.name} • {timeAgo(r.created_at)}
                      </p>

                      {r.technician && (
                        <div className="mt-3 flex items-center gap-2">
                          <img
                            src={r.technician.avatar}
                            alt=""
                            className="size-6 rounded-lg border border-ink-600"
                          />
                          <span className="text-[12px] text-slate-400">
                            {r.technician.name}
                          </span>
                        </div>
                      )}

                      {r.status === REQUEST_STATUS.IN_PROGRESS && (
                        <div className="mt-3.5">
                          <ProgressBar value={r.progress} showLabel />
                        </div>
                      )}

                      <div className="mt-3.5 flex items-center justify-between border-t border-ink-700/70 pt-3">
                        <span className="text-[11px] text-slate-500">مبلغ نهایی</span>
                        <span className="text-[13px] font-black text-neon-400">
                          {formatToman(r.final_price)}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Clock}
            title="درخواست فعالی نداری"
            description="اولین درخواست تعمیرت را ثبت کن تا متخصصان منطقه‌ات آن را ببینند."
            action={
              <Button to="/panel/requests/new">
                <Plus className="size-4" />
                ثبت درخواست تعمیر
              </Button>
            }
          />
        )}
      </div>
    </>
  )
}

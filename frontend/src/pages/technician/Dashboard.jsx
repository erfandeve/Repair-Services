import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Hammer,
  Star,
  Wallet,
  Zap,
} from 'lucide-react'
import { Button, Card, EmptyState, PageLoader, Switch } from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { RequestStatus } from '@/components/panel/StatusBadge'
import { useAuth } from '@/store/authStore'
import { useApi, useAction } from '@/hooks/useApi'
import * as requestService from '@/services/requestService'
import * as technicianService from '@/services/technicianService'
import { toast } from '@/store/toastStore'
import { formatToman, timeAgo } from '@/lib/utils'
import { REQUEST_STATUS } from '@/lib/constants'

export default function TechnicianDashboard() {
  const { user, refresh } = useAuth()
  const { data: earnings, loading, refetch } = useApi(
    () => technicianService.getEarnings(user.id),
    [user.id],
  )
  const { data: available } = useApi(() => requestService.listAvailableRequests(user.id), [user.id])
  const { data: jobs } = useApi(() => requestService.listTechnicianJobs(user.id), [user.id])
  const toggle = useAction(technicianService.toggleAvailability)

  if (loading) return <PageLoader />

  const activeJobs = (jobs ?? []).filter((r) =>
    [
      REQUEST_STATUS.ACCEPTED,
      REQUEST_STATUS.PAID,
      REQUEST_STATUS.IN_PROGRESS,
    ].includes(r.status),
  )

  const stats = [
    { icon: Wallet, label: 'موجودی کیف پول', value: formatToman(earnings.balance), tone: '#35d07f', isText: true },
    { icon: Hammer, label: 'کار فعال', value: earnings.jobs_active, tone: '#22e1ff' },
    { icon: CheckCircle2, label: 'کار تکمیل‌شده', value: earnings.jobs_done, tone: '#2e7dff' },
    { icon: Star, label: 'امتیاز', value: earnings.rating || '—', tone: '#f5a524', isText: true },
  ]

  const setAvailable = async (v) => {
    await toggle.run(user.id, v)
    await refresh()
    toast.info(v ? 'اکنون آماده‌ی پذیرش کار هستی.' : 'حالت دریافت کار خاموش شد.')
  }

  return (
    <>
      <PanelHeader
        title={`سلام ${user.name.replace('استاد ', '')} 👋`}
        description="خلاصه‌ی وضعیت کاری و درآمد تو."
        action={
          <div className="flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-850/60 px-4 py-2.5">
            <Switch checked={user.technician?.is_available} onChange={setAvailable} />
            <span className="text-[12.5px] font-semibold text-slate-300">آماده‌ی کار</span>
          </div>
        }
      />

      {/* هشدار بدهی کمیسیون → بلاک شدن */}
      {earnings.is_blocked && (
        <Card className="mb-6 border-rose-glow/40 bg-rose-glow/[.07]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-rose-glow/15 text-rose-glow">
              <AlertTriangle className="size-5.5" />
            </span>
            <div className="min-w-[12rem] flex-1">
              <p className="text-[14px] font-bold text-rose-glow">حساب شما بدهکار است</p>
              <p className="mt-1.5 text-[12.5px] leading-6 text-slate-400">
                بابت پرداخت‌های نقدی، {formatToman(earnings.commission_due)} کمیسیون بدهکارید. تا
                پرداخت آن، امکان پذیرش کار جدید ندارید.
              </p>
            </div>
            <Button to="/tech/wallet" variant="danger">
              پرداخت کمیسیون
            </Button>
          </div>
        </Card>
      )}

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
                {s.isText ? s.value : Number(s.value).toLocaleString('fa-IR')}
              </p>
            </div>
          </Card>
        ))}
      </div>

      {/* درخواست‌های جدید */}
      <Card className="mt-6 border-neon-500/25 bg-neon-500/[.04]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-neon-500/12 text-neon-400">
            <Zap className="size-5.5" />
          </span>
          <div className="flex-1">
            <p className="text-[14px] font-bold text-slate-100">
              {(available?.length ?? 0).toLocaleString('fa-IR')} درخواست جدید در منطقه و تخصص تو
            </p>
            <p className="mt-1 text-[12.5px] text-slate-400">
              اولین استادکاری که بپذیرد، کار را می‌گیرد. سریع باش!
            </p>
          </div>
          <Button to="/tech/available">
            مشاهده درخواست‌ها
            <ArrowLeft className="size-4" />
          </Button>
        </div>
      </Card>

      {/* کارهای فعال */}
      <div className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-100">کارهای فعال</h2>
          <Link
            to="/tech/jobs"
            className="flex items-center gap-1 text-[12.5px] font-semibold text-neon-400 hover:underline"
          >
            همه کارها
            <ArrowLeft className="size-3.5" />
          </Link>
        </div>

        {activeJobs.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {activeJobs.map((r) => (
              <Link key={r.id} to={`/tech/jobs/${r.id}`}>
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
                        {r.service} • {r.address.city} • {timeAgo(r.created_at)}
                      </p>
                      <div className="mt-3 flex items-center justify-between border-t border-ink-700/70 pt-3">
                        <span className="text-[11px] text-slate-500">سهم تو</span>
                        <span className="text-[13px] font-black text-lime-glow">
                          {formatToman(r.technician_net)}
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
            icon={Briefcase}
            title="کار فعالی نداری"
            description="از بخش درخواست‌های جدید، کاری را بپذیر تا اینجا نمایش داده شود."
            action={
              <Button to="/tech/available">
                <Zap className="size-4" />
                دیدن درخواست‌های جدید
              </Button>
            }
          />
        )}
      </div>
    </>
  )
}

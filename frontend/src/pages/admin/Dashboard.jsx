import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowLeft,
  BadgeCheck,
  ClipboardList,
  Coins,
  Hammer,
  LifeBuoy,
  ShieldAlert,
  Users,
  Wallet,
} from 'lucide-react'
import { Button, Card, PageLoader } from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { RequestStatus } from '@/components/panel/StatusBadge'
import { useApi } from '@/hooks/useApi'
import * as adminService from '@/services/adminService'
import { formatNumber, formatToman, timeAgo } from '@/lib/utils'

const CHART_TOOLTIP = {
  contentStyle: {
    background: '#0a1020',
    border: '1px solid #1b2b48',
    borderRadius: 12,
    fontSize: 12,
    fontFamily: 'inherit',
    direction: 'rtl',
  },
  labelStyle: { color: '#dbe6f5' },
}

export default function AdminDashboard() {
  const { data: stats, loading } = useApi(() => adminService.dashboardStats(), [])

  if (loading) return <PageLoader />

  const cards = [
    { icon: Users, label: 'مشتریان', value: stats.customers, tone: '#22e1ff' },
    { icon: BadgeCheck, label: 'متخصصان', value: stats.technicians, tone: '#2e7dff' },
    { icon: ClipboardList, label: 'کل پروژه‌ها', value: stats.requests_total, tone: '#5ceeff', to: '/admin/requests' },
    { icon: Hammer, label: 'در جریان', value: stats.requests_active, tone: '#f5a524', to: '/admin/requests' },
    // کلیک روی این دو، ریزِ همان عدد را در گزارش مالی باز می‌کند
    { icon: Wallet, label: 'درآمد کل', value: formatToman(stats.revenue), tone: '#35d07f', isText: true, to: '/admin/finance?tab=projects' },
    { icon: Coins, label: 'کمیسیون پلتفرم', value: formatToman(stats.commission), tone: '#6aa5ff', isText: true, to: '/admin/finance?tab=technicians' },
  ]

  const alerts = [
    stats.pending_technicians > 0 && {
      icon: BadgeCheck,
      label: `${formatNumber(stats.pending_technicians)} متخصص در انتظار تایید`,
      to: '/admin/technicians',
      tone: 'amber',
    },
    stats.open_violations > 0 && {
      icon: ShieldAlert,
      label: `${formatNumber(stats.open_violations)} گزارش تخلف باز`,
      to: '/admin/violations',
      tone: 'rose',
    },
    stats.open_tickets > 0 && {
      icon: LifeBuoy,
      label: `${formatNumber(stats.open_tickets)} تیکت باز`,
      to: '/admin/tickets',
      tone: 'neon',
    },
  ].filter(Boolean)

  return (
    <>
      <PanelHeader title="داشبورد مدیریت" description="اشراف کامل بر وضعیت پلتفرم." />

      {/* هشدارها */}
      {alerts.length > 0 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {alerts.map((a) => {
            const tones = {
              amber: 'border-amber-glow/35 bg-amber-glow/[.06] text-amber-glow',
              rose: 'border-rose-glow/35 bg-rose-glow/[.06] text-rose-glow',
              neon: 'border-neon-500/35 bg-neon-500/[.06] text-neon-400',
            }
            return (
              <Link
                key={a.to}
                to={a.to}
                className={`flex items-center gap-3 rounded-xl border p-4 transition hover:brightness-110 ${tones[a.tone]}`}
              >
                <a.icon className="size-5 shrink-0" />
                <span className="flex-1 text-[12.5px] font-bold">{a.label}</span>
                <ArrowLeft className="size-4" />
              </Link>
            )
          })}
        </div>
      )}

      {/* آمار */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <Card
            key={c.label}
            as={c.to ? Link : undefined}
            to={c.to}
            hover={Boolean(c.to)}
            className={`p-4 ${c.to ? 'block cursor-pointer' : ''}`}
          >
            <span
              className="grid size-10 place-items-center rounded-xl border"
              style={{
                color: c.tone,
                borderColor: `${c.tone}40`,
                background: `${c.tone}12`,
                boxShadow: `0 0 22px -12px ${c.tone}`,
              }}
            >
              <c.icon className="size-4.5" />
            </span>
            <p className="mt-3 text-[11px] text-slate-500">{c.label}</p>
            <p className="mt-1 truncate text-[17px] font-black text-slate-100">
              {c.isText ? c.value : formatNumber(c.value)}
            </p>
            {c.to && <p className="mt-1.5 text-[10.5px] text-electric-400">دیدن ریز آن ←</p>}
          </Card>
        ))}
      </div>

      {/* نمودارها */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <p className="mb-5 text-[14px] font-bold text-slate-100">روند پروژه‌ها و درآمد (۶ ماه اخیر)</p>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={stats.chart_months} margin={{ left: -10, right: 10 }}>
              <defs>
                <linearGradient id="gReq" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22e1ff" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#22e1ff" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gDone" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#35d07f" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#35d07f" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1b2b48" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#6b7f9c', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#6b7f9c', fontSize: 11 }} axisLine={false} tickLine={false} width={30} />
              <Tooltip {...CHART_TOOLTIP} />
              <Area type="monotone" dataKey="requests" name="درخواست‌ها" stroke="#22e1ff" strokeWidth={2} fill="url(#gReq)" />
              <Area type="monotone" dataKey="completed" name="تکمیل‌شده" stroke="#35d07f" strokeWidth={2} fill="url(#gDone)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <p className="mb-5 text-[14px] font-bold text-slate-100">پروژه‌ها بر اساس دسته</p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={stats.chart_categories} layout="vertical" margin={{ left: 20, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1b2b48" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#6b7f9c', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fill: '#8fa6c4', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={95}
              />
              <Tooltip {...CHART_TOOLTIP} cursor={{ fill: 'rgba(34,225,255,.05)' }} />
              <Bar dataKey="count" name="تعداد" radius={[0, 6, 6, 0]}>
                {stats.chart_categories.map((c, i) => (
                  <Cell key={i} fill={c.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* آخرین پروژه‌ها */}
      <Card className="mt-6">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-[14px] font-bold text-slate-100">آخرین پروژه‌ها</p>
          <Link
            to="/admin/requests"
            className="flex items-center gap-1 text-[12.5px] font-semibold text-neon-400 hover:underline"
          >
            همه
            <ArrowLeft className="size-3.5" />
          </Link>
        </div>
        <div className="space-y-2.5">
          {stats.recent_requests.map((r) => (
            <Link
              key={r.id}
              to={`/admin/requests?q=${r.id}`}
              className="flex items-center gap-3.5 rounded-xl border border-ink-700 bg-ink-850/40 p-3.5 transition hover:border-neon-500/30"
            >
              <IconTile name={r.category?.icon} color={r.category?.color} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-bold text-slate-200">{r.title}</p>
                <p className="text-[11px] text-slate-500">
                  {r.customer?.name} • {r.address.city} • {timeAgo(r.created_at)}
                </p>
              </div>
              <RequestStatus status={r.status} />
            </Link>
          ))}
        </div>
      </Card>
    </>
  )
}

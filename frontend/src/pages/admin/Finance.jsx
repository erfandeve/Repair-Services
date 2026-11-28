import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Banknote,
  Calendar,
  Coins,
  CreditCard,
  Hammer,
  Receipt,
  TrendingUp,
  User,
  Wallet,
} from 'lucide-react'
import { Badge, Card, Modal, PageLoader, SearchInput, Tabs } from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { FetchError, isMissing } from '@/components/ui/FetchError'
import NotFound from '@/pages/public/NotFound'
import { useApi } from '@/hooks/useApi'
import * as adminService from '@/services/adminService'
import { formatDate, formatNumber, formatToman } from '@/lib/utils'

const STATUS_FA = {
  pending: 'در انتظار استادکار',
  accepted: 'پذیرفته‌شده',
  quoted: 'قیمت اعلام‌شده',
  paid: 'پرداخت‌شده',
  in_progress: 'در حال انجام',
  completed: 'تکمیل‌شده',
  cancelled: 'لغو‌شده',
}

const PAY_STATUS = {
  success: ['lime', 'موفق'],
  pending: ['amber', 'در انتظار'],
  failed: ['rose', 'ناموفق'],
}

const SETTLE_FA = { cash: 'نقدی', online: 'آنلاین' }

export default function AdminFinance() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') ?? 'projects'
  const [q, setQ] = useState('')

  /*
   * شناسه‌ی استادکار از آدرس خوانده می‌شود تا لینکِ «دیدن ریز کارها» در صفحه‌ی
   * تسویه بانکی مستقیم همان دفتر را باز کند.
   */
  const ledgerFor = searchParams.get('tech')
  const openLedger = (id) => setSearchParams({ tab, tech: String(id) }, { replace: true })
  const closeLedger = () => setSearchParams({ tab }, { replace: true })

  const { data, loading, error, refetch } = useApi(() => adminService.financeOverview(), [])

  if (loading) return <PageLoader />
  if (error && isMissing(error)) return <NotFound />
  if (error) return <FetchError error={error} onRetry={refetch} />
  if (!data) return <NotFound />

  const t = data.totals

  return (
    <>
      <PanelHeader
        title="گزارش مالی"
        description="هر عددی که در داشبورد می‌بینی، اینجا ریزش هست — پروژه به پروژه."
      />

      {/* ── جمع‌ها ── */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Total icon={Wallet} tone="#35d07f" label="درآمد کل (کارهای تکمیل‌شده)" value={t.revenue}
          hint={`از ${formatNumber(t.projects_counted)} پروژه‌ی تکمیل‌شده`} />
        <Total icon={Coins} tone="#6aa5ff" label="کمیسیون پلتفرم (۱۰٪)" value={t.commission}
          hint={`سهم استادکاران: ${formatToman(t.technician_share)}`} />
        <Total icon={Receipt} tone="#22e1ff" label="دریافتی از درگاه" value={t.collected_online}
          hint={`تسویه نقدی: ${formatToman(t.settled_cash)}`} />
        <Total icon={Banknote} tone="#f5a524" label="کمیسیون وصول‌نشده" value={t.commission_due}
          hint={`وصول‌شده تا امروز: ${formatToman(t.collected_commission)}`} />
      </div>

      <Tabs
        className="mb-5"
        value={tab}
        onChange={(v) => setSearchParams({ tab: v }, { replace: true })}
        tabs={[
          { value: 'projects', label: 'ریز پروژه‌ها', count: data.projects.length },
          { value: 'technicians', label: 'کمیسیون استادکارها', count: data.technicians.length },
          { value: 'payments', label: 'پرداخت‌ها', count: data.payments.length },
        ]}
      />

      <SearchInput
        className="mb-4"
        value={q}
        onChange={setQ}
        placeholder={tab === 'technicians' ? 'نام یا شماره استادکار…' : 'عنوان، مشتری یا استادکار…'}
      />

      {tab === 'projects' && <Projects rows={data.projects} q={q} />}
      {tab === 'technicians' && (
        <Technicians rows={data.technicians} q={q} onOpen={openLedger} />
      )}
      {tab === 'payments' && <Payments rows={data.payments} q={q} />}

      <LedgerModal technicianId={ledgerFor} onClose={closeLedger} />
    </>
  )
}

/* ─────────────────────────────── کارت جمع ─────────────────────────────── */

function Total({ icon: Icon, label, value, hint, tone }) {
  return (
    <Card className="p-4">
      <span
        className="grid size-10 place-items-center rounded-xl border"
        style={{ color: tone, borderColor: `${tone}40`, background: `${tone}14` }}
      >
        <Icon className="size-5" />
      </span>
      <p className="mt-3 text-[11.5px] text-slate-400">{label}</p>
      <p className="mt-1 text-[16px] font-extrabold text-slate-100">{formatToman(value)}</p>
      {hint && <p className="mt-1.5 text-[11px] text-slate-500">{hint}</p>}
    </Card>
  )
}

/* ──────────────────────────── ریز پروژه‌ها ──────────────────────────── */

function Projects({ rows, q }) {
  const list = useFiltered(rows, q, (r) => [r.title, r.customer_name, r.technician_name, r.city])

  if (!list.length) return <Empty text="پروژه‌ای با این مشخصات نیست." />

  return (
    <div className="space-y-3">
      {list.map((r) => (
        <Card key={r.id} className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-[14rem] flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13.5px] font-bold text-slate-100">
                  #{formatNumber(r.id)} — {r.title}
                </span>
                <Badge tone={r.counted_in_revenue ? 'lime' : 'slate'}>
                  {STATUS_FA[r.status] ?? r.status}
                </Badge>
                {r.settlement_method && (
                  <Badge tone={r.settlement_method === 'cash' ? 'amber' : 'neon'}>
                    {SETTLE_FA[r.settlement_method] ?? r.settlement_method}
                  </Badge>
                )}
              </div>

              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-[11.5px] text-slate-400">
                <Meta icon={User} text={r.customer_name ?? '—'} />
                <Meta icon={Hammer} text={r.technician_name ?? 'بدون استادکار'} />
                <Meta icon={Calendar} text={`ثبت: ${formatDate(r.created_at)}`} />
                {r.completed_at && (
                  <Meta icon={TrendingUp} text={`پایان: ${formatDate(r.completed_at)}`} />
                )}
                {r.city && <span>{r.city}</span>}
              </div>
            </div>

            <div className="shrink-0 text-left">
              <p className="text-[14px] font-extrabold text-slate-100">{formatToman(r.final_price)}</p>
              <p className="mt-1 text-[11px] text-electric-400">
                کمیسیون: {formatToman(r.commission)}
              </p>
              <p className="text-[11px] text-slate-500">سهم استادکار: {formatToman(r.technician_share)}</p>
              {!r.counted_in_revenue && (
                <p className="mt-1 text-[10.5px] text-slate-500">در «درآمد کل» حساب نشده</p>
              )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}

/* ─────────────────────── کمیسیون به تفکیک استادکار ─────────────────────── */

function Technicians({ rows, q, onOpen }) {
  const list = useFiltered(rows, q, (r) => [r.name, r.phone])

  if (!list.length) return <Empty text="استادکاری با این مشخصات نیست." />

  return (
    <div className="space-y-3">
      {list.map((t) => (
        <Card
          key={t.id}
          hover
          className="cursor-pointer p-4"
          onClick={() => onOpen(t.id)}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-[13rem] flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13.5px] font-bold text-slate-100">{t.name ?? '—'}</span>
                <span className="text-[11.5px] text-slate-500">{t.phone}</span>
                {t.withdrawals_pending_count > 0 && (
                  <Badge tone="amber">
                    {formatNumber(t.withdrawals_pending_count)} درخواست برداشت
                  </Badge>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-[11.5px] text-slate-400">
                <span>{formatNumber(t.jobs_completed)} کار تکمیل‌شده از {formatNumber(t.jobs_total)}</span>
                <span>گردش کار: {formatToman(t.revenue)}</span>
                {t.last_job_at && <Meta icon={Calendar} text={`آخرین کار: ${formatDate(t.last_job_at)}`} />}
              </div>
            </div>

            <div className="shrink-0 text-left">
              <p className="text-[11px] text-slate-500">کمیسیون این استادکار</p>
              <p
                className={`text-[15px] font-extrabold ${
                  t.commission_due > 0 ? 'text-amber-glow' : 'text-lime-glow'
                }`}
              >
                {t.commission_due > 0 ? formatToman(t.commission_due) : 'بدهی ندارد'}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                کل کمیسیون: {formatToman(t.commission_total)} — پرداخت‌شده: {formatToman(t.commission_paid)}
              </p>
              <p className="text-[11px] text-slate-500">موجودی قابل برداشت: {formatToman(t.balance)}</p>
              <p className="mt-1.5 text-[11px] text-electric-400">دیدن ریز کارها ←</p>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}

/* ────────────────────────────── پرداخت‌ها ────────────────────────────── */

function Payments({ rows, q }) {
  const list = useFiltered(rows, q, (r) => [r.request_title, r.user_name, r.ref_code, r.ref_number])

  if (!list.length) return <Empty text="پرداختی با این مشخصات نیست." />

  return (
    <div className="space-y-3">
      {list.map((p) => {
        const [tone, label] = PAY_STATUS[p.status] ?? ['slate', p.status]
        return (
          <Card key={p.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-[13rem] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-bold text-slate-100">{p.type_label}</span>
                  <Badge tone={tone}>{label}</Badge>
                  <Badge tone="slate">{p.gateway === 'zibal' ? 'زیبال' : p.gateway}</Badge>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-[11.5px] text-slate-400">
                  <Meta icon={User} text={p.user_name ?? '—'} />
                  {p.request_id && <span>پروژه #{formatNumber(p.request_id)} — {p.request_title}</span>}
                  <Meta icon={Calendar} text={formatDate(p.paid_at ?? p.created_at)} />
                  <Meta icon={CreditCard} text={p.ref_number ?? p.ref_code} />
                </div>
              </div>
              <p className="shrink-0 text-[14px] font-extrabold text-slate-100">
                {formatToman(p.amount)}
              </p>
            </div>
          </Card>
        )
      })}
    </div>
  )
}

/* ───────────────────────── دفتر مالی یک استادکار ───────────────────────── */

function LedgerModal({ technicianId, onClose }) {
  const { data, loading, error, refetch } = useApi(
    () => adminService.technicianLedger(technicianId),
    [technicianId],
    { enabled: Boolean(technicianId) },
  )

  const s = data?.summary

  return (
    <Modal
      open={Boolean(technicianId)}
      onClose={onClose}
      size="xl"
      title={data ? `دفتر مالی ${data.technician.name}` : 'دفتر مالی'}
      description={data ? data.technician.phone : undefined}
    >
      {loading && <PageLoader label="در حال خواندن دفتر…" />}
      {error && <FetchError error={error} onRetry={refetch} />}

      {data && (
        <div className="space-y-6">
          {/*
            این بخش همان چیزی است که موقع درخواست برداشت باید چک شود:
            چقدر کار کرده، چقدر کمیسیون بدهکار است و قبلاً چقدر برداشته.
          */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Mini label="کار تکمیل‌شده" value={formatNumber(s.jobs_completed)} />
            <Mini label="گردش کار" value={formatToman(s.revenue)} />
            <Mini label="کمیسیون بدهکار" value={formatToman(s.commission_due)} tone={s.commission_due > 0 ? 'amber' : 'lime'} />
            <Mini label="موجودی قابل برداشت" value={formatToman(data.technician.balance)} />
            <Mini label="کل کمیسیون" value={formatToman(s.commission_total)} />
            <Mini label="کمیسیون پرداخت‌شده" value={formatToman(s.commission_paid)} />
            <Mini label="برداشت‌شده" value={formatToman(s.withdrawn_paid)} />
            <Mini label="برداشت در انتظار" value={formatToman(s.withdrawn_pending)} tone={s.withdrawn_pending > 0 ? 'amber' : undefined} />
          </div>

          <Section title={`کارها (${formatNumber(data.jobs.length)})`}>
            {data.jobs.length === 0 ? (
              <Empty text="هنوز کاری نگرفته است." />
            ) : (
              <div className="space-y-2">
                {data.jobs.map((j) => (
                  <Row
                    key={j.id}
                    right={`#${formatNumber(j.id)} — ${j.title}`}
                    sub={`${STATUS_FA[j.status] ?? j.status} • ${formatDate(j.completed_at ?? j.created_at)}${
                      j.settlement_method ? ` • ${SETTLE_FA[j.settlement_method]}` : ''
                    }`}
                    left={formatToman(j.final_price)}
                    leftSub={`کمیسیون: ${formatToman(j.commission)}`}
                  />
                ))}
              </div>
            )}
          </Section>

          <Section title={`تسویه کمیسیون (${formatNumber(data.commission_payments.length)})`}>
            {data.commission_payments.length === 0 ? (
              <Empty text="هیچ تسویه‌ی کمیسیونی ثبت نشده." />
            ) : (
              <div className="space-y-2">
                {data.commission_payments.map((p) => (
                  <Row
                    key={p.id}
                    right={p.ref_code}
                    sub={`${PAY_STATUS[p.status]?.[1] ?? p.status} • ${formatDate(p.paid_at ?? p.created_at)}`}
                    left={formatToman(p.amount)}
                  />
                ))}
              </div>
            )}
          </Section>

          <Section title={`درخواست‌های برداشت (${formatNumber(data.withdrawals.length)})`}>
            {data.withdrawals.length === 0 ? (
              <Empty text="درخواست برداشتی ثبت نشده." />
            ) : (
              <div className="space-y-2">
                {data.withdrawals.map((w) => (
                  <Row
                    key={w.id}
                    right={w.holder_name}
                    sub={`${w.iban} • ${formatDate(w.processed_at ?? w.created_at)}${
                      w.admin_note ? ` • ${w.admin_note}` : ''
                    }`}
                    left={formatToman(w.amount)}
                    leftSub={
                      { pending: 'در انتظار', paid: 'واریز شد', rejected: 'رد شد' }[w.status] ?? w.status
                    }
                  />
                ))}
              </div>
            )}
          </Section>
        </div>
      )}
    </Modal>
  )
}

/* ───────────────────────────── اجزای کوچک ───────────────────────────── */

function Section({ title, children }) {
  return (
    <div>
      <p className="mb-2.5 text-[13px] font-bold text-slate-200">{title}</p>
      {children}
    </div>
  )
}

function Mini({ label, value, tone }) {
  const color = { amber: 'text-amber-glow', lime: 'text-lime-glow' }[tone] ?? 'text-slate-100'
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/50 p-3">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className={`mt-1 text-[13.5px] font-extrabold ${color}`}>{value}</p>
    </div>
  )
}

function Row({ right, sub, left, leftSub }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-ink-700 bg-ink-900/40 px-3.5 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-semibold text-slate-200">{right}</p>
        <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>
      </div>
      <div className="shrink-0 text-left">
        <p className="text-[12.5px] font-bold text-slate-100">{left}</p>
        {leftSub && <p className="mt-0.5 text-[11px] text-slate-500">{leftSub}</p>}
      </div>
    </div>
  )
}

function Meta({ icon: Icon, text }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="size-3.5 text-slate-500" />
      {text}
    </span>
  )
}

function Empty({ text }) {
  return (
    <Card className="p-8 text-center text-[12.5px] text-slate-500">{text}</Card>
  )
}

function useFiltered(rows, q, fields) {
  return useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return rows
    return rows.filter((r) =>
      fields(r).some((v) => String(v ?? '').toLowerCase().includes(needle)),
    )
  }, [rows, q, fields])
}

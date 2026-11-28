import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClipboardList, Download } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  PageLoader,
  SearchInput,
  Select,
  Table,
} from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { RequestStatus } from '@/components/panel/StatusBadge'
import { RequestTimeline } from '@/components/panel/RequestTimeline'
import { useApi } from '@/hooks/useApi'
import * as adminService from '@/services/adminService'
import * as requestService from '@/services/requestService'
import * as catalog from '@/services/catalogService'
import { downloadFile, formatDate, formatToman, toCSV } from '@/lib/utils'
import { REQUEST_STATUS_META, PROVINCES } from '@/lib/constants'

const STATUS_OPTIONS = [
  { value: 'all', label: 'همه وضعیت‌ها' },
  ...Object.entries(REQUEST_STATUS_META).map(([value, m]) => ({ value, label: m.label })),
]

const CITY_OPTIONS = [
  { value: 'all', label: 'همه شهرها' },
  ...[...new Set(PROVINCES.flatMap((p) => p.cities))].map((c) => ({ value: c, label: c })),
]

export default function AdminRequests() {
  const [params] = useSearchParams()
  const [filters, setFilters] = useState({ status: 'all', city: 'all', category_id: 'all', q: params.get('q') ?? '' })
  const [selected, setSelected] = useState(null)

  /*
   * عکس‌ها در لیست برگردانده نمی‌شوند (base64 و چندمگابایتی‌اند)، پس هنگام
   * باز کردن جزئیات نسخه‌ی کامل از سرور گرفته می‌شود.
   */
  const openRequest = async (r) => {
    setSelected(r)
    try {
      const full = await requestService.getRequest(r.id)
      setSelected(full)
    } catch {
      /* اگر نشد، همان خلاصه نمایش داده می‌شود */
    }
  }

  const { data: categories } = useApi(() => catalog.listCategories(), [])
  const { data: requests, loading } = useApi(
    () => adminService.listAllRequests(filters),
    [filters.status, filters.city, filters.category_id, filters.q],
  )

  useEffect(() => {
    const q = params.get('q')
    if (q) setFilters((f) => ({ ...f, q }))
  }, [params])

  const set = (patch) => setFilters((f) => ({ ...f, ...patch }))

  const exportCsv = () => {
    const csv = toCSV(requests ?? [], [
      { label: 'شناسه', value: 'id' },
      { label: 'عنوان', value: 'title' },
      { label: 'خدمت', value: 'service' },
      { label: 'مشتری', value: (r) => r.customer?.name },
      { label: 'متخصص', value: (r) => r.technician?.name ?? '—' },
      { label: 'شهر', value: (r) => r.address.city },
      { label: 'وضعیت', value: (r) => REQUEST_STATUS_META[r.status]?.label },
      { label: 'مبلغ نهایی', value: (r) => r.final_price },
      { label: 'تاریخ', value: (r) => formatDate(r.created_at) },
    ])
    downloadFile(`projects-${Date.now()}.csv`, csv)
  }

  const columns = [
    { key: 'id', label: '#', render: (r) => <span className="text-[12px] text-slate-500">{r.id.toLocaleString('fa-IR')}</span> },
    {
      key: 'title',
      label: 'پروژه',
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <IconTile name={r.category?.icon} color={r.category?.color} size="sm" />
          <div>
            <p className="text-[13px] font-bold text-slate-200">{r.title}</p>
            <p className="text-[11px] text-slate-500">{r.service}</p>
          </div>
        </div>
      ),
    },
    { key: 'customer', label: 'مشتری', render: (r) => <span className="text-[12px] text-slate-300">{r.customer?.name}</span> },
    {
      key: 'technician',
      label: 'متخصص',
      render: (r) => <span className="text-[12px] text-slate-400">{r.technician?.name ?? '—'}</span>,
    },
    { key: 'city', label: 'شهر', render: (r) => <span className="text-[12px] text-slate-400">{r.address.city}</span> },
    {
      key: 'price',
      label: 'مبلغ',
      render: (r) => <span className="text-[12.5px] font-bold text-neon-400">{formatToman(r.final_price)}</span>,
    },
    { key: 'status', label: 'وضعیت', render: (r) => <RequestStatus status={r.status} /> },
  ]

  return (
    <>
      <PanelHeader
        title="مدیریت پروژه‌ها"
        description="همه‌ی درخواست‌های تعمیر با فیلتر و خروجی."
        action={
          <Button variant="secondary" onClick={exportCsv} disabled={!requests?.length}>
            <Download className="size-4" />
            خروجی Excel
          </Button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SearchInput value={filters.q} onChange={(q) => set({ q })} placeholder="عنوان یا شناسه…" />
        <Select value={filters.status} onChange={(e) => set({ status: e.target.value })} options={STATUS_OPTIONS} />
        <Select value={filters.city} onChange={(e) => set({ city: e.target.value })} options={CITY_OPTIONS} />
        <Select
          value={filters.category_id}
          onChange={(e) => set({ category_id: e.target.value })}
          options={[
            { value: 'all', label: 'همه دسته‌ها' },
            ...(categories ?? []).map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
      </div>

      {loading ? (
        <PageLoader />
      ) : (
        <Card className="p-0">
          <Table
            columns={columns}
            rows={requests ?? []}
            onRowClick={openRequest}
            empty={<EmptyState icon={ClipboardList} title="پروژه‌ای یافت نشد" />}
          />
        </Card>
      )}

      <RequestModal request={selected} onClose={() => setSelected(null)} />
    </>
  )
}

function RequestModal({ request: r, onClose }) {
  if (!r) return null
  return (
    <Modal open={Boolean(r)} onClose={onClose} title={r.title} description={`#${r.id.toLocaleString('fa-IR')} • ${r.service}`} size="lg">
      <div className="space-y-5">
        <div className="rounded-xl border border-ink-700 bg-ink-850/40 p-4">
          <RequestTimeline request={r} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <InfoBlock label="مشتری" value={r.customer?.name} sub={r.customer?.phone} />
          <InfoBlock label="متخصص" value={r.technician?.name ?? 'هنوز پذیرفته نشده'} sub={r.technician?.phone} />
          <InfoBlock label="دسته / خدمت" value={r.category?.name} sub={r.service} />
          <InfoBlock label="شهر" value={r.address.city} sub={r.address.province} />
          <InfoBlock label="مبلغ نهایی" value={formatToman(r.final_price)} />
          <InfoBlock label="پرداخت‌شده" value={r.paid_amount ? formatToman(r.paid_amount) : 'پرداخت نشده'} />
          <InfoBlock label="کمیسیون پلتفرم" value={formatToman(r.commission)} />
          <InfoBlock
            label="روش تسویه"
            value={r.settlement ? (r.settlement.method === 'cash' ? 'نقدی' : 'آنلاین') : '—'}
            sub={r.settlement?.status === 'success' ? 'موفق' : r.settlement?.status}
          />
        </div>

        <div>
          <p className="mb-1.5 text-[12px] font-semibold text-slate-400">شرح مشکل</p>
          <p className="text-[13px] leading-7 text-slate-300">{r.description}</p>
        </div>

        <div>
          <p className="mb-1.5 text-[12px] font-semibold text-slate-400">آدرس</p>
          <p className="text-[12.5px] leading-6 text-slate-400">
            {r.address.province}، {r.address.city} — {r.address.line}
          </p>
        </div>

        {(r.images?.length > 0 || r.images_count > 0) && (
          <div>
            <p className="mb-2 text-[12px] font-semibold text-slate-400">
              تصویر مشتری
              {r.images_count > 0 && !r.images?.length && ' (در حال بارگذاری…)'}
            </p>
            <div className="flex flex-wrap gap-3">
              {(r.images ?? []).map((img, i) => (
                <a key={i} href={img} target="_blank" rel="noreferrer">
                  <img
                    src={img}
                    alt={`تصویر ${i + 1}`}
                    className="h-32 w-32 rounded-xl border border-ink-700 object-cover transition hover:border-neon-500/50"
                  />
                </a>
              ))}
            </div>
          </div>
        )}

        {r.violations?.length > 0 && (
          <div className="rounded-xl border border-rose-glow/30 bg-rose-glow/[.06] p-4">
            <p className="text-[12.5px] font-bold text-rose-glow">
              {r.violations.length.toLocaleString('fa-IR')} گزارش تخلف روی این پروژه ثبت شده است.
            </p>
          </div>
        )}
      </div>
    </Modal>
  )
}

function InfoBlock({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-850/40 p-3.5">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="mt-1 text-[13px] font-bold text-slate-200">{value}</p>
      {sub && <p dir="auto" className="mt-0.5 text-[11px] text-slate-500">{sub}</p>}
    </div>
  )
}

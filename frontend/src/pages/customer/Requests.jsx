import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, MapPin, Plus } from 'lucide-react'
import { Button, Card, EmptyState, Pagination, PageLoader, ProgressBar, Tabs } from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { RequestStatus } from '@/components/panel/StatusBadge'
import { useAuth } from '@/store/authStore'
import { useApi } from '@/hooks/useApi'
import * as requestService from '@/services/requestService'
import { formatToman, timeAgo } from '@/lib/utils'
import { REQUEST_STATUS } from '@/lib/constants'

const TABS = [
  { value: 'all', label: 'همه' },
  { value: REQUEST_STATUS.PENDING, label: 'در انتظار پذیرش' },
  { value: REQUEST_STATUS.ACCEPTED, label: 'تایید و پرداخت' },
  { value: REQUEST_STATUS.PAID, label: 'آماده شروع' },
  { value: REQUEST_STATUS.IN_PROGRESS, label: 'در حال انجام' },
  { value: REQUEST_STATUS.COMPLETED, label: 'تکمیل‌شده' },
  { value: REQUEST_STATUS.CANCELLED, label: 'لغوشده' },
]

export default function CustomerRequests() {
  const { user } = useAuth()
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)

  const { data: res, loading } = useApi(
    () => requestService.listCustomerRequests(user.id, { status, page, per_page: 8 }),
    [user.id, status, page],
  )

  return (
    <>
      <PanelHeader
        title="درخواست‌های من"
        description="همه‌ی درخواست‌های ثبت‌شده و وضعیت لحظه‌ای هرکدام."
        action={
          <Button to="/panel/requests/new">
            <Plus className="size-4" />
            درخواست جدید
          </Button>
        }
      />

      <Tabs
        tabs={TABS}
        value={status}
        onChange={(v) => {
          setStatus(v)
          setPage(1)
        }}
        className="mb-6"
      />

      {loading ? (
        <PageLoader />
      ) : res?.data?.length ? (
        <>
          <div className="space-y-3.5">
            {res.data.map((r) => (
              <Link key={r.id} to={`/panel/requests/${r.id}`}>
                <Card hover className="p-5">
                  <div className="flex flex-wrap items-start gap-4">
                    <IconTile name={r.category?.icon} color={r.category?.color} />

                    <div className="min-w-[14rem] flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-[14.5px] font-bold text-slate-100">{r.title}</h3>
                        <RequestStatus status={r.status} dot />
                      </div>

                      <p className="mt-2 line-clamp-1 text-[12.5px] text-slate-400">
                        {r.description}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-slate-500">
                        <span>#{r.id.toLocaleString('fa-IR')}</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="size-3" />
                          {r.address.city}
                        </span>
                        <span>{r.category?.name}</span>
                        <span>{timeAgo(r.created_at)}</span>
                      </div>

                      {r.status === REQUEST_STATUS.IN_PROGRESS && (
                        <div className="mt-3.5 max-w-xs">
                          <ProgressBar value={r.progress} showLabel />
                        </div>
                      )}
                    </div>

                    <div className="text-left">
                      <p className="text-[11px] text-slate-500">
                        {r.final_price ? 'مبلغ نهایی' : 'حداکثر بودجه'}
                      </p>
                      <p className="mt-1 text-[15px] font-black text-neon-400">
                        {formatToman(r.final_price)}
                      </p>
                      {r.technician && (
                        <div className="mt-3 flex items-center justify-end gap-2">
                          <span className="text-[11.5px] text-slate-400">
                            {r.technician.name}
                          </span>
                          <img
                            src={r.technician.avatar}
                            alt=""
                            className="size-6 rounded-lg border border-ink-600"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          <Pagination meta={res.meta} onPage={setPage} />
        </>
      ) : (
        <EmptyState
          icon={ClipboardList}
          title="درخواستی در این وضعیت نداری"
          description="می‌توانی یک درخواست جدید ثبت کنی یا فیلتر را عوض کنی."
          action={
            <Button to="/panel/requests/new">
              <Plus className="size-4" />
              ثبت درخواست
            </Button>
          }
        />
      )}
    </>
  )
}

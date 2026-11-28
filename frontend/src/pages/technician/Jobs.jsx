import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, MapPin } from 'lucide-react'
import { Card, EmptyState, PageLoader, ProgressBar, Tabs } from '@/components/ui'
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
  { value: REQUEST_STATUS.ACCEPTED, label: 'در انتظار پرداخت' },
  { value: REQUEST_STATUS.PAID, label: 'آماده شروع' },
  { value: REQUEST_STATUS.IN_PROGRESS, label: 'در حال انجام' },
  { value: REQUEST_STATUS.COMPLETED, label: 'تکمیل‌شده' },
]

export default function Jobs() {
  const { user } = useAuth()
  const [status, setStatus] = useState('all')
  const { data: jobs, loading } = useApi(
    () => requestService.listTechnicianJobs(user.id, { status }),
    [user.id, status],
  )

  return (
    <>
      <PanelHeader title="کارهای من" description="همه‌ی کارهایی که پذیرفته‌ای." />

      <Tabs tabs={TABS} value={status} onChange={setStatus} className="mb-6" />

      {loading ? (
        <PageLoader />
      ) : jobs?.length ? (
        <div className="space-y-3.5">
          {jobs.map((r) => (
            <Link key={r.id} to={`/tech/jobs/${r.id}`}>
              <Card hover className="p-5">
                <div className="flex flex-wrap items-start gap-4">
                  <IconTile name={r.category?.icon} color={r.category?.color} />
                  <div className="min-w-[14rem] flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-[14.5px] font-bold text-slate-100">{r.title}</h3>
                      <RequestStatus status={r.status} dot />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-slate-500">
                      <span>#{r.id.toLocaleString('fa-IR')}</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3" />
                        {r.address.city}
                      </span>
                      <span>{r.service}</span>
                      <span>{timeAgo(r.created_at)}</span>
                    </div>
                    {r.status === REQUEST_STATUS.IN_PROGRESS && (
                      <div className="mt-3.5 max-w-xs">
                        <ProgressBar value={r.progress} showLabel />
                      </div>
                    )}
                  </div>
                  <div className="text-left">
                    <p className="text-[11px] text-slate-500">سهم تو</p>
                    <p className="mt-1 text-[15px] font-black text-lime-glow">
                      {formatToman(r.technician_net)}
                    </p>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState icon={Briefcase} title="کاری در این وضعیت نداری" />
      )}
    </>
  )
}

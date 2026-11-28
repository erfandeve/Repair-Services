import { useState } from 'react'
import { ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  PageLoader,
  Tabs,
  Textarea,
} from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { useApi, useAction } from '@/hooks/useApi'
import * as adminService from '@/services/adminService'
import { toast } from '@/store/toastStore'
import { formatDateTime } from '@/lib/utils'

const TABS = [
  { value: 'open', label: 'باز' },
  { value: 'resolved', label: 'رسیدگی‌شده' },
  { value: 'all', label: 'همه' },
]

export default function AdminViolations() {
  const [status, setStatus] = useState('open')
  const [selected, setSelected] = useState(null)
  const { data: violations, loading, refetch } = useApi(
    () => adminService.listViolations({ status }),
    [status],
  )

  return (
    <>
      <PanelHeader
        title="گزارش‌های تخلف"
        description="گزارش‌های ثبت‌شده توسط مشتریان درباره استادکاران."
      />

      <Tabs tabs={TABS} value={status} onChange={setStatus} className="mb-6" />

      {loading ? (
        <PageLoader />
      ) : violations?.length ? (
        <div className="space-y-3.5">
          {violations.map((v) => (
            <Card key={v.id} className="flex flex-wrap items-start gap-4">
              <span
                className={`grid size-11 shrink-0 place-items-center rounded-xl ${
                  v.status === 'open' ? 'bg-rose-glow/12 text-rose-glow' : 'bg-ink-700 text-slate-400'
                }`}
              >
                <ShieldAlert className="size-5" />
              </span>
              <div className="min-w-[14rem] flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <p className="text-[13.5px] font-bold text-slate-100">{v.type}</p>
                  <Badge tone={v.status === 'open' ? 'rose' : 'slate'}>
                    {v.status === 'open' ? 'باز' : 'رسیدگی‌شده'}
                  </Badge>
                </div>
                <p className="mt-2 line-clamp-2 text-[12.5px] leading-6 text-slate-400">
                  {v.description}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                  <span>مشتری: {v.customer?.name}</span>
                  <span>متخصص: {v.technician?.name ?? '—'}</span>
                  {v.request && <span>پروژه: {v.request.title}</span>}
                  <span>{formatDateTime(v.created_at)}</span>
                </div>
              </div>
              {v.status === 'open' ? (
                <Button variant="secondary" size="sm" onClick={() => setSelected(v)}>
                  رسیدگی
                </Button>
              ) : (
                <Badge tone={v.resolution === 'suspend' ? 'rose' : 'lime'}>
                  {v.resolution === 'suspend' ? 'متخصص تعلیق شد' : 'بدون اقدام'}
                </Badge>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState icon={ShieldCheck} title="گزارش تخلفی نیست" description="خوشبختانه تخلفی در این وضعیت ثبت نشده." />
      )}

      <ResolveModal violation={selected} onClose={() => setSelected(null)} onDone={refetch} />
    </>
  )
}

function ResolveModal({ violation, onClose, onDone }) {
  const [note, setNote] = useState('')
  const { run, loading } = useAction(adminService.resolveViolation)

  if (!violation) return null

  const resolve = async (action) => {
    try {
      await run(violation.id, { action, note })
      toast.success(action === 'suspend' ? 'متخصص تعلیق و گزارش بسته شد.' : 'گزارش بسته شد.')
      setNote('')
      onClose()
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  return (
    <Modal
      open={Boolean(violation)}
      onClose={onClose}
      title="رسیدگی به تخلف"
      description={`${violation.type} — متخصص: ${violation.technician?.name ?? '—'}`}
      footer={
        <>
          <Button variant="secondary" onClick={() => resolve('dismiss')} loading={loading}>
            <ShieldCheck className="size-4" />
            بستن بدون اقدام
          </Button>
          <Button variant="danger" onClick={() => resolve('suspend')} loading={loading}>
            <ShieldX className="size-4" />
            تعلیق متخصص
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-ink-700 bg-ink-850/50 p-4">
          <p className="text-[12px] text-slate-500">شرح گزارش مشتری</p>
          <p className="mt-2 text-[13px] leading-7 text-slate-300">{violation.description}</p>
        </div>
        <Textarea
          label="یادداشت رسیدگی (اختیاری)"
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
    </Modal>
  )
}

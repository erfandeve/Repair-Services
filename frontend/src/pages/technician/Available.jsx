import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Banknote, Check, Clock, MapPin, Zap } from 'lucide-react'
import { Button, Card, EmptyState, Input, Modal, PageLoader } from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { useAuth } from '@/store/authStore'
import { useApi, useAction } from '@/hooks/useApi'
import * as requestService from '@/services/requestService'
import { toast } from '@/store/toastStore'
import { timeAgo } from '@/lib/utils'

export default function Available() {
  const { user } = useAuth()
  const { data: requests, loading, error, refetch } = useApi(
    () => requestService.listAvailableRequests(user.id),
    [user.id],
  )
  const [selected, setSelected] = useState(null)

  const blocked = user.technician?.is_blocked

  if (loading) return <PageLoader />

  return (
    <>
      <PanelHeader
        title="درخواست‌های جدید"
        description="درخواست‌های هم‌تخصص و هم‌منطقه‌ی تو. اولین نفری که بپذیرد، کار را می‌گیرد."
      />

      {blocked && (
        <Card className="mb-6 border-rose-glow/40 bg-rose-glow/[.07]">
          <p className="text-[13px] font-bold text-rose-glow">
            تا تسویه‌ی بدهی کمیسیون، امکان پذیرش کار جدید ندارید.
          </p>
          <Button to="/tech/wallet" variant="danger" size="sm" className="mt-3">
            پرداخت کمیسیون
          </Button>
        </Card>
      )}

      {error ? (
        <EmptyState
          icon={Zap}
          title="دسترسی محدود"
          description={error.message}
        />
      ) : requests?.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {requests.map((r) => (
            <Card key={r.id} className="flex flex-col">
              <div className="flex items-start gap-3.5">
                <IconTile name={r.category?.icon} color={r.category?.color} />
                <div className="min-w-0 flex-1">
                  <h3 className="text-[14.5px] font-bold text-slate-100">{r.title}</h3>
                  <p className="mt-1 text-[11.5px] text-slate-500">
                    {r.service} • {r.category?.name}
                  </p>
                </div>
              </div>

              <p className="mt-3.5 line-clamp-2 text-[12.5px] leading-6 text-slate-400">
                {r.description}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin className="size-3.5" />
                  {r.address.province}، {r.address.city}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="size-3.5" />
                  {timeAgo(r.created_at)}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-ink-700/70 pt-4">
                <p className="text-[11.5px] leading-6 text-slate-500">
                  قیمت را پس از پذیرش خودت اعلام می‌کنی.
                </p>
                <Button disabled={blocked} onClick={() => setSelected(r)}>
                  <Check className="size-4" />
                  پذیرش کار
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Zap}
          title="فعلاً درخواست جدیدی نیست"
          description="به‌محض ثبت درخواستی در تخصص و منطقه‌ی تو، اینجا و در اعلان‌ها نمایش داده می‌شود."
        />
      )}

      <AcceptModal
        request={selected}
        onClose={() => setSelected(null)}
        onDone={refetch}
      />
    </>
  )
}

function AcceptModal({ request, onClose, onDone }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [days, setDays] = useState('1')
  const { run, loading } = useAction(requestService.acceptRequest)

  if (!request) return null

  const submit = async () => {
    try {
      const created = await run(request.id, user.id, { days: Number(days) || 1 })
      toast.success('کار را پذیرفتی. حالا هزینه و دستمزد را اعلام کن.')
      onClose()
      onDone()
      navigate(`/tech/jobs/${created.id}`)
    } catch (err) {
      toast.error(err.message ?? 'پذیرش ناموفق بود.')
    }
  }

  return (
    <Modal
      open={Boolean(request)}
      onClose={onClose}
      title="پذیرش کار"
      description={request.title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            انصراف
          </Button>
          <Button onClick={submit} loading={loading}>
            <Check className="size-4" />
            پذیرش کار
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="مدت زمان کار (روز)"
          type="number"
          min={1}
          dir="ltr"
          className="text-left"
          value={days}
          onChange={(e) => setDays(e.target.value)}
        />

        <div className="flex items-start gap-2.5 rounded-xl border border-neon-500/25 bg-neon-500/[.05] p-3.5">
          <Banknote className="mt-0.5 size-4 shrink-0 text-neon-400" />
          <p className="text-[11.5px] leading-6 text-slate-400">
            پس از پذیرش، هزینه و دستمزد را اعلام می‌کنی — یا اول درخواست بازدید حضوری می‌دهی و
            بعد قیمت می‌گذاری. تا تایید مشتری، پرداختی انجام نمی‌شود.
          </p>
        </div>
      </div>
    </Modal>
  )
}

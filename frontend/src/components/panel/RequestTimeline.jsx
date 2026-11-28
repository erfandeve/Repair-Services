import { Ban, Check, CreditCard, Hammer, PartyPopper, Receipt, Send, UserCheck } from 'lucide-react'
import { formatDateTime } from '@/lib/utils'
import { REQUEST_FLOW, REQUEST_STATUS_META } from '@/lib/constants'
import { cn } from '@/lib/utils'

const STEP_ICONS = {
  pending: Send,
  accepted: UserCheck,
  quoted: Receipt,
  paid: CreditCard,
  in_progress: Hammer,
  completed: PartyPopper,

}

const STEP_TIME = {
  pending: 'created_at',
  accepted: 'accepted_at',
  quoted: (r) => r.quote?.submitted_at,
  paid: (r) => r.settlement?.confirmed_at,
  in_progress: 'started_at',
  completed: 'completed_at',

}

/** خط زمانی وضعیت درخواست — همان REQUEST_FLOW بک‌اند */
export function RequestTimeline({ request }) {
  if (request.status === 'cancelled') {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-rose-glow/25 bg-rose-glow/8 p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-glow/15 text-rose-glow">
          <Ban className="size-5" />
        </span>
        <div>
          <p className="text-[13px] font-bold text-rose-glow">این درخواست لغو شده است</p>
          {request.cancel_reason && (
            <p className="mt-1 text-[12px] text-slate-400">دلیل: {request.cancel_reason}</p>
          )}
        </div>
      </div>
    )
  }

  const current = REQUEST_STATUS_META[request.status]?.step ?? 1

  return (
    <div className="relative">
      <div className="absolute right-5 top-5 bottom-5 w-px bg-ink-700 sm:right-0 sm:left-0 sm:top-5 sm:bottom-auto sm:h-px sm:w-auto" />

      <ol className="relative grid gap-6 sm:grid-cols-6 sm:gap-2">
        {REQUEST_FLOW.map((status) => {
          const meta = REQUEST_STATUS_META[status]
          const Icon = STEP_ICONS[status]
          const done = current > meta.step
          const active = current === meta.step
          const timeField = STEP_TIME[status]
          const time = typeof timeField === 'function' ? timeField(request) : request[timeField]

          return (
            <li key={status} className="relative flex gap-4 sm:flex-col sm:items-center sm:text-center">
              <span
                className={cn(
                  'z-10 grid size-10 shrink-0 place-items-center rounded-xl border transition-all',
                  done && 'border-lime-glow/40 bg-lime-glow/12 text-lime-glow',
                  active &&
                    'border-neon-500/60 bg-neon-500/12 text-neon-400 shadow-[0_0_24px_-6px_rgba(34,225,255,1)]',
                  !done && !active && 'border-ink-600 bg-ink-850 text-slate-600',
                )}
              >
                {done ? <Check className="size-4.5" /> : <Icon className="size-4.5" />}
              </span>

              <div className="pt-1 sm:pt-0">
                <p
                  className={cn(
                    'text-[11.5px] font-bold leading-4',
                    active ? 'text-neon-400' : done ? 'text-slate-200' : 'text-slate-600',
                  )}
                >
                  {meta.label}
                </p>
                {time && <p className="mt-1 text-[10px] text-slate-500">{formatDateTime(time)}</p>}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

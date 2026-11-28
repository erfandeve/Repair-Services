import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, CheckCheck, Headset, Send } from 'lucide-react'
import { Badge, Button, Card, PageLoader, Textarea } from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { TicketStatus } from '@/components/panel/StatusBadge'
import { useAuth } from '@/store/authStore'
import { useApi, useAction } from '@/hooks/useApi'
import * as ticketService from '@/services/ticketService'
import { toast } from '@/store/toastStore'
import { cn, formatDateTime } from '@/lib/utils'
import { TICKET_PRIORITY_META } from '@/lib/constants'
import NotFound from '@/pages/public/NotFound'
import { FetchError, isMissing } from '@/components/ui/FetchError'

/**
 * گفتگوی تیکت — همین کامپوننت هم برای کاربر و هم برای ادمین استفاده می‌شود.
 * @param {{basePath?: string, isAdmin?: boolean}} props
 */
export default function TicketDetail({ basePath = '/panel', isAdmin = false }) {
  const { id } = useParams()
  const { user } = useAuth()
  const [body, setBody] = useState('')

  const {
    data: ticket,
    loading,
    error,
    refetch,
  } = useApi(() => ticketService.getTicket(id, isAdmin ? null : user.id), [id])

  const reply = useAction(ticketService.replyTicket)
  const close = useAction(ticketService.closeTicket)

  if (loading) return <PageLoader />
  // ۴۰۴/۴۰۳ یعنی واقعاً وجود ندارد؛ خطای شبکه یا timeout فقط یعنی الان نشد
  if (error && isMissing(error)) return <NotFound />
  if (error) return <FetchError error={error} onRetry={refetch} />
  if (!ticket) return <NotFound />

  const send = async (e) => {
    e.preventDefault()
    if (body.trim().length < 2) return
    try {
      await reply.run(ticket.id, user.id, body.trim())
      setBody('')
      refetch()
    } catch (err) {
      toast.error(err.message ?? 'ارسال پاسخ ناموفق بود.')
    }
  }

  const closeTicket = async () => {
    try {
      await close.run(ticket.id, user.id)
      toast.info('تیکت بسته شد.')
      refetch()
    } catch (err) {
      toast.error(err.message ?? 'بستن تیکت ناموفق بود.')
    }
  }

  const isClosed = ticket.status === 'closed'

  return (
    <>
      <Link
        to={`${basePath}/tickets`}
        className="mb-5 inline-flex items-center gap-1.5 text-[12.5px] text-slate-500 transition hover:text-neon-400"
      >
        <ArrowRight className="size-3.5" />
        بازگشت به لیست تیکت‌ها
      </Link>

      <PanelHeader
        title={ticket.subject}
        description={`تیکت #${ticket.id.toLocaleString('fa-IR')} • ${ticket.department} • ثبت در ${formatDateTime(ticket.created_at)}`}
        badge={
          <div className="flex gap-2">
            <TicketStatus status={ticket.status} />
            <Badge tone={TICKET_PRIORITY_META[ticket.priority]?.tone}>
              {TICKET_PRIORITY_META[ticket.priority]?.label}
            </Badge>
          </div>
        }
        action={
          !isClosed && (
            <Button variant="secondary" onClick={closeTicket} loading={close.loading}>
              <CheckCheck className="size-4" />
              بستن تیکت
            </Button>
          )
        }
      />

      {isAdmin && (
        <Card className="mb-6 flex items-center gap-3.5">
          <img
            src={ticket.user?.avatar}
            alt=""
            className="size-11 rounded-xl border border-ink-600"
          />
          <div>
            <p className="text-[13px] font-bold text-slate-100">{ticket.user?.name}</p>
            <p dir="ltr" className="mt-0.5 text-right font-mono text-[11.5px] text-slate-500">
              {ticket.user?.phone}
            </p>
          </div>
          {ticket.request_id && (
            <Link
              to={`/admin/requests?q=${ticket.request_id}`}
              className="mr-auto text-[12px] font-semibold text-neon-400 hover:underline"
            >
              درخواست #{ticket.request_id.toLocaleString('fa-IR')}
            </Link>
          )}
        </Card>
      )}

      {/* گفتگو */}
      <Card className="p-0">
        <div className="space-y-5 p-5 sm:p-6">
          {ticket.messages.map((m) => {
            const isSupport = m.sender_role === 'admin'
            const mine = m.sender_id === user.id

            return (
              <div
                key={m.id}
                className={cn('flex gap-3', mine ? 'flex-row-reverse' : 'flex-row')}
              >
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-xl border text-[11px] font-black',
                    isSupport
                      ? 'border-neon-500/30 bg-neon-500/10 text-neon-400'
                      : 'border-ink-600 bg-ink-800 text-slate-400',
                  )}
                >
                  {isSupport ? <Headset className="size-4" /> : (m.sender_role === 'technician' ? 'م' : 'ک')}
                </span>

                <div className={cn('max-w-[80%]', mine && 'text-left')}>
                  <div
                    className={cn(
                      'rounded-2xl border p-4',
                      isSupport
                        ? 'border-neon-500/25 bg-neon-500/[.06]'
                        : mine
                          ? 'border-electric-500/25 bg-electric-500/[.06]'
                          : 'border-ink-700 bg-ink-850/70',
                    )}
                  >
                    <p className="whitespace-pre-wrap text-right text-[13px] leading-7 text-slate-200">
                      {m.body}
                    </p>
                  </div>
                  <p
                    className={cn(
                      'mt-1.5 text-[10.5px] text-slate-600',
                      mine ? 'text-left' : 'text-right',
                    )}
                  >
                    {isSupport ? 'پشتیبانی' : mine ? 'شما' : ticket.user?.name} •{' '}
                    {formatDateTime(m.created_at)}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        {/* پاسخ */}
        <div className="border-t border-ink-700 p-5">
          {isClosed ? (
            <p className="rounded-xl border border-dashed border-ink-600 py-4 text-center text-[12.5px] text-slate-500">
              این تیکت بسته شده است. برای پیگیری، تیکت جدیدی ثبت کن.
            </p>
          ) : (
            <form onSubmit={send} className="space-y-3">
              <Textarea
                rows={3}
                placeholder="پاسخت را بنویس…"
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              <div className="flex justify-end">
                <Button type="submit" loading={reply.loading} disabled={body.trim().length < 2}>
                  <Send className="size-4" />
                  ارسال پاسخ
                </Button>
              </div>
            </form>
          )}
        </div>
      </Card>
    </>
  )
}

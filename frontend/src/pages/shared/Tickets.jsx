import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LifeBuoy, MessageSquare, Plus } from 'lucide-react'
import { Badge, Button, Card, EmptyState, PageLoader, Tabs } from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { TicketStatus } from '@/components/panel/StatusBadge'
import { useAuth } from '@/store/authStore'
import { useApi } from '@/hooks/useApi'
import * as ticketService from '@/services/ticketService'
import { timeAgo } from '@/lib/utils'
import { TICKET_PRIORITY_META } from '@/lib/constants'

const TABS = [
  { value: 'all', label: 'همه' },
  { value: 'open', label: 'باز' },
  { value: 'pending', label: 'در حال بررسی' },
  { value: 'closed', label: 'بسته' },
]

/** لیست تیکت‌ها — مسیر پایه بسته به نقش فرق می‌کند (/panel یا /tech) */
export default function Tickets({ basePath = '/panel' }) {
  const { user } = useAuth()
  const [status, setStatus] = useState('all')
  const { data: tickets, loading } = useApi(
    () => ticketService.listTickets(user.id, { status }),
    [user.id, status],
  )

  return (
    <>
      <PanelHeader
        title="تیکت‌های پشتیبانی"
        description="سوال یا مشکلی داری؟ تیکت بزن، تیم پشتیبانی پاسخ می‌دهد."
        action={
          <Button to={`${basePath}/tickets/new`}>
            <Plus className="size-4" />
            تیکت جدید
          </Button>
        }
      />

      <Tabs tabs={TABS} value={status} onChange={setStatus} className="mb-6" />

      {loading ? (
        <PageLoader />
      ) : tickets?.length ? (
        <div className="space-y-3.5">
          {tickets.map((t) => (
            <Link key={t.id} to={`${basePath}/tickets/${t.id}`}>
              <Card hover className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-[14rem] flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-[14px] font-bold text-slate-100">{t.subject}</h3>
                      <TicketStatus status={t.status} />
                      <Badge tone={TICKET_PRIORITY_META[t.priority]?.tone}>
                        {TICKET_PRIORITY_META[t.priority]?.label}
                      </Badge>
                    </div>

                    {t.last_message && (
                      <p className="mt-2.5 line-clamp-1 text-[12.5px] text-slate-400">
                        {t.last_message.sender_role === 'admin' && (
                          <span className="ml-1 font-bold text-neon-400">پشتیبانی:</span>
                        )}
                        {t.last_message.body}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                      <span>#{t.id.toLocaleString('fa-IR')}</span>
                      <span>{t.department}</span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="size-3" />
                        {t.messages_count.toLocaleString('fa-IR')} پیام
                      </span>
                      <span>آخرین به‌روزرسانی: {timeAgo(t.updated_at)}</span>
                    </div>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={LifeBuoy}
          title="تیکتی نداری"
          description="اگر مشکلی با درخواست، پرداخت یا حسابت داری، تیکت بزن."
          action={
            <Button to={`${basePath}/tickets/new`}>
              <Plus className="size-4" />
              ثبت تیکت
            </Button>
          }
        />
      )}
    </>
  )
}

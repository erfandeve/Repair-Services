import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LifeBuoy, MessageSquare } from 'lucide-react'
import { Badge, Card, EmptyState, PageLoader, SearchInput, Tabs } from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { TicketStatus } from '@/components/panel/StatusBadge'
import { useApi } from '@/hooks/useApi'
import * as ticketService from '@/services/ticketService'
import { timeAgo } from '@/lib/utils'
import { ROLE_LABELS, TICKET_PRIORITY_META } from '@/lib/constants'

const TABS = [
  { value: 'all', label: 'همه' },
  { value: 'open', label: 'باز' },
  { value: 'pending', label: 'در حال بررسی' },
  { value: 'closed', label: 'بسته' },
]

export default function AdminTickets() {
  const [status, setStatus] = useState('all')
  const [q, setQ] = useState('')
  const { data: tickets, loading } = useApi(
    () => ticketService.listAllTickets({ status, q }),
    [status, q],
  )

  return (
    <>
      <PanelHeader title="تیکت‌های پشتیبانی" description="تیکت‌های همه‌ی کاربران." />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Tabs tabs={TABS} value={status} onChange={setStatus} className="flex-1" />
        <SearchInput value={q} onChange={setQ} placeholder="موضوع یا نام…" className="w-full sm:w-64" />
      </div>

      {loading ? (
        <PageLoader />
      ) : tickets?.length ? (
        <div className="space-y-3.5">
          {tickets.map((t) => (
            <Link key={t.id} to={`/admin/tickets/${t.id}`}>
              <Card hover className="p-5">
                <div className="flex flex-wrap items-start gap-4">
                  <img src={t.user?.avatar} alt="" className="size-11 rounded-xl border border-ink-600" />
                  <div className="min-w-[14rem] flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-[14px] font-bold text-slate-100">{t.subject}</h3>
                      <TicketStatus status={t.status} />
                      <Badge tone={TICKET_PRIORITY_META[t.priority]?.tone}>
                        {TICKET_PRIORITY_META[t.priority]?.label}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-[12px] text-slate-500">
                      {t.user?.name} ({ROLE_LABELS[t.user?.role]}) • {t.department}
                    </p>
                    {t.last_message && (
                      <p className="mt-2 line-clamp-1 text-[12.5px] text-slate-400">
                        {t.last_message.body}
                      </p>
                    )}
                    <div className="mt-2.5 flex items-center gap-4 text-[11px] text-slate-500">
                      <span className="flex items-center gap-1">
                        <MessageSquare className="size-3" />
                        {t.messages_count.toLocaleString('fa-IR')} پیام
                      </span>
                      <span>{timeAgo(t.updated_at)}</span>
                    </div>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState icon={LifeBuoy} title="تیکتی نیست" />
      )}
    </>
  )
}

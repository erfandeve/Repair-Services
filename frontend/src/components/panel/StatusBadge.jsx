import { Badge } from '@/components/ui'
import { REQUEST_STATUS_META, TICKET_STATUS_META, VERIFICATION_META, PAYMENT_STATUS_META, USER_STATUS_META } from '@/lib/constants'

export function RequestStatus({ status, dot = false }) {
  const meta = REQUEST_STATUS_META[status]
  if (!meta) return null
  return (
    <Badge tone={meta.tone} dot={dot && ['pending', 'in_progress'].includes(status)}>
      {meta.label}
    </Badge>
  )
}

export function TicketStatus({ status }) {
  const meta = TICKET_STATUS_META[status]
  return meta ? <Badge tone={meta.tone}>{meta.label}</Badge> : null
}

export function VerificationStatus({ status }) {
  const meta = VERIFICATION_META[status]
  return meta ? <Badge tone={meta.tone}>{meta.label}</Badge> : null
}

export function PaymentStatus({ status }) {
  const meta = PAYMENT_STATUS_META[status]
  return meta ? <Badge tone={meta.tone}>{meta.label}</Badge> : null
}

export function UserStatus({ status }) {
  const meta = USER_STATUS_META[status]
  return meta ? <Badge tone={meta.tone}>{meta.label}</Badge> : null
}

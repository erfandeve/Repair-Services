import { useState } from 'react'
import { Ban, CheckCircle2, Trash2, UserCog, Users as UsersIcon } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  PageLoader,
  SearchInput,
  Table,
  Tabs,
} from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { UserStatus } from '@/components/panel/StatusBadge'
import { useApi, useAction } from '@/hooks/useApi'
import * as adminService from '@/services/adminService'
import { toast } from '@/store/toastStore'
import { formatDate, formatNumber } from '@/lib/utils'
import { ROLE_LABELS } from '@/lib/constants'

const TABS = [
  { value: 'all', label: 'همه' },
  { value: 'customer', label: 'مشتریان' },
  { value: 'technician', label: 'متخصصان' },
]

export default function AdminUsers() {
  const [role, setRole] = useState('all')
  const [q, setQ] = useState('')
  const [confirm, setConfirm] = useState(null) // {type:'suspend'|'activate'|'delete', user}

  const { data: users, loading, refetch } = useApi(
    () => adminService.listUsers({ role, q }),
    [role, q],
  )
  const statusAction = useAction(adminService.setUserStatus)
  const deleteAction = useAction(adminService.deleteUser)

  const runConfirm = async () => {
    const { type, user } = confirm
    try {
      if (type === 'delete') {
        await deleteAction.run(user.id)
        toast.info('کاربر حذف شد.')
      } else {
        await statusAction.run(user.id, type === 'suspend' ? 'suspended' : 'active')
        toast.success(type === 'suspend' ? 'کاربر تعلیق شد.' : 'کاربر فعال شد.')
      }
      refetch()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'کاربر',
      render: (u) => (
        <div className="flex items-center gap-3">
          <img src={u.avatar} alt="" className="size-9 rounded-lg border border-ink-600" />
          <div>
            <p className="text-[13px] font-bold text-slate-200">{u.name}</p>
            <p dir="ltr" className="text-right font-mono text-[11px] text-slate-500">{u.phone}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'نقش',
      render: (u) => (
        <Badge tone={u.role === 'technician' ? 'electric' : 'neon'}>{ROLE_LABELS[u.role]}</Badge>
      ),
    },
    {
      key: 'meta',
      label: 'اطلاعات',
      render: (u) =>
        u.role === 'technician' ? (
          <span className="text-[12px] text-slate-400">
            {u.technician?.verification_status === 'approved' ? 'تاییدشده' : 'در انتظار تایید'} •{' '}
            {formatNumber(u.technician?.jobs_done ?? 0)} کار
          </span>
        ) : (
          <span className="text-[12px] text-slate-400">
            {formatNumber(u.requests_count ?? 0)} درخواست
          </span>
        ),
    },
    { key: 'status', label: 'وضعیت', render: (u) => <UserStatus status={u.status} /> },
    { key: 'created_at', label: 'عضویت', render: (u) => <span className="text-[12px] text-slate-400">{formatDate(u.created_at)}</span> },
    {
      key: 'actions',
      label: '',
      render: (u) => (
        <div className="flex justify-end gap-1.5">
          {u.status === 'suspended' ? (
            <button
              onClick={() => setConfirm({ type: 'activate', user: u })}
              title="فعال‌سازی"
              className="grid size-8 place-items-center rounded-lg text-lime-glow transition hover:bg-lime-glow/10"
            >
              <CheckCircle2 className="size-4" />
            </button>
          ) : (
            <button
              onClick={() => setConfirm({ type: 'suspend', user: u })}
              title="تعلیق"
              className="grid size-8 place-items-center rounded-lg text-amber-glow transition hover:bg-amber-glow/10"
            >
              <Ban className="size-4" />
            </button>
          )}
          <button
            onClick={() => setConfirm({ type: 'delete', user: u })}
            title="حذف"
            className="grid size-8 place-items-center rounded-lg text-rose-glow transition hover:bg-rose-glow/10"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PanelHeader title="مدیریت کاربران" description="مشتریان و متخصصان پلتفرم." />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Tabs tabs={TABS} value={role} onChange={setRole} className="flex-1" />
        <SearchInput value={q} onChange={setQ} placeholder="نام یا موبایل…" className="w-full sm:w-64" />
      </div>

      {loading ? (
        <PageLoader />
      ) : (
        <Card className="p-0">
          <Table
            columns={columns}
            rows={users ?? []}
            empty={<EmptyState icon={UsersIcon} title="کاربری یافت نشد" />}
          />
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        danger={confirm?.type !== 'activate'}
        title={
          confirm?.type === 'delete'
            ? 'حذف کاربر'
            : confirm?.type === 'suspend'
              ? 'تعلیق کاربر'
              : 'فعال‌سازی کاربر'
        }
        confirmLabel={
          confirm?.type === 'delete' ? 'حذف' : confirm?.type === 'suspend' ? 'تعلیق' : 'فعال کن'
        }
        message={
          confirm?.type === 'delete'
            ? `«${confirm?.user?.name}» و اطلاعاتش حذف می‌شود. این کار برگشت‌ناپذیر است.`
            : confirm?.type === 'suspend'
              ? `«${confirm?.user?.name}» تعلیق می‌شود و نمی‌تواند وارد شود.`
              : `«${confirm?.user?.name}» دوباره فعال می‌شود.`
        }
      />
    </>
  )
}

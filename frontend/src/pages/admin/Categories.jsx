import { useState } from 'react'
import { LayoutGrid, Pencil, Plus, Trash2, X } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Input,
  Modal,
  PageLoader,
  Select,
  Switch,
  Textarea,
} from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { useApi, useAction } from '@/hooks/useApi'
import * as adminService from '@/services/adminService'
import { toast } from '@/store/toastStore'
import { cn, formatNumber, formatToman, toEnglishDigits } from '@/lib/utils'

const ICONS = ['droplet', 'flame', 'fan', 'gauge', 'pipe', 'wrench', 'box', 'zap', 'hard-hat', 'door-open']
const COLORS = ['#22e1ff', '#2e7dff', '#5ceeff', '#f5a524', '#35d07f', '#f4506a', '#6aa5ff']

export default function AdminCategories() {
  const { data: categories, loading, refetch } = useApi(() => adminService.listAllCategories(), [])
  const [editing, setEditing] = useState(null) // object | 'new' | null
  const [deleteId, setDeleteId] = useState(null)
  const deleteAction = useAction(adminService.deleteCategory)

  const del = async () => {
    try {
      await deleteAction.run(deleteId)
      toast.info('دسته‌بندی حذف شد.')
      refetch()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  return (
    <>
      <PanelHeader
        title="دسته‌بندی خدمات"
        description="گروه‌های خدمت و زیرخدمت‌های هرکدام."
        action={
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-4" />
            دسته جدید
          </Button>
        }
      />

      {loading ? (
        <PageLoader />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {categories?.map((c) => (
            <Card key={c.id} className="flex flex-col">
              <div className="flex items-start gap-3.5">
                <IconTile name={c.icon} color={c.color} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[14.5px] font-bold text-slate-100">{c.name}</p>
                    {!c.is_active && <Badge tone="slate">غیرفعال</Badge>}
                  </div>
                  <p className="mt-1 line-clamp-1 text-[12px] text-slate-400">{c.description}</p>
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {(c.services ?? []).map((s) => (
                  <span key={s} className="rounded-lg border border-ink-600 px-2.5 py-1 text-[11px] text-slate-400">
                    {s}
                  </span>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-ink-700/70 pt-4">
                <div className="flex gap-4 text-[11.5px] text-slate-500">
                  <span>{formatNumber(c.requests_count)} پروژه</span>
                  <span>{formatNumber(c.technicians_count)} متخصص</span>
                  <span>از {formatToman(c.base_price)}</span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setEditing(c)}
                    className="grid size-8 place-items-center rounded-lg text-neon-400 transition hover:bg-neon-500/10"
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button
                    onClick={() => setDeleteId(c.id)}
                    className="grid size-8 place-items-center rounded-lg text-rose-glow transition hover:bg-rose-glow/10"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <CategoryModal
        editing={editing}
        onClose={() => setEditing(null)}
        onDone={refetch}
      />

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={del}
        title="حذف دسته‌بندی"
        message="اگر پروژه‌ای با این دسته ثبت شده باشد، قابل حذف نیست (می‌توانید غیرفعالش کنید)."
        confirmLabel="حذف"
      />
    </>
  )
}

function CategoryModal({ editing, onClose, onDone }) {
  const isNew = editing === 'new'
  const [form, setForm] = useState(null)
  const { run, loading } = useAction(adminService.saveCategory)

  // مقداردهی اولیه فرم هنگام باز شدن
  if (editing && !form) {
    setForm(
      isNew
        ? { name: '', description: '', icon: 'wrench', color: '#22e1ff', base_price: '', is_active: true, services: [] }
        : { ...editing, base_price: String(editing.base_price ?? '') },
    )
  }
  if (editing && form) {
    // reset when switching target
    if (!isNew && form.id !== editing.id) setForm({ ...editing, base_price: String(editing.base_price ?? '') })
  }

  const close = () => {
    setForm(null)
    onClose()
  }

  const [newService, setNewService] = useState('')

  const submit = async () => {
    if (form.name.trim().length < 2) return toast.error('نام دسته را وارد کنید.')
    try {
      await run({
        ...form,
        id: isNew ? undefined : editing.id,
        base_price: Number(toEnglishDigits(form.base_price)) || 0,
      })
      toast.success(isNew ? 'دسته اضافه شد.' : 'دسته به‌روزرسانی شد.')
      close()
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'خطا.')
    }
  }

  if (!editing || !form) return null

  return (
    <Modal
      open={Boolean(editing)}
      onClose={close}
      title={isNew ? 'دسته‌بندی جدید' : `ویرایش ${editing.name}`}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            انصراف
          </Button>
          <Button onClick={submit} loading={loading}>
            ذخیره
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input label="نام دسته" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Textarea label="توضیح" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />

        <Input
          label="حداقل قیمت (تومان)"
          dir="ltr"
          className="text-left"
          inputMode="numeric"
          value={form.base_price}
          onChange={(e) => setForm({ ...form, base_price: toEnglishDigits(e.target.value).replace(/\D/g, '') })}
        />

        {/* آیکون و رنگ */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-[13px] font-medium text-slate-300">آیکون</p>
            <div className="flex flex-wrap gap-2">
              {ICONS.map((ic) => (
                <button
                  key={ic}
                  onClick={() => setForm({ ...form, icon: ic })}
                  className={cn(
                    'grid size-10 place-items-center rounded-lg border transition',
                    form.icon === ic ? 'border-neon-500 bg-neon-500/10' : 'border-ink-600 hover:border-ink-500',
                  )}
                >
                  <IconTile name={ic} color={form.color} size="sm" className="!size-6 !border-0 !bg-transparent !shadow-none" />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium text-slate-300">رنگ</p>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((col) => (
                <button
                  key={col}
                  onClick={() => setForm({ ...form, color: col })}
                  className={cn(
                    'size-8 rounded-lg border-2 transition',
                    form.color === col ? 'border-white' : 'border-transparent',
                  )}
                  style={{ background: col }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* زیرخدمت‌ها */}
        <div>
          <p className="mb-2 text-[13px] font-medium text-slate-300">زیرخدمت‌ها</p>
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {(form.services ?? []).map((s) => (
              <span
                key={s}
                className="flex items-center gap-1.5 rounded-lg border border-ink-600 bg-ink-850/60 px-2.5 py-1.5 text-[12px] text-slate-300"
              >
                {s}
                <button
                  onClick={() => setForm({ ...form, services: form.services.filter((x) => x !== s) })}
                  className="text-slate-500 hover:text-rose-glow"
                >
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={newService}
              onChange={(e) => setNewService(e.target.value)}
              placeholder="نام زیرخدمت جدید"
              wrapperClassName="flex-1"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newService.trim()) {
                  e.preventDefault()
                  setForm({ ...form, services: [...(form.services ?? []), newService.trim()] })
                  setNewService('')
                }
              }}
            />
            <Button
              variant="secondary"
              onClick={() => {
                if (newService.trim()) {
                  setForm({ ...form, services: [...(form.services ?? []), newService.trim()] })
                  setNewService('')
                }
              }}
            >
              افزودن
            </Button>
          </div>
        </div>

        <Switch
          checked={form.is_active}
          onChange={(v) => setForm({ ...form, is_active: v })}
          label="دسته فعال باشد"
          description="دسته‌های غیرفعال در سایت نمایش داده نمی‌شوند."
        />
      </div>
    </Modal>
  )
}

import { useState } from 'react'
import { Package, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PageLoader,
  SearchInput,
  Select,
  Switch,
  Table,
  Textarea,
} from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { FileDrop } from '@/components/panel/FileDrop'
import { useApi, useAction } from '@/hooks/useApi'
import * as adminService from '@/services/adminService'
import * as catalog from '@/services/catalogService'
import { toast } from '@/store/toastStore'
import { formatNumber, formatToman, toEnglishDigits } from '@/lib/utils'

export default function AdminProducts() {
  const [q, setQ] = useState('')
  const [category_id, setCategory] = useState('all')
  const [editing, setEditing] = useState(null)
  const [deleteId, setDeleteId] = useState(null)

  const { data: categories } = useApi(() => catalog.listProductCategories(), [])
  const { data: products, loading, refetch } = useApi(
    () => adminService.listAllProducts({ q, category_id }),
    [q, category_id],
  )
  const deleteAction = useAction(adminService.deleteProduct)

  const del = async () => {
    await deleteAction.run(deleteId)
    toast.info('محصول حذف شد.')
    refetch()
  }

  const columns = [
    {
      key: 'name',
      label: 'محصول',
      render: (p) => (
        <div className="flex items-center gap-3">
          <img src={p.images?.[0]} alt="" className="size-11 rounded-lg border border-ink-600 object-cover" />
          <div className="min-w-0">
            <p className="line-clamp-1 text-[13px] font-bold text-slate-200">{p.name}</p>
            <p className="text-[11px] text-slate-500">{p.brand}</p>
          </div>
        </div>
      ),
    },
    { key: 'category', label: 'دسته', render: (p) => <span className="text-[12px] text-slate-400">{p.category?.name}</span> },
    {
      key: 'price',
      label: 'قیمت',
      render: (p) => (
        <div>
          <span className="text-[12.5px] font-bold text-neon-400">{formatToman(p.final_price)}</span>
          {p.discount_percent > 0 && <Badge tone="rose" className="mr-2">{formatNumber(p.discount_percent)}٪</Badge>}
        </div>
      ),
    },
    {
      key: 'stock',
      label: 'موجودی',
      render: (p) => (
        <span className={p.stock > 0 ? 'text-[12.5px] text-slate-300' : 'text-[12.5px] text-rose-glow'}>
          {p.stock > 0 ? formatNumber(p.stock) : 'ناموجود'}
        </span>
      ),
    },
    { key: 'featured', label: 'ویژه', render: (p) => (p.is_featured ? <Sparkles className="size-4 text-amber-glow" /> : <span className="text-slate-600">—</span>) },
    {
      key: 'actions',
      label: '',
      render: (p) => (
        <div className="flex justify-end gap-1.5">
          <button onClick={() => setEditing(p)} className="grid size-8 place-items-center rounded-lg text-neon-400 transition hover:bg-neon-500/10">
            <Pencil className="size-4" />
          </button>
          <button onClick={() => setDeleteId(p.id)} className="grid size-8 place-items-center rounded-lg text-rose-glow transition hover:bg-rose-glow/10">
            <Trash2 className="size-4" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PanelHeader
        title="مدیریت محصولات"
        description="افزودن، ویرایش و حذف محصولات فروشگاه."
        action={
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-4" />
            محصول جدید
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap gap-3">
        <SearchInput value={q} onChange={setQ} placeholder="نام محصول…" className="flex-1" />
        <Select
          value={category_id}
          onChange={(e) => setCategory(e.target.value)}
          options={[
            { value: 'all', label: 'همه دسته‌ها' },
            ...(categories ?? []).map((c) => ({ value: c.id, label: c.name })),
          ]}
          className="w-48"
        />
      </div>

      {loading ? (
        <PageLoader />
      ) : (
        <Card className="p-0">
          <Table columns={columns} rows={products ?? []} empty={<EmptyState icon={Package} title="محصولی یافت نشد" />} />
        </Card>
      )}

      <ProductModal editing={editing} categories={categories} onClose={() => setEditing(null)} onDone={refetch} />

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={del}
        title="حذف محصول"
        message="این محصول از فروشگاه حذف می‌شود."
        confirmLabel="حذف"
      />
    </>
  )
}

function ProductModal({ editing, categories, onClose, onDone }) {
  const isNew = editing === 'new'
  const [form, setForm] = useState(null)
  const { run, loading } = useAction(adminService.saveProduct)

  if (editing && !form) {
    setForm(
      isNew
        ? { name: '', brand: '', category_id: categories?.[0]?.id ?? 1, price: '', discount_price: '', stock: '', description: '', is_featured: false, images: [] }
        : {
            ...editing,
            price: String(editing.price ?? ''),
            discount_price: editing.discount_price ? String(editing.discount_price) : '',
            stock: String(editing.stock ?? ''),
            images: (editing.images ?? []).map((img) => ({ name: 'image', data: img })),
          },
    )
  }
  if (editing && form && !isNew && form.id !== editing.id) {
    setForm({
      ...editing,
      price: String(editing.price ?? ''),
      discount_price: editing.discount_price ? String(editing.discount_price) : '',
      stock: String(editing.stock ?? ''),
      images: (editing.images ?? []).map((img) => ({ name: 'image', data: img })),
    })
  }

  const close = () => {
    setForm(null)
    onClose()
  }

  const submit = async () => {
    if (form.name.trim().length < 3) return toast.error('نام محصول را کامل وارد کنید.')
    try {
      await run({
        ...form,
        id: isNew ? undefined : editing.id,
        price: Number(toEnglishDigits(form.price)) || 0,
        discount_price: form.discount_price ? Number(toEnglishDigits(form.discount_price)) : null,
        stock: Number(toEnglishDigits(form.stock)) || 0,
        category_id: Number(form.category_id),
        images: form.images.map((i) => i.data),
      })
      toast.success(isNew ? 'محصول اضافه شد.' : 'محصول به‌روزرسانی شد.')
      close()
      onDone()
    } catch (err) {
      toast.error(err.errors ? Object.values(err.errors)[0][0] : (err.message ?? 'خطا.'))
    }
  }

  if (!editing || !form) return null

  return (
    <Modal
      open={Boolean(editing)}
      onClose={close}
      title={isNew ? 'محصول جدید' : `ویرایش ${editing.name}`}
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
        <Input label="نام محصول" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="برند" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
          <Select
            label="دسته‌بندی"
            value={form.category_id}
            onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            options={(categories ?? []).map((c) => ({ value: c.id, label: c.name }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="قیمت (تومان)" dir="ltr" className="text-left" inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: toEnglishDigits(e.target.value).replace(/\D/g, '') })} />
          <Input label="قیمت با تخفیف" dir="ltr" className="text-left" inputMode="numeric" value={form.discount_price} onChange={(e) => setForm({ ...form, discount_price: toEnglishDigits(e.target.value).replace(/\D/g, '') })} />
          <Input label="موجودی" dir="ltr" className="text-left" inputMode="numeric" value={form.stock} onChange={(e) => setForm({ ...form, stock: toEnglishDigits(e.target.value).replace(/\D/g, '') })} />
        </div>

        <Textarea label="توضیحات" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />

        <div>
          <p className="mb-2 text-[13px] font-medium text-slate-300">تصاویر محصول</p>
          <FileDrop files={form.images} onChange={(images) => setForm({ ...form, images })} max={4} />
        </div>

        <Switch
          checked={form.is_featured}
          onChange={(v) => setForm({ ...form, is_featured: v })}
          label="محصول ویژه (اسلایدر صفحه اصلی)"
        />
      </div>
    </Modal>
  )
}

import { useState } from 'react'
import { Building2, Image, Info, Plus, Share2, Trash2 } from 'lucide-react'
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  Input,
  Modal,
  PageLoader,
  Textarea,
} from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { FileDrop } from '@/components/panel/FileDrop'
import { useApi, useAction } from '@/hooks/useApi'
import * as adminService from '@/services/adminService'
import { settingsStore } from '@/hooks/useSettings'
import * as catalog from '@/services/catalogService'
import { toast } from '@/store/toastStore'

export default function AdminSettings() {
  const { data: settings, loading, refetch } = useApi(() => catalog.getSettings(), [])

  if (loading || !settings) return <PageLoader />

  return (
    <>
      <PanelHeader
        title="تنظیمات سایت"
        description="اطلاعات عمومی، تماس، شبکه‌های اجتماعی و اسلایدهای صفحه اصلی."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <GeneralForm settings={settings} onDone={refetch} />
        <SocialsForm settings={settings} onDone={refetch} />
      </div>

      <PagesForm settings={settings} onDone={refetch} />
      <HeroSlides settings={settings} onDone={refetch} />
    </>
  )
}

/* ------------------------------------------------------------- عمومی ------ */

function GeneralForm({ settings, onDone }) {
  const [form, setForm] = useState({
    site_name: settings.site_name,
    tagline: settings.tagline,
    phone: settings.phone,
    landline: settings.landline ?? '',
    support_phone: settings.support_phone,
    email: settings.email,
    address: settings.address,
    postal_code: settings.postal_code ?? '',
    working_hours: settings.working_hours,
    commission_percent: settings.commission_percent,
    deposit_percent: settings.deposit_percent,
  })
  const { run, loading } = useAction(adminService.updateSettings)

  const save = async () => {
    const res = await run(form)
    settingsStore.getState().update(res)
    toast.success('تنظیمات ذخیره شد.')
    onDone()
  }

  return (
    <Card>
      <CardHeader title="اطلاعات عمومی" icon={Building2} />
      <div className="space-y-4">
        <Input label="نام سایت" value={form.site_name} onChange={(e) => setForm({ ...form, site_name: e.target.value })} />
        <Input label="شعار" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="تلفن" dir="ltr" className="text-left" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="پشتیبانی اضطراری" dir="ltr" className="text-left" value={form.support_phone} onChange={(e) => setForm({ ...form, support_phone: e.target.value })} />
          <Input label="تلفن ثابت" dir="ltr" className="text-left" value={form.landline} onChange={(e) => setForm({ ...form, landline: e.target.value })} />
          <Input label="کد پستی" dir="ltr" className="text-left" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} />
        </div>
        <Input label="ایمیل" dir="ltr" className="text-left" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Textarea label="آدرس" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <Input label="ساعات کاری" value={form.working_hours} onChange={(e) => setForm({ ...form, working_hours: e.target.value })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="کمیسیون (٪)" dir="ltr" className="text-left" type="number" value={form.commission_percent} onChange={(e) => setForm({ ...form, commission_percent: e.target.value })} />
          <Input label="بیعانه (٪)" dir="ltr" className="text-left" type="number" value={form.deposit_percent} onChange={(e) => setForm({ ...form, deposit_percent: e.target.value })} />
        </div>
        <Button onClick={save} loading={loading} className="w-full">
          ذخیره
        </Button>
      </div>
    </Card>
  )
}

/* ------------------------------------------------------ شبکه اجتماعی ------ */

function SocialsForm({ settings, onDone }) {
  const [socials, setSocials] = useState({ ...settings.socials })
  const { run, loading } = useAction(adminService.updateSettings)

  const save = async () => {
    const res = await run({ socials })
    settingsStore.getState().update(res)
    toast.success('شبکه‌های اجتماعی ذخیره شد.')
    onDone()
  }

  return (
    <Card className="h-fit">
      <CardHeader title="شبکه‌های اجتماعی" icon={Share2} />
      <div className="space-y-4">
        {[
          { key: 'instagram', label: 'اینستاگرام' },
          { key: 'telegram', label: 'تلگرام' },
          { key: 'whatsapp', label: 'واتساپ' },
          { key: 'linkedin', label: 'لینکدین' },
        ].map((s) => (
          <Input
            key={s.key}
            label={s.label}
            dir="ltr"
            className="text-left"
            value={socials[s.key] ?? ''}
            onChange={(e) => setSocials({ ...socials, [s.key]: e.target.value })}
          />
        ))}
        <Button onClick={save} loading={loading} variant="secondary" className="w-full">
          ذخیره
        </Button>
      </div>
    </Card>
  )
}

/* -------------------------------------------------------- صفحات ثابت ------ */

function PagesForm({ settings, onDone }) {
  const [pages, setPages] = useState(structuredClone(settings.pages))
  const { run, loading } = useAction(adminService.updateSettings)

  const save = async () => {
    const res = await run({ pages })
    settingsStore.getState().update(res)
    toast.success('محتوای صفحات ذخیره شد.')
    onDone()
  }

  return (
    <Card className="mt-6">
      <CardHeader title="محتوای صفحات ثابت" subtitle="درباره ما، تماس با ما و قوانین" icon={Info} />
      <div className="space-y-5">
        {[
          { key: 'about', label: 'درباره ما' },
          { key: 'contact', label: 'تماس با ما' },
          { key: 'terms', label: 'قوانین' },
        ].map((p) => (
          <div key={p.key} className="rounded-xl border border-ink-700 bg-ink-850/40 p-4">
            <p className="mb-3 text-[13px] font-bold text-slate-200">{p.label}</p>
            <div className="space-y-3">
              <Input
                label="عنوان"
                value={pages[p.key].title}
                onChange={(e) => setPages({ ...pages, [p.key]: { ...pages[p.key], title: e.target.value } })}
              />
              <Textarea
                label="متن"
                rows={3}
                value={pages[p.key].body}
                onChange={(e) => setPages({ ...pages, [p.key]: { ...pages[p.key], body: e.target.value } })}
              />
            </div>
          </div>
        ))}
        <Button onClick={save} loading={loading}>
          ذخیره صفحات
        </Button>
      </div>
    </Card>
  )
}

/* ------------------------------------------------------- اسلایدرها -------- */

function HeroSlides({ settings, onDone }) {
  const [editing, setEditing] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const deleteAction = useAction(adminService.deleteHeroSlide)

  const del = async () => {
    const res = await deleteAction.run(deleteId)
    settingsStore.getState().update({ ...settingsStore.getState().settings, hero_slides: res })
    toast.info('اسلاید حذف شد.')
    onDone()
  }

  return (
    <Card className="mt-6">
      <CardHeader
        title="اسلایدهای هیرو صفحه اصلی"
        icon={Image}
        action={
          <Button size="sm" variant="secondary" onClick={() => setEditing('new')}>
            <Plus className="size-4" />
            اسلاید جدید
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {settings.hero_slides.map((s) => (
          <div key={s.id} className="overflow-hidden rounded-xl border border-ink-700 bg-ink-850/40">
            <div className="relative aspect-video">
              <img src={s.image} alt="" className="size-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 to-transparent" />
              <div className="absolute inset-x-3 bottom-3">
                <p className="line-clamp-1 text-[12.5px] font-bold text-slate-100">{s.title}</p>
              </div>
            </div>
            <div className="flex items-center justify-between p-3">
              <span className="text-[11px] text-slate-500">{s.badge}</span>
              <div className="flex gap-1.5">
                <button onClick={() => setEditing(s)} className="text-[11px] font-semibold text-neon-400 hover:underline">
                  ویرایش
                </button>
                <button onClick={() => setDeleteId(s.id)} className="grid size-6 place-items-center rounded text-rose-glow hover:bg-rose-glow/10">
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <SlideModal editing={editing} onClose={() => setEditing(null)} onDone={onDone} />

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={del}
        title="حذف اسلاید"
        message="این اسلاید از صفحه اصلی حذف می‌شود."
        confirmLabel="حذف"
      />
    </Card>
  )
}

function SlideModal({ editing, onClose, onDone }) {
  const isNew = editing === 'new'
  const [form, setForm] = useState(null)
  const { run, loading } = useAction(adminService.saveHeroSlide)

  if (editing && !form) {
    setForm(
      isNew
        ? { title: '', subtitle: '', badge: '', cta: { label: 'ثبت درخواست', href: '/panel/requests/new' }, images: [] }
        : { ...editing, images: editing.image ? [{ name: 'slide', data: editing.image }] : [] },
    )
  }
  if (editing && form && !isNew && form.id !== editing.id) {
    setForm({ ...editing, images: editing.image ? [{ name: 'slide', data: editing.image }] : [] })
  }

  const close = () => {
    setForm(null)
    onClose()
  }

  const submit = async () => {
    if (form.title.trim().length < 3) return toast.error('عنوان اسلاید را وارد کنید.')
    try {
      const res = await run({
        id: isNew ? undefined : editing.id,
        title: form.title,
        subtitle: form.subtitle,
        badge: form.badge,
        cta: form.cta,
        image: form.images[0]?.data ?? editing?.image,
      })
      settingsStore.getState().update({ ...settingsStore.getState().settings, hero_slides: res })
      toast.success('اسلاید ذخیره شد.')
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
      title={isNew ? 'اسلاید جدید' : 'ویرایش اسلاید'}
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
        <Input label="عنوان" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <Textarea label="زیرعنوان" rows={2} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
        <Input label="نشان (Badge)" value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="متن دکمه" value={form.cta.label} onChange={(e) => setForm({ ...form, cta: { ...form.cta, label: e.target.value } })} />
          <Input label="لینک دکمه" dir="ltr" className="text-left" value={form.cta.href} onChange={(e) => setForm({ ...form, cta: { ...form.cta, href: e.target.value } })} />
        </div>
        <div>
          <p className="mb-2 text-[13px] font-medium text-slate-300">تصویر اسلاید</p>
          <FileDrop files={form.images} onChange={(images) => setForm({ ...form, images })} max={1} />
        </div>
      </div>
    </Modal>
  )
}

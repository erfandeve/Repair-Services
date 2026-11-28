import { useState } from 'react'
import { KeyRound, MapPin, Plus, Trash2, User } from 'lucide-react'
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { MapPicker } from '@/components/panel/MapPicker'
import { useAuth } from '@/store/authStore'
import { useAction } from '@/hooks/useApi'
import * as authService from '@/services/authService'
import { toast } from '@/store/toastStore'
import { PROVINCES } from '@/lib/constants'
import { toEnglishDigits } from '@/lib/utils'

export default function Profile() {
  const { user, refresh } = useAuth()
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone, email: user.email ?? '' })
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [addrOpen, setAddrOpen] = useState(false)
  const [deleteId, setDeleteId] = useState(null)

  const saveProfile = useAction(authService.updateProfile)
  const savePassword = useAction(authService.changePassword)
  const removeAddress = useAction(authService.deleteAddress)

  const submitProfile = async (e) => {
    e.preventDefault()
    try {
      await saveProfile.run(user.id, profile)
      await refresh()
      toast.success('پروفایل به‌روزرسانی شد.')
    } catch (err) {
      toast.error(err.errors ? Object.values(err.errors)[0][0] : err.message)
    }
  }

  const submitPassword = async (e) => {
    e.preventDefault()
    if (pw.next.length < 6) return toast.error('رمز جدید حداقل ۶ کاراکتر باشد.')
    if (pw.next !== pw.confirm) return toast.error('تکرار رمز مطابقت ندارد.')
    try {
      await savePassword.run(user.id, { current: pw.current, next: pw.next })
      setPw({ current: '', next: '', confirm: '' })
      toast.success('رمز عبور تغییر کرد.')
    } catch (err) {
      toast.error(err.errors ? Object.values(err.errors)[0][0] : err.message)
    }
  }

  return (
    <>
      <PanelHeader title="پروفایل من" description="اطلاعات حساب، رمز عبور و آدرس‌های ذخیره‌شده." />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* اطلاعات */}
        <Card>
          <CardHeader title="اطلاعات کاربری" icon={User} />
          <form onSubmit={submitProfile} className="space-y-4">
            <div className="flex items-center gap-4">
              <img
                src={user.avatar}
                alt=""
                className="size-16 rounded-2xl border border-ink-600"
              />
              <p className="text-[12px] leading-6 text-slate-500">
                آواتار به‌صورت خودکار از نام تو ساخته می‌شود.
              </p>
            </div>

            <Input
              label="نام و نام خانوادگی"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
            <Input
              label="شماره موبایل"
              dir="ltr"
              className="text-left"
              inputMode="numeric"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: toEnglishDigits(e.target.value) })}
            />
            <Input
              label="ایمیل"
              type="email"
              dir="ltr"
              className="text-left"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
            />

            <Button type="submit" loading={saveProfile.loading} className="w-full">
              ذخیره تغییرات
            </Button>
          </form>
        </Card>

        {/* رمز عبور */}
        <Card className="h-fit">
          <CardHeader title="تغییر رمز عبور" icon={KeyRound} />
          <form onSubmit={submitPassword} className="space-y-4">
            <Input
              label="رمز فعلی"
              type="password"
              dir="ltr"
              className="text-left"
              value={pw.current}
              onChange={(e) => setPw({ ...pw, current: e.target.value })}
            />
            <Input
              label="رمز جدید"
              type="password"
              dir="ltr"
              className="text-left"
              value={pw.next}
              onChange={(e) => setPw({ ...pw, next: e.target.value })}
            />
            <Input
              label="تکرار رمز جدید"
              type="password"
              dir="ltr"
              className="text-left"
              value={pw.confirm}
              onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
            />
            <Button
              type="submit"
              variant="secondary"
              loading={savePassword.loading}
              className="w-full"
            >
              تغییر رمز عبور
            </Button>
          </form>
        </Card>
      </div>

      {/* آدرس‌ها */}
      <Card className="mt-6">
        <CardHeader
          title="آدرس‌های من"
          subtitle="در ویزارد ثبت درخواست با یک کلیک قابل انتخاب‌اند."
          icon={MapPin}
          action={
            <Button size="sm" variant="secondary" onClick={() => setAddrOpen(true)}>
              <Plus className="size-4" />
              آدرس جدید
            </Button>
          }
        />

        {user.addresses?.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {user.addresses.map((a) => (
              <div
                key={a.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-ink-700 bg-ink-850/50 p-4"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-slate-100">{a.title}</p>
                  <p className="mt-1.5 text-[12px] leading-6 text-slate-400">
                    {a.province}، {a.city}
                    <br />
                    {a.line}
                  </p>
                  {a.postal_code && (
                    <p dir="ltr" className="mt-1.5 text-right font-mono text-[11px] text-slate-600">
                      {a.postal_code}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setDeleteId(a.id)}
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-600 transition hover:bg-rose-glow/10 hover:text-rose-glow"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-ink-600 py-8 text-center text-[12.5px] text-slate-500">
            هنوز آدرسی ذخیره نکرده‌ای.
          </p>
        )}
      </Card>

      <AddressModal
        open={addrOpen}
        onClose={() => setAddrOpen(false)}
        onDone={refresh}
        userId={user.id}
      />

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={async () => {
          await removeAddress.run(user.id, deleteId)
          await refresh()
          toast.info('آدرس حذف شد.')
        }}
        title="حذف آدرس"
        message="این آدرس از لیست تو حذف می‌شود. درخواست‌های ثبت‌شده تغییری نمی‌کنند."
        confirmLabel="حذف کن"
      />
    </>
  )
}

/* --------------------------------------------------- مودال افزودن آدرس ---- */

function AddressModal({ open, onClose, onDone, userId }) {
  const [form, setForm] = useState({
    title: 'خانه',
    country: 'ایران',
    province: PROVINCES.length === 1 ? PROVINCES[0].name : '',
    city: '',
    line: '',
    postal_code: '',
    lat: null,
    lng: null,
  })
  const { run, loading } = useAction(authService.addAddress)
  const cities = PROVINCES.find((p) => p.name === form.province)?.cities ?? []

  const submit = async () => {
    if (!form.province || !form.city) return toast.error('استان و شهر را انتخاب کن.')
    if (form.line.trim().length < 10) return toast.error('آدرس دقیق را کامل وارد کن.')
    try {
      await run(userId, form)
      await onDone()
      toast.success('آدرس اضافه شد.')
      onClose()
      setForm({ ...form, line: '', postal_code: '', lat: null, lng: null })
    } catch (err) {
      toast.error(err.message ?? 'افزودن آدرس ناموفق بود.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="افزودن آدرس"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            انصراف
          </Button>
          <Button onClick={submit} loading={loading}>
            ذخیره آدرس
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="عنوان آدرس"
          placeholder="خانه، دفتر کار، ویلا…"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="استان"
            required
            placeholder="انتخاب کنید"
            value={form.province}
            onChange={(e) => setForm({ ...form, province: e.target.value, city: '' })}
            options={PROVINCES.map((p) => ({ value: p.name, label: p.name }))}
          />
          <Select
            label="شهر"
            required
            placeholder={form.province ? 'انتخاب کنید' : 'اول استان'}
            disabled={!form.province}
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            options={cities.map((c) => ({ value: c, label: c }))}
          />
        </div>

        <Textarea
          label="آدرس دقیق"
          required
          rows={3}
          value={form.line}
          onChange={(e) => setForm({ ...form, line: e.target.value })}
        />

        <Input
          label="کد پستی (اختیاری)"
          dir="ltr"
          className="text-left"
          inputMode="numeric"
          maxLength={10}
          value={form.postal_code}
          onChange={(e) =>
            setForm({ ...form, postal_code: toEnglishDigits(e.target.value).replace(/\D/g, '') })
          }
        />

        <MapPicker
          value={{ lat: form.lat, lng: form.lng }}
          onChange={({ lat, lng }) => setForm({ ...form, lat, lng })}
          height={240}
        />
      </div>
    </Modal>
  )
}

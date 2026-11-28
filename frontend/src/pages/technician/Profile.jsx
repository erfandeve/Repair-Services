import { useState } from 'react'
import { Briefcase, KeyRound, MapPinned, User } from 'lucide-react'
import { Button, Card, CardHeader, Input, PageLoader, Textarea } from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { VerificationStatus } from '@/components/panel/StatusBadge'
import { FileDrop } from '@/components/panel/FileDrop'
import { useAuth } from '@/store/authStore'
import { useApi, useAction } from '@/hooks/useApi'
import * as catalog from '@/services/catalogService'
import * as technicianService from '@/services/technicianService'
import * as authService from '@/services/authService'
import { toast } from '@/store/toastStore'
import { cn, toEnglishDigits } from '@/lib/utils'
import { PROVINCES } from '@/lib/constants'

export default function TechnicianProfile() {
  const { user, refresh } = useAuth()
  const { data: profile, loading, refetch } = useApi(
    () => technicianService.getProfile(user.id),
    [user.id],
  )
  const { data: categories } = useApi(() => catalog.listCategories(), [])

  if (loading || !profile) return <PageLoader />

  return (
    <>
      <PanelHeader
        title="پروفایل متخصص"
        description="تخصص‌ها، مناطق تحت پوشش، سوابق و مدارک تو."
        badge={<VerificationStatus status={profile.verification_status} />}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <AccountForm user={user} refresh={refresh} />
        <PasswordForm userId={user.id} />
      </div>

      <ProfessionalForm
        profile={profile}
        categories={categories}
        userId={user.id}
        onDone={async () => {
          await refetch()
          await refresh()
        }}
      />
    </>
  )
}

/* ---------------------------------------------------------- اطلاعات حساب --- */

function AccountForm({ user, refresh }) {
  const [form, setForm] = useState({ name: user.name, phone: user.phone, email: user.email ?? '' })
  const { run, loading } = useAction(authService.updateProfile)

  const submit = async (e) => {
    e.preventDefault()
    try {
      await run(user.id, form)
      await refresh()
      toast.success('اطلاعات حساب به‌روزرسانی شد.')
    } catch (err) {
      toast.error(err.errors ? Object.values(err.errors)[0][0] : err.message)
    }
  }

  return (
    <Card>
      <CardHeader title="اطلاعات حساب" icon={User} />
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-4">
          <img src={user.avatar} alt="" className="size-16 rounded-2xl border border-ink-600" />
          <p className="text-[12px] leading-6 text-slate-500">آواتار از نام تو ساخته می‌شود.</p>
        </div>
        <Input label="نام و نام خانوادگی" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input
          label="شماره موبایل"
          dir="ltr"
          className="text-left"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: toEnglishDigits(e.target.value) })}
        />
        <Input
          label="ایمیل"
          type="email"
          dir="ltr"
          className="text-left"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <Button type="submit" loading={loading} className="w-full">
          ذخیره
        </Button>
      </form>
    </Card>
  )
}

function PasswordForm({ userId }) {
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const { run, loading } = useAction(authService.changePassword)

  const submit = async (e) => {
    e.preventDefault()
    if (pw.next.length < 6) return toast.error('رمز جدید حداقل ۶ کاراکتر باشد.')
    if (pw.next !== pw.confirm) return toast.error('تکرار رمز مطابقت ندارد.')
    try {
      await run(userId, { current: pw.current, next: pw.next })
      setPw({ current: '', next: '', confirm: '' })
      toast.success('رمز عبور تغییر کرد.')
    } catch (err) {
      toast.error(err.errors ? Object.values(err.errors)[0][0] : err.message)
    }
  }

  return (
    <Card className="h-fit">
      <CardHeader title="تغییر رمز عبور" icon={KeyRound} />
      <form onSubmit={submit} className="space-y-4">
        <Input label="رمز فعلی" type="password" dir="ltr" className="text-left" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
        <Input label="رمز جدید" type="password" dir="ltr" className="text-left" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
        <Input label="تکرار رمز جدید" type="password" dir="ltr" className="text-left" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
        <Button type="submit" variant="secondary" loading={loading} className="w-full">
          تغییر رمز
        </Button>
      </form>
    </Card>
  )
}

/* ------------------------------------------------------- اطلاعات تخصصی --- */

function ProfessionalForm({ profile, categories, userId, onDone }) {
  const [form, setForm] = useState({
    category_ids: profile.category_ids ?? [],
    experience_years: profile.experience_years ?? 0,
    bio: profile.bio ?? '',
    provinces: profile.provinces ?? [],
    cities: profile.cities ?? [],
    documents: profile.documents ?? [],
  })
  const { run, loading } = useAction(technicianService.updateProfile)

  const toggle = (key, value) =>
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((x) => x !== value) : [...f[key], value],
    }))

  const availableCities = PROVINCES.filter((p) => form.provinces.includes(p.name)).flatMap(
    (p) => p.cities,
  )

  const submit = async () => {
    if (!form.category_ids.length) return toast.error('حداقل یک تخصص انتخاب کن.')
    if (!form.cities.length) return toast.error('حداقل یک شهر تحت پوشش انتخاب کن.')
    try {
      await run(userId, {
        ...form,
        documents: form.documents.map((d) => ({ name: d.name, file: d.data ?? d.file })),
      })
      toast.success('اطلاعات تخصصی به‌روزرسانی شد.')
      onDone()
    } catch (err) {
      toast.error(err.message ?? 'خطا در ذخیره.')
    }
  }

  return (
    <Card className="mt-6">
      <CardHeader title="اطلاعات تخصصی" subtitle="تخصص‌ها، مناطق و مدارک" icon={Briefcase} />

      <div className="space-y-6">
        {/* تخصص‌ها */}
        <div>
          <p className="mb-2.5 text-[13px] font-medium text-slate-300">تخصص‌ها</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {categories?.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => toggle('category_ids', c.id)}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg border p-2.5 text-right transition',
                  form.category_ids.includes(c.id)
                    ? 'border-neon-500/50 bg-neon-500/8'
                    : 'border-ink-600 bg-ink-850/60 hover:border-ink-500',
                )}
              >
                <IconTile name={c.icon} color={c.color} size="sm" />
                <span
                  className={cn(
                    'text-[12px] font-semibold',
                    form.category_ids.includes(c.id) ? 'text-neon-400' : 'text-slate-400',
                  )}
                >
                  {c.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        <Input
          label="سابقه کار (سال)"
          type="number"
          min={0}
          value={form.experience_years}
          onChange={(e) => setForm({ ...form, experience_years: e.target.value })}
        />

        <Textarea
          label="معرفی و سوابق"
          rows={3}
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
        />

        {/* استان‌ها */}
        <div>
          <p className="mb-2.5 flex items-center gap-2 text-[13px] font-medium text-slate-300">
            <MapPinned className="size-4 text-neon-400" />
            استان‌های تحت پوشش
          </p>
          <div className="flex flex-wrap gap-2">
            {PROVINCES.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  toggle('provinces', p.name)
                  if (form.provinces.includes(p.name))
                    setForm((f) => ({ ...f, cities: f.cities.filter((c) => !p.cities.includes(c)) }))
                }}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition',
                  form.provinces.includes(p.name)
                    ? 'border-neon-500/50 bg-neon-500/10 text-neon-400'
                    : 'border-ink-600 text-slate-400 hover:border-ink-500',
                )}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        {availableCities.length > 0 && (
          <div>
            <p className="mb-2.5 text-[13px] font-medium text-slate-300">شهرهای تحت پوشش</p>
            <div className="flex flex-wrap gap-2">
              {availableCities.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => toggle('cities', city)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition',
                    form.cities.includes(city)
                      ? 'border-lime-glow/50 bg-lime-glow/10 text-lime-glow'
                      : 'border-ink-600 text-slate-400 hover:border-ink-500',
                  )}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* مدارک */}
        <div>
          <p className="mb-2.5 text-[13px] font-medium text-slate-300">مدارک فنی</p>
          <FileDrop
            files={form.documents.map((d) => ({ name: d.name, data: d.data ?? d.file }))}
            onChange={(documents) => setForm({ ...form, documents })}
            max={3}
          />
        </div>

        <Button onClick={submit} loading={loading} size="lg" className="w-full">
          ذخیره اطلاعات تخصصی
        </Button>
      </div>
    </Card>
  )
}

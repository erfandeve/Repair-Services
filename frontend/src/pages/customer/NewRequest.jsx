import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  FileText,
  MapPin,
  Wrench,
} from 'lucide-react'
import { Button, Card, Input, Select, Textarea } from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { FileDrop } from '@/components/panel/FileDrop'
import { MapPicker } from '@/components/panel/MapPicker'
import { useAuth } from '@/store/authStore'
import { useApi, useAction } from '@/hooks/useApi'
import * as catalog from '@/services/catalogService'
import * as requestService from '@/services/requestService'
import { toast } from '@/store/toastStore'
import { cn, toEnglishDigits } from '@/lib/utils'
import { COUNTRIES, PROVINCES } from '@/lib/constants'

const STEPS = [
  { id: 1, label: 'نوع خدمت', icon: Wrench },
  { id: 2, label: 'شرح مشکل', icon: FileText },
  { id: 3, label: 'تصاویر', icon: Camera },
  { id: 4, label: 'آدرس', icon: MapPin },
  { id: 5, label: 'تایید نهایی', icon: CheckCircle2 },
]

export default function NewRequest() {
  const [params] = useSearchParams()
  const [step, setStep] = useState(1)
  const navigate = useNavigate()
  const { user } = useAuth()

  const { data: categories } = useApi(() => catalog.listCategories(), [])
  const { run, loading } = useAction(requestService.createRequest)

  const [form, setForm] = useState({
    category_id: params.get('category') ? Number(params.get('category')) : null,
    service: '',
    title: '',
    description: '',
    images: [],
    address: {
      country: 'ایران',
      // تنها استان تحت پوشش از قبل انتخاب می‌شود
      province: PROVINCES.length === 1 ? PROVINCES[0].name : '',
      city: '',
      line: '',
      postal_code: '',
      lat: null,
      lng: null,
    },
  })

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const setAddress = (patch) => setForm((f) => ({ ...f, address: { ...f.address, ...patch } }))

  const category = categories?.find((c) => c.id === form.category_id)
  const cities = PROVINCES.find((p) => p.name === form.address.province)?.cities ?? []

  /** اعتبارسنجی هر مرحله پیش از اجازه‌ی رفتن به مرحله بعد */
  const validate = (s) => {
    if (s === 1) {
      if (!form.category_id) return 'یک گروه خدمت انتخاب کن.'
      if (!form.service) return 'خدمت موردنظرت را از لیست انتخاب کن.'
    }
    if (s === 2) {
      if (form.title.trim().length < 5) return 'عنوان مشکل حداقل ۵ کاراکتر باشد.'
      if (form.description.trim().length < 20) return 'شرح مشکل حداقل ۲۰ کاراکتر باشد.'
    }
    if (s === 4) {
      if (!form.address.province) return 'استان را انتخاب کن.'
      if (!form.address.city) return 'شهر را انتخاب کن.'
      if (form.address.line.trim().length < 10) return 'آدرس دقیق را کامل وارد کن.'
    }
    return null
  }

  const next = () => {
    const err = validate(step)
    if (err) return toast.error(err)
    setStep((s) => Math.min(5, s + 1))
  }

  const submit = async () => {
    try {
      const created = await run(user.id, {
        ...form,
        images: form.images.map((i) => i.data),
      })
      toast.success(
        'درخواست ثبت شد. به متخصصان هم‌تخصص و هم‌منطقه اعلان رفت.',
        'ثبت موفق',
      )
      navigate(`/panel/requests/${created.id}`, { replace: true })
    } catch (err) {
      toast.error(err.message ?? 'ثبت درخواست ناموفق بود.')
    }
  }

  return (
    <>
      <PanelHeader
        title="ثبت درخواست تعمیر"
        description="در چند قدم ساده، مشکلت را توضیح بده تا متخصص مناسب پیدا شود."
      />

      {/* نوار مراحل */}
      <div className="no-scrollbar mb-7 flex gap-2 overflow-x-auto pb-1">
        {STEPS.map((s) => {
          const done = step > s.id
          const active = step === s.id
          return (
            <button
              key={s.id}
              onClick={() => s.id < step && setStep(s.id)}
              disabled={s.id > step}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[12px] font-bold transition',
                active && 'border-neon-500/60 bg-neon-500/10 text-neon-400',
                done && 'border-lime-glow/40 bg-lime-glow/8 text-lime-glow',
                !active && !done && 'border-ink-700 text-slate-600',
              )}
            >
              {done ? <Check className="size-3.5" /> : <s.icon className="size-3.5" />}
              {s.label}
            </button>
          )
        })}
      </div>

      <Card className="p-6 sm:p-8">
        {/* ── ۱: نوع خدمت (گروه ← خدمت دقیق) ── */}
        {step === 1 && (
          <div>
            <h2 className="text-base font-bold text-slate-100">چه خدمتی لازم داری؟</h2>
            <p className="mt-1.5 text-[12.5px] text-slate-500">
              اول گروه را انتخاب کن، بعد خدمت دقیق را از فهرست انتخاب کن.
            </p>

            {/* گام ۱: گروه */}
            <p className="mt-6 mb-3 text-[12px] font-bold text-slate-400">۱) گروه خدمت</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories?.map((c) => (
                <button
                  key={c.id}
                  onClick={() => set({ category_id: c.id, service: '' })}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border p-3.5 text-right transition-all',
                    form.category_id === c.id
                      ? 'border-neon-500/60 bg-neon-500/8 shadow-[0_0_30px_-16px_rgba(34,225,255,1)]'
                      : 'border-ink-600 bg-ink-850/50 hover:border-ink-500',
                  )}
                >
                  <IconTile name={c.icon} color={c.color} size="sm" />
                  <span
                    className={cn(
                      'text-[13px] font-bold',
                      form.category_id === c.id ? 'text-neon-400' : 'text-slate-200',
                    )}
                  >
                    {c.name}
                  </span>
                </button>
              ))}
            </div>

            {/* گام ۲: خدمت دقیق درون گروه انتخاب‌شده */}
            {category && (
              <div className="mt-7 rounded-2xl border border-ink-700 bg-ink-850/40 p-5">
                <p className="mb-3 flex items-center gap-2 text-[12px] font-bold text-slate-300">
                  <IconTile name={category.icon} color={category.color} size="sm" />
                  ۲) خدمت موردنظر در «{category.name}»
                </p>
                <div className="flex flex-wrap gap-2">
                  {category.services?.map((svc) => (
                    <button
                      key={svc}
                      onClick={() => set({ service: svc, title: form.title || svc })}
                      className={cn(
                        'rounded-lg border px-3.5 py-2 text-[12.5px] font-semibold transition',
                        form.service === svc
                          ? 'border-neon-500/60 bg-neon-500/12 text-neon-400 shadow-[0_0_18px_-8px_rgba(34,225,255,1)]'
                          : 'border-ink-600 text-slate-400 hover:border-neon-500/40 hover:text-slate-200',
                      )}
                    >
                      {svc}
                    </button>
                  ))}
                </div>
                {form.service && (
                  <p className="mt-4 flex items-center gap-2 rounded-lg border border-lime-glow/25 bg-lime-glow/8 px-3 py-2 text-[12px] font-semibold text-lime-glow">
                    <Check className="size-3.5" />
                    انتخاب شد: {form.service}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── ۲: شرح مشکل ── */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-100">مشکل را توضیح بده</h2>
              <p className="mt-1.5 text-[12.5px] text-slate-500">
                هرچه دقیق‌تر بنویسی، برآورد قیمت متخصص دقیق‌تر می‌شود.
              </p>
            </div>

            <Input
              label="عنوان کوتاه مشکل"
              required
              placeholder="مثلاً: نشتی شدید لوله زیر سینک آشپزخانه"
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
            />

            <Textarea
              label="شرح کامل"
              required
              rows={7}
              placeholder="از کی شروع شده؟ چه علائمی دارد؟ قبلاً تعمیر شده؟ چه مدلی است؟"
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
              hint={`${form.description.length.toLocaleString('fa-IR')} کاراکتر — حداقل ۲۰`}
            />
          </div>
        )}

        {/* ── ۳: تصاویر ── */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-100">تصاویر محل یا مشکل</h2>
              <p className="mt-1.5 text-[12.5px] text-slate-500">
                یک عکس از محل مشکل اضافه کن — اختیاری است، ولی خیلی کمک می‌کند متخصص قیمت
                واقع‌بینانه بدهد.
              </p>
            </div>

            <FileDrop
              files={form.images}
              onChange={(images) => set({ images })}
              max={1}
            />
          </div>
        )}

        {/* ── ۴: آدرس ── */}
        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-100">آدرس محل کار</h2>
              <p className="mt-1.5 text-[12.5px] text-slate-500">
                فقط متخصص پذیرنده آدرس دقیق را می‌بیند.
              </p>
            </div>

            {/* آدرس‌های ذخیره‌شده */}
            {user.addresses?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {user.addresses.map((a) => (
                  <button
                    key={a.id}
                    onClick={() =>
                      setAddress({
                        province: a.province,
                        city: a.city,
                        line: a.line,
                        postal_code: a.postal_code ?? '',
                        lat: a.lat,
                        lng: a.lng,
                      })
                    }
                    className="rounded-lg border border-ink-600 px-3 py-2 text-[12px] text-slate-400 transition hover:border-neon-500/50 hover:text-neon-400"
                  >
                    <MapPin className="ml-1 inline size-3.5" />
                    {a.title}: {a.city}
                  </button>
                ))}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <Select
                label="کشور"
                required
                value={form.address.country}
                onChange={(e) => setAddress({ country: e.target.value })}
                options={COUNTRIES.map((c) => ({ value: c.name, label: c.name }))}
              />
              <Select
                label="استان"
                required
                placeholder="انتخاب کنید"
                value={form.address.province}
                onChange={(e) => setAddress({ province: e.target.value, city: '' })}
                options={PROVINCES.map((p) => ({ value: p.name, label: p.name }))}
              />
              <Select
                label="شهر"
                required
                placeholder={form.address.province ? 'انتخاب کنید' : 'اول استان'}
                disabled={!form.address.province}
                value={form.address.city}
                onChange={(e) => setAddress({ city: e.target.value })}
                options={cities.map((c) => ({ value: c, label: c }))}
              />
            </div>

            <Textarea
              label="آدرس دقیق"
              required
              rows={3}
              placeholder="خیابان، کوچه، پلاک، واحد…"
              value={form.address.line}
              onChange={(e) => setAddress({ line: e.target.value })}
            />

            <Input
              label="کد پستی (اختیاری)"
              inputMode="numeric"
              maxLength={10}
              dir="ltr"
              className="text-left"
              value={form.address.postal_code}
              onChange={(e) =>
                setAddress({ postal_code: toEnglishDigits(e.target.value).replace(/\D/g, '') })
              }
            />

            <div>
              <p className="mb-2.5 text-[13px] font-medium text-slate-300">
                موقعیت روی نقشه (اختیاری)
                <span className="mr-2 text-[11px] text-slate-500">
                  روی نقشه کلیک کن یا نشانگر را بکش
                </span>
              </p>
              <MapPicker
                value={{ lat: form.address.lat, lng: form.address.lng }}
                onChange={({ lat, lng }) => setAddress({ lat, lng })}
              />
            </div>
          </div>
        )}

        {/* ── ۶: تایید ── */}
        {step === 5 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-100">تایید نهایی</h2>
              <p className="mt-1.5 text-[12.5px] text-slate-500">
                اطلاعات را یک بار مرور کن. پس از ثبت، درخواست به متخصصان مرتبط اعلان می‌شود.
              </p>
            </div>

            <div className="space-y-3 rounded-xl border border-ink-700 bg-ink-850/50 p-5">
              {[
                { label: 'گروه خدمت', value: category?.name },
                { label: 'خدمت', value: form.service },
                { label: 'عنوان', value: form.title },
                {
                  label: 'آدرس',
                  value: `${form.address.province}، ${form.address.city} — ${form.address.line}`,
                },
                {
                  label: 'تصاویر',
                  value: form.images.length
                    ? `${form.images.length.toLocaleString('fa-IR')} تصویر`
                    : 'بدون تصویر',
                },
                {
                  label: 'موقعیت نقشه',
                  value: form.address.lat ? 'ثبت شد' : 'ثبت نشده',
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-start justify-between gap-4 border-b border-ink-800 pb-3 last:border-0 last:pb-0"
                >
                  <span className="shrink-0 text-[12px] text-slate-500">{row.label}</span>
                  <span className="text-left text-[12.5px] font-semibold leading-6 text-slate-200">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-ink-700 bg-ink-850/50 p-5">
              <p className="text-[12px] text-slate-500">شرح مشکل</p>
              <p className="mt-2 whitespace-pre-wrap text-[13px] leading-7 text-slate-300">
                {form.description}
              </p>
            </div>

            {form.images.length > 0 && (
              <div className="grid grid-cols-4 gap-2.5">
                {form.images.map((img, i) => (
                  <img
                    key={i}
                    src={img.data}
                    alt=""
                    className="aspect-square rounded-xl border border-ink-600 object-cover"
                  />
                ))}
              </div>
            )}

            <div className="rounded-xl border border-lime-glow/25 bg-lime-glow/[.06] p-4">
              <p className="text-[12.5px] leading-7 text-slate-300">
                <span className="font-bold text-lime-glow">ثبت درخواست رایگان است.</span> تا وقتی
                متخصصی درخواست را نپذیرفته و مبلغ نهایی را اعلام نکرده، هیچ پرداختی انجام نمی‌دهی.
              </p>
            </div>
          </div>
        )}

        {/* ناوبری مراحل */}
        <div className="mt-8 flex items-center justify-between gap-3 border-t border-ink-700 pt-6">
          <Button
            variant="ghost"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
          >
            <ArrowRight className="size-4" />
            مرحله قبل
          </Button>

          {step < 5 ? (
            <Button onClick={next}>
              مرحله بعد
              <ArrowLeft className="size-4" />
            </Button>
          ) : (
            <Button onClick={submit} loading={loading} size="lg">
              <CheckCircle2 className="size-4.5" />
              ثبت نهایی درخواست
            </Button>
          )}
        </div>
      </Card>
    </>
  )
}

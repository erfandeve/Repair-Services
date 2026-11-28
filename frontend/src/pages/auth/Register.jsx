import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, CheckCircle2, CreditCard, HardHat, KeyRound, Mail, Phone, User, UserRound } from 'lucide-react'
import { Button, Card, Input, Select, Textarea } from '@/components/ui'
import { IconTile } from '@/components/ui/Icon'
import { FileDrop } from '@/components/panel/FileDrop'
import { useAuth, homeForRole } from '@/store/authStore'
import { useApi, useAction } from '@/hooks/useApi'
import * as catalog from '@/services/catalogService'
import * as authService from '@/services/authService'
import { toast } from '@/store/toastStore'
import { cn, isValidIranMobile, isValidNationalCode, toEnglishDigits } from '@/lib/utils'
import { PROVINCES, ROLES, TECHNICIAN_DOCS } from '@/lib/constants'

const base = {
  name: z.string().min(3, 'نام و نام خانوادگی را کامل وارد کنید.'),
  phone: z.string().refine(isValidIranMobile, 'شماره موبایل معتبر نیست (مثال: 09123456789).'),
  email: z.string().email('ایمیل معتبر نیست.').optional().or(z.literal('')),
  password: z.string().min(6, 'رمز عبور حداقل ۶ کاراکتر باشد.'),
}

const customerSchema = z.object(base)

const technicianSchema = z.object({
  ...base,
  national_code: z.string().refine(isValidNationalCode, 'کد ملی معتبر نیست (۱۰ رقم).'),
  experience_years: z.coerce.number().min(0, 'عدد معتبر وارد کنید.').max(60, 'عدد غیرمنطقی است.'),
  bio: z.string().min(20, 'توضیح سابقه کاری حداقل ۲۰ کاراکتر باشد.'),
})

export default function Register() {
  const [params] = useSearchParams()
  const [role, setRole] = useState(
    params.get('role') === ROLES.TECHNICIAN ? ROLES.TECHNICIAN : ROLES.CUSTOMER,
  )
  const [categoryIds, setCategoryIds] = useState([])
  const [provinces, setProvinces] = useState([])
  const [cities, setCities] = useState([])
  // هر مدرک جداگانه: { national_card: [file], birth_certificate: [file], … }
  const [docs, setDocs] = useState({})
  // تایید شماره: تا کد درست وارد نشود، ثبت‌نام ممکن نیست
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [cooldown, setCooldown] = useState(0)

  const navigate = useNavigate()
  const registerUser = useAuth((s) => s.register)
  const { data: categories } = useApi(() => catalog.listCategories(), [])
  const { run, loading } = useAction(registerUser)
  const sendCode = useAction(authService.requestOtp)

  const isTech = role === ROLES.TECHNICIAN

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isTech ? technicianSchema : customerSchema),
    // با تغییر نقش، اسکیمای اعتبارسنجی هم عوض می‌شود
    context: role,
  })

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const availableCities = PROVINCES.filter((p) => provinces.includes(p.name)).flatMap((p) => p.cities)

  const requestCode = async () => {
    const phone = toEnglishDigits(getValues('phone') || '').replace(/\D/g, '')
    if (!/^09\d{9}$/.test(phone)) {
      toast.error('ابتدا شماره موبایل معتبر وارد کن.')
      return
    }
    try {
      await sendCode.run(phone)
      setOtpSent(true)
      setCooldown(60)
      toast.success('کد تایید پیامک شد.')
    } catch (err) {
      toast.error(err.message ?? 'ارسال کد ناموفق بود.')
    }
  }

  const onSubmit = async (values) => {
    if (!otpCode.trim()) {
      toast.error('کد تاییدی که پیامک شد را وارد کن.')
      return
    }

    if (isTech) {
      if (!categoryIds.length) return toast.error('حداقل یک تخصص انتخاب کنید.')
      if (!provinces.length) return toast.error('حداقل یک استان تحت پوشش انتخاب کنید.')
      if (!cities.length) return toast.error('حداقل یک شهر تحت پوشش انتخاب کنید.')
    }

    try {
      const user = await run({
        ...values,
        code: toEnglishDigits(otpCode).replace(/\D/g, ''),
        role,
        category_ids: categoryIds,
        provinces,
        cities,
        documents: TECHNICIAN_DOCS.flatMap(({ key, label }) =>
          docs[key]?.[0] ? [{ type: key, name: label, file: docs[key][0].data }] : [],
        ),
      })

      if (isTech) {
        toast.info(
          'ثبت‌نام انجام شد. حساب شما پس از تایید مدارک توسط مدیر فعال می‌شود.',
          'در انتظار تایید',
        )
      } else {
        toast.success(`${user.name} عزیز، خوش آمدی.`, 'ثبت‌نام موفق')
      }
      navigate(homeForRole(user.role), { replace: true })
    } catch (err) {
      toast.error(err.errors ? Object.values(err.errors)[0][0] : (err.message ?? 'ثبت‌نام ناموفق بود.'))
    }
  }

  const toggle = (list, setList, value) =>
    setList(list.includes(value) ? list.filter((x) => x !== value) : [...list, value])

  return (
    /* فرم متخصص چند برابر فرم مشتری فیلد دارد، پس پهن‌تر می‌شود تا
       به‌جای یک نوار باریکِ بی‌پایان، دوستونه و جمع‌وجور دیده شود */
    <div className={cn('mx-auto w-full', isTech ? 'max-w-3xl' : 'max-w-md')}>
      <h1 className="text-2xl font-black text-slate-50">ساخت حساب کاربری</h1>
      <p className="mt-2.5 text-[13.5px] text-slate-400">
        حساب داری؟{' '}
        <Link to="/login" className="font-bold text-neon-400 hover:underline">
          وارد شو
        </Link>
      </p>

      {/* انتخاب نوع حساب */}
      <div className="mt-7 grid grid-cols-2 gap-3">
        {[
          { key: ROLES.CUSTOMER, label: 'مشتری هستم', desc: 'می‌خواهم تعمیرکار بگیرم', Icon: UserRound },
          { key: ROLES.TECHNICIAN, label: 'متخصص هستم', desc: 'می‌خواهم کار قبول کنم', Icon: HardHat },
        ].map(({ key, label, desc, Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setRole(key)}
            className={cn(
              'rounded-xl border p-4 text-right transition-all',
              role === key
                ? 'border-neon-500/60 bg-neon-500/8 shadow-[0_0_28px_-12px_rgba(34,225,255,.9)]'
                : 'border-ink-600 bg-ink-850/50 hover:border-ink-500',
            )}
          >
            <Icon className={cn('size-5', role === key ? 'text-neon-400' : 'text-slate-500')} />
            <p
              className={cn(
                'mt-2.5 text-[13px] font-bold',
                role === key ? 'text-neon-400' : 'text-slate-300',
              )}
            >
              {label}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">{desc}</p>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <Input
          label="نام و نام خانوادگی"
          required
          icon={User}
          placeholder="مثلاً سارا محمدی"
          error={errors.name?.message}
          {...register('name')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="شماره موبایل"
            required
            icon={Phone}
            inputMode="numeric"
            dir="ltr"
            className="text-left"
            placeholder="09123456789"
            error={errors.phone?.message}
            {...register('phone')}
          />
          {/* تایید شماره با کد پیامکی — پیش از ثبت‌نام اجباری است */}
          <div className="rounded-xl border border-ink-700 bg-ink-850/50 p-4">
            <div className="flex flex-wrap items-end gap-3">
              <Input
                label="کد تایید پیامک‌شده"
                required
                inputMode="numeric"
                dir="ltr"
                className="text-left tracking-[.4em]"
                placeholder="— — — — —"
                wrapperClassName="flex-1 min-w-[10rem]"
                value={otpCode}
                onChange={(e) => setOtpCode(toEnglishDigits(e.target.value).replace(/\D/g, '').slice(0, 5))}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={requestCode}
                loading={sendCode.loading}
                disabled={cooldown > 0}
              >
                {cooldown > 0 ? `ارسال مجدد (${cooldown.toLocaleString('fa-IR')})` : otpSent ? 'ارسال مجدد' : 'ارسال کد'}
              </Button>
            </div>
            <p className="mt-2.5 text-[11.5px] leading-6 text-slate-500">
              {otpSent
                ? 'کد پنج‌رقمی به شماره‌ی بالا پیامک شد. اعتبار آن ۲ دقیقه است.'
                : 'برای تایید شماره، روی «ارسال کد» بزن.'}
            </p>
          </div>

          <Input
            label="ایمیل (اختیاری)"
            type="email"
            icon={Mail}
            dir="ltr"
            className="text-left"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
        </div>

        <Input
          label="رمز عبور"
          required
          type="password"
          icon={KeyRound}
          dir="ltr"
          className="text-left"
          placeholder="حداقل ۶ کاراکتر"
          error={errors.password?.message}
          {...register('password')}
        />

        {/* ───────── فیلدهای اختصاصی متخصص ───────── */}
        {isTech && (
          <div className="space-y-5 rounded-xl border border-amber-glow/25 bg-amber-glow/[.04] p-5">
            <div className="flex items-center gap-2">
              <HardHat className="size-4 text-amber-glow" />
              <p className="text-[13px] font-bold text-amber-glow">اطلاعات تخصصی</p>
            </div>

            {/* تخصص‌ها */}
            <div>
              <p className="mb-2.5 text-[13px] font-medium text-slate-300">
                تخصص‌ها <span className="text-rose-glow">*</span>
                <span className="mr-2 text-[11px] text-slate-500">(می‌توانی چند مورد انتخاب کنی)</span>
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {categories?.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggle(categoryIds, setCategoryIds, c.id)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg border p-2.5 text-right transition',
                      categoryIds.includes(c.id)
                        ? 'border-neon-500/50 bg-neon-500/8'
                        : 'border-ink-600 bg-ink-850/60 hover:border-ink-500',
                    )}
                  >
                    <IconTile name={c.icon} color={c.color} size="sm" />
                    <span
                      className={cn(
                        'text-[12px] font-semibold',
                        categoryIds.includes(c.id) ? 'text-neon-400' : 'text-slate-400',
                      )}
                    >
                      {c.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="کد ملی"
                required
                icon={CreditCard}
                dir="ltr"
                className="text-left"
                inputMode="numeric"
                maxLength={10}
                placeholder="۱۰ رقم"
                error={errors.national_code?.message}
                {...register('national_code')}
              />

              <Input
                label="سابقه کار (سال)"
                required
                type="number"
                min={0}
                placeholder="مثلاً ۸"
                error={errors.experience_years?.message}
                {...register('experience_years')}
              />
            </div>

            <Textarea
              label="معرفی و سوابق"
              required
              rows={3}
              placeholder="مثلاً: ۱۰ سال سابقه لوله‌کشی ساختمان، عضو اتحادیه تاسیسات…"
              error={errors.bio?.message}
              {...register('bio')}
            />

            {/* مناطق تحت پوشش */}
            <div>
              <p className="mb-2.5 text-[13px] font-medium text-slate-300">
                استان‌های تحت پوشش <span className="text-rose-glow">*</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {PROVINCES.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => {
                      toggle(provinces, setProvinces, p.name)
                      // با حذف استان، شهرهای آن هم حذف می‌شوند
                      if (provinces.includes(p.name))
                        setCities((c) => c.filter((x) => !p.cities.includes(x)))
                    }}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition',
                      provinces.includes(p.name)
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
                <p className="mb-2.5 text-[13px] font-medium text-slate-300">
                  شهرهای تحت پوشش <span className="text-rose-glow">*</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {availableCities.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => toggle(cities, setCities, city)}
                      className={cn(
                        'rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition',
                        cities.includes(city)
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

            {/* مدارک — هر کدام جداگانه، چون ادمین باید بداند کدام کدام است */}
            <div>
              <p className="mb-1 text-[13px] font-medium text-slate-300">
                مدارک هویتی <span className="text-rose-glow">*</span>
              </p>
              <p className="mb-4 text-[11.5px] leading-6 text-slate-500">
                هر پنج مورد لازم است. تصویر باید خوانا باشد و تمام مدرک در کادر دیده شود.
              </p>

              <div className="grid gap-5 sm:grid-cols-2">
                {TECHNICIAN_DOCS.map(({ key, label, hint }, i) => (
                  // مدرک پنجم تنها می‌ماند، پس تمام عرض را می‌گیرد تا ردیف آخر لنگ نزند
                  <div
                    key={key}
                    className={cn(i === TECHNICIAN_DOCS.length - 1 && 'sm:col-span-2')}
                  >
                    <p className="mb-1.5 flex items-center gap-2 text-[12.5px] font-semibold text-slate-300">
                      {label}
                      {docs[key]?.length ? (
                        <CheckCircle2 className="size-4 text-lime-glow" />
                      ) : (
                        <span className="text-rose-glow">*</span>
                      )}
                    </p>
                    <p className="mb-2 text-[11px] leading-5 text-slate-500">{hint}</p>
                    <FileDrop
                      files={docs[key] ?? []}
                      onChange={(files) => setDocs((d) => ({ ...d, [key]: files }))}
                      max={1}
                    />
                  </div>
                ))}
              </div>

              <p className="mt-4 text-[11px] leading-6 text-slate-500">
                حساب شما پس از بررسی مدارک توسط مدیر فعال می‌شود. مدارک فقط برای احراز هویت
                استفاده می‌شوند و در دسترس عموم قرار نمی‌گیرند.
              </p>
            </div>
          </div>
        )}

        <Button type="submit" size="lg" loading={loading} className="w-full">
          {isTech ? 'ثبت‌نام و ارسال مدارک' : 'ساخت حساب'}
          <ArrowLeft className="size-4" />
        </Button>
      </form>
    </div>
  )
}

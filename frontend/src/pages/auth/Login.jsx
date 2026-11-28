import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, KeyRound, Lock, MessageSquareCode, Phone, ShieldQuestion, User } from 'lucide-react'
import { Badge, Button, Input } from '@/components/ui'
import { useAuth, homeForRole } from '@/store/authStore'
import { useAction } from '@/hooks/useApi'
import * as authService from '@/services/authService'
import { toast } from '@/store/toastStore'
import { cn, isValidIranMobile, maskPhone } from '@/lib/utils'

const passwordSchema = z.object({
  identifier: z.string().min(4, 'شماره موبایل یا ایمیل را وارد کنید.'),
  password: z.string().min(4, 'رمز عبور حداقل ۴ کاراکتر است.'),
})

const otpPhoneSchema = z.object({
  phone: z.string().refine(isValidIranMobile, 'شماره موبایل معتبر نیست.'),
})

export default function Login() {
  const [mode, setMode] = useState('password') // password | otp
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  const from = location.state?.from

  const go = (user) => {
    toast.success(`${user.name} عزیز، خوش آمدی.`, 'ورود موفق')
    navigate(from && from !== '/login' ? from : homeForRole(user.role), { replace: true })
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <h1 className="text-2xl font-black text-slate-50">ورود به حساب</h1>
      <p className="mt-2.5 text-[13.5px] leading-7 text-slate-400">
        هنوز حساب نداری؟{' '}
        <Link to="/register" className="font-bold text-neon-400 hover:underline">
          ثبت‌نام کن
        </Link>
      </p>

      {/* سوییچ حالت ورود */}
      <div className="mt-7 grid grid-cols-2 gap-1 rounded-xl border border-ink-700 bg-ink-850/60 p-1">
        {[
          { key: 'password', label: 'رمز عبور', Icon: Lock },
          { key: 'otp', label: 'کد پیامکی', Icon: MessageSquareCode },
        ].map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            className={cn(
              'flex items-center justify-center gap-2 rounded-lg py-2.5 text-[13px] font-semibold transition',
              mode === key
                ? 'bg-gradient-to-l from-electric-500/20 to-neon-500/20 text-neon-400 shadow-[inset_0_0_0_1px_rgba(34,225,255,.25)]'
                : 'text-slate-400 hover:text-slate-200',
            )}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {mode === 'password' ? <PasswordForm onDone={go} login={login} /> : <OtpForm onDone={go} />}
      </div>

      {/* حساب‌های نمایشی فاز mock */}
      <DemoAccounts />

      <p className="mt-6 text-center text-[12px] text-slate-500">
        مدیر سیستم هستی؟{' '}
        <Link to="/admin/login" className="font-semibold text-slate-400 hover:text-neon-400">
          ورود به پنل مدیریت
        </Link>
      </p>
    </div>
  )
}

/* ------------------------------------------------------ ورود با رمز عبور -- */

function PasswordForm({ onDone, login }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(passwordSchema) })
  const { run, loading } = useAction(login)

  const onSubmit = async (values) => {
    try {
      const user = await run({ ...values, role: 'user' })
      onDone(user)
    } catch (err) {
      toast.error(err.message ?? 'ورود ناموفق بود.')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input
        label="شماره موبایل یا ایمیل"
        icon={User}
        placeholder="09123456789"
        dir="ltr"
        className="text-left"
        error={errors.identifier?.message}
        {...register('identifier')}
      />
      <Input
        label="رمز عبور"
        type="password"
        icon={KeyRound}
        placeholder="••••••"
        dir="ltr"
        className="text-left"
        error={errors.password?.message}
        {...register('password')}
      />

      <div className="flex justify-end">
        <Link
          to="/forgot-password"
          className="flex items-center gap-1 text-[12px] text-slate-500 transition hover:text-neon-400"
        >
          <ShieldQuestion className="size-3.5" />
          رمزت را فراموش کردی؟
        </Link>
      </div>

      <Button type="submit" size="lg" loading={loading} className="w-full">
        ورود به حساب
        <ArrowLeft className="size-4" />
      </Button>
    </form>
  )
}

/* -------------------------------------------------------- ورود با OTP ----- */

function OtpForm({ onDone }) {
  const [step, setStep] = useState('phone') // phone | code
  const [phone, setPhone] = useState('')
  const [devCode, setDevCode] = useState(null)
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [isNew, setIsNew] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const verifyOtp = useAuth((s) => s.verifyOtp)

  const phoneForm = useForm({ resolver: zodResolver(otpPhoneSchema) })
  const sendAction = useAction(authService.requestOtp)
  const verifyAction = useAction(verifyOtp)

  // شمارنده‌ی معکوس ارسال مجدد
  useEffect(() => {
    if (seconds <= 0) return
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [seconds])

  const sendCode = async (value) => {
    try {
      const res = await sendAction.run(value)
      setPhone(value)
      setDevCode(res.dev_code)
      setIsNew(res.is_new_user)
      setStep('code')
      setSeconds(res.expires_in ?? 120)
      toast.info(`کد تایید به ${maskPhone(value)} ارسال شد.`, 'کد ارسال شد')
    } catch (err) {
      toast.error(err.message ?? 'ارسال کد ناموفق بود.')
    }
  }

  const verify = async (e) => {
    e.preventDefault()
    try {
      const user = await verifyAction.run({ phone, code, name })
      onDone(user)
    } catch (err) {
      toast.error(err.message ?? 'کد نامعتبر است.')
    }
  }

  if (step === 'phone') {
    return (
      <form
        onSubmit={phoneForm.handleSubmit((v) => sendCode(v.phone))}
        className="space-y-4"
      >
        <Input
          label="شماره موبایل"
          icon={Phone}
          placeholder="09123456789"
          inputMode="numeric"
          dir="ltr"
          className="text-left"
          error={phoneForm.formState.errors.phone?.message}
          hint="کد تایید پنج‌رقمی برایت پیامک می‌شود."
          {...phoneForm.register('phone')}
        />
        <Button type="submit" size="lg" loading={sendAction.loading} className="w-full">
          ارسال کد تایید
        </Button>
      </form>
    )
  }

  return (
    <form onSubmit={verify} className="space-y-4">
      <div className="rounded-xl border border-ink-700 bg-ink-850/60 p-4 text-center">
        <p className="text-[12.5px] text-slate-400">
          کد تایید به شماره{' '}
          <span dir="ltr" className="font-bold text-slate-200">
            {maskPhone(phone)}
          </span>{' '}
          ارسال شد.
        </p>
        <button
          type="button"
          onClick={() => setStep('phone')}
          className="mt-1.5 text-[11px] text-neon-400 hover:underline"
        >
          تغییر شماره
        </button>
      </div>

      {/* در فاز mock پیامک واقعی نداریم، پس کد نمایش داده می‌شود */}
      {devCode && (
        <Badge tone="amber" className="w-full justify-center py-2">
          کد نمایشی (فاز فرانت‌اند): {devCode}
        </Badge>
      )}

      <Input
        label="کد تایید"
        placeholder="_ _ _ _ _"
        inputMode="numeric"
        maxLength={5}
        dir="ltr"
        className="text-center text-lg font-black tracking-[.5em]"
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />

      {isNew && (
        <Input
          label="نام و نام خانوادگی"
          placeholder="چون کاربر جدیدی، نامت را وارد کن"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )}

      <Button
        type="submit"
        size="lg"
        loading={verifyAction.loading}
        disabled={code.length < 5}
        className="w-full"
      >
        تایید و ورود
      </Button>

      <div className="text-center">
        {seconds > 0 ? (
          <p className="text-[12px] text-slate-500">
            ارسال مجدد کد تا {seconds.toLocaleString('fa-IR')} ثانیه دیگر
          </p>
        ) : (
          <button
            type="button"
            onClick={() => sendCode(phone)}
            className="text-[12px] font-semibold text-neon-400 hover:underline"
          >
            ارسال مجدد کد
          </button>
        )}
      </div>
    </form>
  )
}

/* ----------------------------------------------- حساب‌های نمایشی (mock) --- */

function DemoAccounts() {
  const accounts = [
    { role: 'مشتری', phone: '09121112233', pass: '123456' },
    { role: 'متخصص', phone: '09124445566', pass: '123456' },
    { role: 'ادمین', phone: '09120000000', pass: '123456', note: 'از مسیر /admin/login' },
  ]
  return (
    <div className="mt-8 rounded-xl border border-dashed border-ink-600 bg-ink-850/40 p-4">
      <p className="mb-3 text-[11px] font-bold text-slate-400">
        حساب‌های نمایشی (فاز فرانت‌اند — رمز همه: ۱۲۳۴۵۶)
      </p>
      <div className="space-y-1.5">
        {accounts.map((a) => (
          <div key={a.role} className="flex items-center justify-between text-[11.5px]">
            <span className="text-slate-500">
              {a.role}
              {a.note && <span className="mr-1 text-slate-600">({a.note})</span>}
            </span>
            <span dir="ltr" className="font-mono text-slate-300">
              {a.phone}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

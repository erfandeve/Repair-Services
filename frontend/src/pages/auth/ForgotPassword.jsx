import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, KeyRound, ShieldQuestion, User } from 'lucide-react'
import { Badge, Button, Input } from '@/components/ui'
import { useAction } from '@/hooks/useApi'
import * as authService from '@/services/authService'
import { toast } from '@/store/toastStore'
import { maskPhone } from '@/lib/utils'

export default function ForgotPassword() {
  const [step, setStep] = useState('identify') // identify | reset
  const [identifier, setIdentifier] = useState('')
  const [phone, setPhone] = useState('')
  const [devCode, setDevCode] = useState(null)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')

  const navigate = useNavigate()
  const sendAction = useAction(authService.forgotPassword)
  const resetAction = useAction(authService.resetPassword)

  const requestCode = async (e) => {
    e.preventDefault()
    try {
      const res = await sendAction.run(identifier)
      setPhone(res.phone)
      setDevCode(res.dev_code)
      setStep('reset')
      toast.info(`کد بازیابی به ${maskPhone(res.phone)} ارسال شد.`)
    } catch (err) {
      toast.error(err.message ?? 'کاربری با این مشخصات یافت نشد.')
    }
  }

  const submitReset = async (e) => {
    e.preventDefault()
    if (password.length < 6) return toast.error('رمز عبور حداقل ۶ کاراکتر باشد.')
    if (password !== confirm) return toast.error('تکرار رمز عبور مطابقت ندارد.')

    try {
      await resetAction.run({ identifier, code, password })
      toast.success('رمز عبور تغییر کرد. حالا وارد شو.')
      navigate('/login', { replace: true })
    } catch (err) {
      toast.error(err.message ?? 'بازیابی ناموفق بود.')
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <span className="grid size-12 place-items-center rounded-xl border border-neon-500/25 bg-neon-500/8 text-neon-400">
        <ShieldQuestion className="size-5.5" />
      </span>

      <h1 className="mt-6 text-2xl font-black text-slate-50">بازیابی رمز عبور</h1>
      <p className="mt-2.5 text-[13.5px] leading-7 text-slate-400">
        {step === 'identify'
          ? 'شماره موبایل یا ایمیل حسابت را وارد کن تا کد بازیابی برایت ارسال شود.'
          : 'کد بازیابی و رمز عبور جدید را وارد کن.'}
      </p>

      {step === 'identify' ? (
        <form onSubmit={requestCode} className="mt-7 space-y-4">
          <Input
            label="شماره موبایل یا ایمیل"
            icon={User}
            dir="ltr"
            className="text-left"
            placeholder="09123456789"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
          <Button type="submit" size="lg" loading={sendAction.loading} className="w-full">
            ارسال کد بازیابی
          </Button>
        </form>
      ) : (
        <form onSubmit={submitReset} className="mt-7 space-y-4">
          {devCode && (
            <Badge tone="amber" className="w-full justify-center py-2">
              کد نمایشی (فاز فرانت‌اند): {devCode}
            </Badge>
          )}

          <Input
            label="کد بازیابی"
            inputMode="numeric"
            maxLength={5}
            dir="ltr"
            className="text-center text-lg font-black tracking-[.5em]"
            placeholder="_ _ _ _ _"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          <Input
            label="رمز عبور جدید"
            type="password"
            icon={KeyRound}
            dir="ltr"
            className="text-left"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Input
            label="تکرار رمز عبور جدید"
            type="password"
            icon={KeyRound}
            dir="ltr"
            className="text-left"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />

          <Button type="submit" size="lg" loading={resetAction.loading} className="w-full">
            تغییر رمز عبور
          </Button>
        </form>
      )}

      <Link
        to="/login"
        className="mt-6 flex items-center justify-center gap-1.5 text-[12.5px] text-slate-500 transition hover:text-neon-400"
      >
        <ArrowRight className="size-3.5" />
        بازگشت به صفحه ورود
      </Link>
    </div>
  )
}

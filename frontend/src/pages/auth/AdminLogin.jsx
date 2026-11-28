import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { KeyRound, Lock, LogOut, ShieldAlert, User } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import { useAuth } from '@/store/authStore'
import { useAction } from '@/hooks/useApi'
import { toast } from '@/store/toastStore'
import { ROLES, ROLE_LABELS } from '@/lib/constants'

const schema = z.object({
  identifier: z.string().min(4, 'شناسه مدیر را وارد کنید.'),
  password: z.string().min(4, 'رمز عبور را وارد کنید.'),
})

/**
 * ورود ادمین از مسیر مجزا و بدون لینک عمومی ثبت‌نام.
 * سرویس login با role='admin' فراخوانی می‌شود و در صورت عدم تطابق نقش، ۴۰۳ می‌دهد.
 * این مسیر همیشه در دسترس است؛ اگر کاربر از قبل ادمین باشد به داشبورد می‌رود.
 */
export default function AdminLogin() {
  const navigate = useNavigate()
  const { user, login, logout } = useAuth()
  const { run, loading } = useAction(login)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) })

  // اگر همین حالا ادمین لاگین است، مستقیم به داشبورد
  if (user?.role === ROLES.ADMIN) return <Navigate to="/admin" replace />

  const onSubmit = async (values) => {
    try {
      const u = await run({ ...values, role: ROLES.ADMIN })
      toast.success(`${u.name} خوش آمدید.`, 'ورود به پنل مدیریت')
      navigate('/admin', { replace: true })
    } catch (err) {
      toast.error(err.message ?? 'ورود ناموفق بود.')
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="panel relative overflow-hidden p-8">
          {/* نوار خطر بالای کارت */}
          <div className="hazard-stripes absolute inset-x-0 top-0 h-1" />

          <span className="grid size-14 place-items-center rounded-2xl border border-amber-glow/30 bg-amber-glow/8 text-amber-glow shadow-[0_0_30px_-10px_rgba(245,165,36,.9)]">
            <ShieldAlert className="size-6" />
          </span>

          <h1 className="mt-6 text-xl font-black text-slate-50">ورود مدیر سیستم</h1>
          <p className="mt-2 text-[13px] leading-7 text-slate-400">
            این مسیر فقط برای مدیران پلتفرم است. تلاش‌های ناموفق ثبت و بررسی می‌شود.
          </p>

          {/* اگر با حساب دیگری لاگین است، امکان خروج و تعویض حساب */}
          {user && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-ink-600 bg-ink-850/60 p-3.5">
              <p className="text-[12px] leading-6 text-slate-400">
                هم‌اکنون با حساب{' '}
                <span className="font-bold text-slate-200">
                  {user.name} ({ROLE_LABELS[user.role]})
                </span>{' '}
                وارد شده‌اید.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  await logout()
                  toast.info('خارج شدی. حالا با حساب مدیر وارد شو.')
                }}
              >
                <LogOut className="size-3.5" />
                خروج
              </Button>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4">
            <Input
              label="شناسه مدیر"
              icon={User}
              dir="ltr"
              className="text-left"
              placeholder="admin@tasisatpro.ir"
              error={errors.identifier?.message}
              {...register('identifier')}
            />
            <Input
              label="رمز عبور"
              type="password"
              icon={KeyRound}
              dir="ltr"
              className="text-left"
              placeholder="••••••"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" variant="amber" size="lg" loading={loading} className="w-full">
              <Lock className="size-4" />
              ورود امن
            </Button>
          </form>

          <div className="mt-6 rounded-xl border border-dashed border-ink-600 bg-ink-850/40 p-3.5 text-center">
            <p className="text-[11px] text-slate-500">
              حساب نمایشی مدیر:{' '}
              <span dir="ltr" className="font-mono text-slate-300">
                09120000000
              </span>{' '}
              / رمز: ۱۲۳۴۵۶
            </p>
          </div>
        </div>

        <Link
          to="/"
          className="mt-5 block text-center text-[12px] text-slate-500 transition hover:text-neon-400"
        >
          بازگشت به سایت
        </Link>
      </div>
    </div>
  )
}

import { Clock, FileCheck2, LogOut, ShieldCheck, XCircle } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card } from '@/components/ui'
import { useAuth } from '@/store/authStore'
import { toast } from '@/store/toastStore'

/**
 * صفحه‌ی حساب متخصص در انتظار (یا ردشده‌ی) تایید مدارک.
 * تا تایید ادمین، متخصص به بقیه‌ی پنل دسترسی ندارد (در guards کنترل می‌شود).
 */
export default function TechnicianPending() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const status = user.technician?.verification_status

  const rejected = status === 'rejected'

  // تایید ادمین به‌صورت زنده می‌رسد ⇒ بدون رفرش مستقیم به پنل
  useEffect(() => {
    if (status !== 'approved') return
    toast.success('حساب شما تایید شد! حالا می‌توانید کار بپذیرید.', 'تبریک 🎉')
    navigate('/tech', { replace: true })
  }, [status, navigate])

  const doLogout = async () => {
    await logout()
    toast.info('از حساب خارج شدی.')
    navigate('/', { replace: true })
  }

  return (
    <div className="grid min-h-screen place-items-center px-5 py-10">
      <div className="w-full max-w-lg">
        <Card className="p-8 text-center">
          <span
            className={`mx-auto grid size-16 place-items-center rounded-2xl border ${
              rejected
                ? 'border-rose-glow/30 bg-rose-glow/10 text-rose-glow'
                : 'border-amber-glow/30 bg-amber-glow/10 text-amber-glow'
            }`}
          >
            {rejected ? <XCircle className="size-8" /> : <Clock className="size-8" />}
          </span>

          <h1 className="mt-6 text-xl font-black text-slate-50">
            {rejected ? 'مدارک شما تایید نشد' : 'حساب شما در انتظار تایید است'}
          </h1>
          <p className="mt-3 text-[13.5px] leading-8 text-slate-400">
            {rejected
              ? 'متاسفانه مدارک ارسالی تایید نشد. لطفاً مدارک معتبر بارگذاری کنید یا با پشتیبانی تماس بگیرید.'
              : 'سلام استاد! مدارک شما ثبت شد و در صف بررسی تیم ما قرار دارد. به‌محض تایید، می‌توانید درخواست‌های اطراف خود را ببینید و کار بپذیرید.'}
          </p>

          <div className="mt-7 space-y-3 text-right">
            {[
              { icon: FileCheck2, text: 'مدارک شما دریافت شد', done: true },
              { icon: ShieldCheck, text: 'بررسی و تایید توسط کارشناس', done: false },
              { icon: ShieldCheck, text: 'فعال‌سازی حساب و شروع کار', done: false },
            ].map((s, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-850/50 p-3.5"
              >
                <span
                  className={`grid size-9 place-items-center rounded-lg ${
                    s.done ? 'bg-lime-glow/12 text-lime-glow' : 'bg-ink-700 text-slate-500'
                  }`}
                >
                  <s.icon className="size-4.5" />
                </span>
                <span className="text-[13px] font-semibold text-slate-300">{s.text}</span>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-col gap-2.5">
            <Button to="/tech/profile" variant="secondary">
              {rejected ? 'ویرایش مدارک' : 'مشاهده و تکمیل پروفایل'}
            </Button>
            <Button variant="ghost" onClick={doLogout}>
              <LogOut className="size-4" />
              خروج از حساب
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}

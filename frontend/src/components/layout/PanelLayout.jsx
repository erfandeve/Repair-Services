import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronLeft,
  Home,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { useAuth } from '@/store/authStore'
import { useApi } from '@/hooks/useApi'
import * as notificationService from '@/services/notificationService'
import { onStatus } from '@/services/realtime'
import { pushState, sendTestPush } from '@/services/push'
import { PushPrompt } from '@/components/panel/PushPrompt'
import { Logo } from '@/components/layout/Logo'
import { cn, timeAgo } from '@/lib/utils'
import { ROLE_LABELS } from '@/lib/constants'
import { toast } from '@/store/toastStore'

/**
 * قاب مشترک پنل‌ها (مشتری/متخصص/ادمین).
 * @param {{nav: Array<{to:string,label:string,icon:Function,end?:boolean,badge?:number}>, accent?: 'neon'|'amber'}} props
 */
export function PanelLayout({ nav, accent = 'neon', title }) {
  const [open, setOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const { data: notifications, refetch } = useApi(
    () => notificationService.listNotifications(user.id),
    [user?.id, location.pathname],
    { enabled: Boolean(user) },
  )

  useEffect(() => setOpen(false), [location.pathname])

  // وضعیت اتصال ریل‌تایم (نقطه‌ی سبز کنار زنگوله)
  const [live, setLive] = useState('disconnected')
  useEffect(() => onStatus(setLive), [])

  const unread = notifications?.filter((n) => !n.read).length ?? 0

  const handleLogout = async () => {
    await logout()
    toast.info('از حساب خارج شدی.')
    navigate('/', { replace: true })
  }

  const openNotification = async (n) => {
    await notificationService.markAsRead(n.id)
    refetch()
    setBellOpen(false)
    if (n.link) navigate(n.link)
  }

  const accentCls =
    accent === 'amber'
      ? 'from-amber-glow/20 to-amber-glow/5 text-amber-glow shadow-[inset_0_0_0_1px_rgba(245,165,36,.25)]'
      : 'from-electric-500/20 to-neon-500/20 text-neon-400 shadow-[inset_0_0_0_1px_rgba(34,225,255,.25)]'

  return (
    <div className="flex min-h-screen">
      {/* ─────────────── سایدبار ─────────────── */}
      <aside
        className={cn(
          'fixed inset-y-0 right-0 z-50 flex w-72 flex-col border-l border-ink-700/80 bg-ink-950/95 backdrop-blur-xl transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        {/*
          سایدبار از بالای صفحه شروع می‌شود (inset-y-0)، پس در حالت PWA روی
          آیفونِ ناچ‌دار ردیف بالایی زیر نوار وضعیت می‌افتد و ضربدر اصلاً لمس
          نمی‌شود — ضربه به نوار وضعیت سیستم می‌خورد، نه به دکمه.
        */}
        <div
          className="flex shrink-0 items-center justify-between border-b border-ink-800 px-5"
          style={{
            paddingTop: 'env(safe-area-inset-top)',
            height: 'calc(4.5rem + env(safe-area-inset-top))',
          }}
        >
          <Logo size={38} subtitle={title} />
          {/* ۴۴×۴۴ — کمترین اندازه‌ای که روی موبایل راحت لمس می‌شود */}
          <button
            onClick={() => setOpen(false)}
            aria-label="بستن منو"
            className="-ml-2 grid size-11 shrink-0 place-items-center rounded-xl border border-ink-700 text-slate-400 transition active:bg-ink-800 lg:hidden"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* کاربر */}
        <div className="border-b border-ink-800 p-4">
          <div className="flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-850/60 p-3">
            <img
              src={user?.avatar}
              alt={user?.name}
              className="size-10 rounded-xl border border-ink-600"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-bold text-slate-100">{user?.name}</p>
              <p className="text-[11px] text-slate-500">{ROLE_LABELS[user?.role]}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              /*
               * بستن با خودِ لمس، نه فقط با تغییر مسیر: اگر کاربر همان صفحه‌ای
               * را بزند که داخلش است، pathname عوض نمی‌شود و افکتِ پایین‌تر
               * اجرا نمی‌شود — سایدبار باز می‌ماند و کاربر گیر می‌کند.
               */
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-all',
                  isActive
                    ? `bg-gradient-to-l ${accentCls}`
                    : 'text-slate-400 hover:bg-ink-800/70 hover:text-slate-100',
                )
              }
            >
              <item.icon className="size-4.5 shrink-0" />
              <span className="flex-1">{item.label}</span>
              {item.badge > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-rose-glow text-[10px] font-black text-white">
                  {item.badge.toLocaleString('fa-IR')}
                </span>
              )}
              <ChevronLeft className="size-3.5 opacity-0 transition group-hover:opacity-50" />
            </NavLink>
          ))}
        </nav>

        {/* نوار خانه‌ی آیفون پایین صفحه را می‌پوشاند، پس همان‌قدر فاصله می‌گیریم */}
        <div
          className="space-y-1 border-t border-ink-800 p-3"
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
        >
          <Link
            to="/"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-slate-400 transition hover:bg-ink-800/70 hover:text-slate-100"
          >
            <Home className="size-4.5" />
            بازگشت به سایت
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-rose-glow/80 transition hover:bg-rose-glow/10 hover:text-rose-glow"
          >
            <LogOut className="size-4.5" />
            خروج از حساب
          </button>
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-ink-950/70 backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* ─────────────── محتوا ─────────────── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/*
          viewport-fit=cover باعث می‌شود محتوا تا زیر نوار وضعیت/ناچ کشیده شود.
          بدون این padding، در حالت PWA نصب‌شده روی آیفون هدر زیر ساعت و آنتن
          می‌رود. روی مرورگر معمولی env() صفر است و چیزی عوض نمی‌شود.
        */}
        <header
          className="sticky top-0 z-30 flex items-center gap-3 border-b border-ink-800 bg-ink-950/85 px-4 backdrop-blur-xl sm:px-6"
          style={{
            paddingTop: 'env(safe-area-inset-top)',
            height: 'calc(4.5rem + env(safe-area-inset-top))',
          }}
        >
          <button
            onClick={() => setOpen(true)}
            className="grid size-10 place-items-center rounded-xl border border-ink-600 text-slate-300 lg:hidden"
          >
            <Menu className="size-5" />
          </button>

          <div className="mr-auto flex items-center gap-2.5">
            <span
              title={live === 'connected' ? 'اتصال زنده برقرار است' : 'در حال اتصال…'}
              className="hidden items-center gap-1.5 rounded-lg border border-ink-700 px-2.5 py-1.5 text-[11px] text-slate-400 sm:flex"
            >
              <span
                className={cn(
                  'size-2 rounded-full',
                  live === 'connected'
                    ? 'bg-lime-glow shadow-[0_0_8px_rgba(53,208,127,.9)]'
                    : 'animate-pulse bg-amber-glow',
                )}
              />
              {live === 'connected' ? 'زنده' : 'در حال اتصال'}
            </span>

            {/* اعلان‌ها */}
            <div className="relative">
              <button
                onClick={() => setBellOpen((v) => !v)}
                className="relative grid size-10 place-items-center rounded-xl border border-ink-600 text-slate-300 transition hover:border-neon-500/40 hover:text-neon-400"
              >
                <Bell className="size-4.5" />
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-rose-glow text-[10px] font-black text-white shadow-[0_0_12px_rgba(244,80,106,.9)]">
                    {unread.toLocaleString('fa-IR')}
                  </span>
                )}
              </button>

              {bellOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setBellOpen(false)} />
                  {/*
                    روی موبایل این کشو با absolute از لبه‌ی صفحه بیرون می‌زد،
                    چون دکمه‌ی زنگوله نزدیک لبه است و پنل ۲۲rem عرض دارد.
                    زیر sm تمام‌عرضِ صفحه (با حاشیه) و fixed می‌شود؛ از sm به
                    بالا همان کشوی چسبیده به دکمه.
                  */}
                  <div className="panel fixed inset-x-3 top-[calc(4.75rem+env(safe-area-inset-top))] z-20 p-0 sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-[22rem]">
                    <div className="flex items-center justify-between border-b border-ink-700 p-4">
                      <p className="text-[13px] font-bold text-slate-100">اعلان‌ها</p>
                      {unread > 0 && (
                        <button
                          onClick={async () => {
                            await notificationService.markAllAsRead(user.id)
                            refetch()
                          }}
                          className="text-[11px] text-neon-400 hover:underline"
                        >
                          خواندن همه
                        </button>
                      )}
                    </div>

                    <div className="max-h-96 overflow-y-auto">
                      {notifications?.length ? (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => openNotification(n)}
                            className={cn(
                              'flex w-full gap-3 border-b border-ink-800 p-4 text-right transition last:border-0 hover:bg-ink-800/60',
                              !n.read && 'bg-neon-500/[.04]',
                            )}
                          >
                            <span
                              className={cn(
                                'mt-1.5 size-2 shrink-0 rounded-full',
                                n.read ? 'bg-ink-600' : 'bg-neon-500 shadow-[0_0_8px_rgba(34,225,255,.9)]',
                              )}
                            />
                            <span className="flex-1">
                              <span className="block text-[12.5px] font-bold text-slate-200">
                                {n.title}
                              </span>
                              <span className="mt-1 block text-[11.5px] leading-6 text-slate-400">
                                {n.body}
                              </span>
                              <span className="mt-1.5 block text-[10.5px] text-slate-600">
                                {timeAgo(n.created_at)}
                              </span>
                            </span>
                          </button>
                        ))
                      ) : (
                        <p className="p-8 text-center text-[12px] text-slate-500">اعلانی نداری.</p>
                      )}
                    </div>

                    {pushState() === 'granted' && (
                      <div className="border-t border-ink-700 p-3">
                        <button
                          onClick={async () => {
                            try {
                              await sendTestPush()
                              toast.info('نوتیف آزمایشی فرستاده شد؛ چند ثانیه صبر کن.')
                            } catch (err) {
                              toast.error(err.message)
                            }
                          }}
                          className="w-full rounded-lg py-2 text-[12px] font-semibold text-neon-400 transition hover:bg-neon-500/10"
                        >
                          ارسال نوتیف آزمایشی به این دستگاه
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {user?.role === 'customer' && (
              <Button to="/panel/requests/new" size="sm" className="hidden sm:inline-flex">
                ثبت درخواست
              </Button>
            )}
            {user?.role === 'technician' && (
              <Button to="/tech/available" size="sm" className="hidden sm:inline-flex">
                درخواست‌های جدید
              </Button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <PushPrompt />
          <Outlet />
        </main>
      </div>
    </div>
  )
}

/** هدر یکسان صفحات داخل پنل */
export function PanelHeader({ title, description, action, badge }) {
  return (
    <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-black text-slate-50 sm:text-2xl">{title}</h1>
          {badge}
        </div>
        {description && <p className="mt-2 text-[13px] text-slate-400">{description}</p>}
      </div>
      {action}
    </div>
  )
}

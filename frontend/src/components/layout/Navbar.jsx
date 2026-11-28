import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, LogIn, Menu, X } from 'lucide-react'
import { Logo } from '@/components/layout/Logo'
import { Button } from '@/components/ui'
import { useAuth, homeForRole } from '@/store/authStore'
import { cn } from '@/lib/utils'

const LINKS = [
  { to: '/', label: 'صفحه اصلی', end: true },
  { to: '/services', label: 'خدمات' },
  { to: '/shop', label: 'فروشگاه' },
  { to: '/how-it-works', label: 'چطور کار می‌کند؟' },
  { to: '/blog', label: 'مجله' },
  { to: '/about', label: 'درباره ما' },
  { to: '/contact', label: 'تماس با ما' },
]

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { user } = useAuth()
  const location = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => setOpen(false), [location.pathname])

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-all duration-300',
        scrolled
          ? 'border-b border-ink-700/80 bg-ink-950/85 backdrop-blur-xl'
          : 'border-b border-transparent bg-transparent',
      )}
    >
      {/* pt برای ناچ/نوار وضعیت در حالت PWA نصب‌شده — در مرورگر معمولی صفر است */}
      <div className="mx-auto flex min-h-18 max-w-7xl items-center gap-6 px-4 pt-[env(safe-area-inset-top)] sm:px-6 lg:px-8">
        {/* لوگو */}
        <Logo size={42} />

        {/* منوی دسکتاپ */}
        <nav className="hidden flex-1 items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                cn(
                  'relative rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors',
                  isActive
                    ? 'text-neon-400'
                    : 'text-slate-400 hover:bg-ink-800/60 hover:text-slate-100',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {l.label}
                  {isActive && (
                    <span className="absolute inset-x-3 -bottom-0.5 h-px bg-gradient-to-l from-transparent via-neon-500 to-transparent" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* اکشن‌ها */}
        <div className="mr-auto hidden items-center gap-2.5 lg:flex">
          {user ? (
            <>
              <Button to={homeForRole(user.role)} variant="outline" size="sm">
                <LayoutDashboard className="size-4" />
                پنل کاربری
              </Button>
              <Button to="/panel/requests/new" size="sm">
                ثبت درخواست
              </Button>
            </>
          ) : (
            <>
              <Button to="/login" variant="ghost" size="sm">
                <LogIn className="size-4" />
                ورود
              </Button>
              <Button to="/register" size="sm">
                ثبت‌نام رایگان
              </Button>
            </>
          )}
        </div>

        {/* موبایل */}
        <button
          onClick={() => setOpen((v) => !v)}
          className="mr-auto grid size-10 place-items-center rounded-xl border border-ink-600 text-slate-300 lg:hidden"
          aria-label="منو"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-ink-700 bg-ink-950/95 px-4 py-4 backdrop-blur-xl lg:hidden">
          <nav className="flex flex-col gap-1">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-4 py-3 text-sm font-semibold transition',
                    isActive
                      ? 'bg-neon-500/10 text-neon-400'
                      : 'text-slate-300 hover:bg-ink-800',
                  )
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-ink-800 pt-4">
            {user ? (
              <>
                <Button to={homeForRole(user.role)} variant="outline">
                  <LayoutDashboard className="size-4" />
                  پنل کاربری
                </Button>
                <Button to="/panel/requests/new">ثبت درخواست تعمیر</Button>
              </>
            ) : (
              <>
                <Button to="/login" variant="secondary">
                  ورود
                </Button>
                <Button to="/register">ثبت‌نام رایگان</Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

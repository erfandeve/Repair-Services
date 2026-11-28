import { Briefcase, LayoutDashboard, LifeBuoy, Star, UserCog, Wallet, Zap } from 'lucide-react'

/** آیتم‌های سایدبار پنل متخصص */
export const TECH_NAV = [
  { to: '/tech', label: 'داشبورد', icon: LayoutDashboard, end: true },
  { to: '/tech/available', label: 'درخواست‌های جدید', icon: Zap },
  { to: '/tech/jobs', label: 'کارهای من', icon: Briefcase },
  { to: '/tech/wallet', label: 'کیف پول', icon: Wallet },
  { to: '/tech/reviews', label: 'نظرات', icon: Star },
  { to: '/tech/tickets', label: 'تیکت پشتیبانی', icon: LifeBuoy },
  { to: '/tech/profile', label: 'پروفایل', icon: UserCog },
]

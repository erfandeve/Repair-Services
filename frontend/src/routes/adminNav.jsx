import {
  Banknote,
  Coins,
  BadgeCheck,
  LayoutDashboard,
  LayoutGrid,
  LifeBuoy,
  Package,
  Settings,
  ShieldAlert,
  ClipboardList,
  Users,
} from 'lucide-react'

/** آیتم‌های سایدبار پنل ادمین */
export const ADMIN_NAV = [
  { to: '/admin', label: 'داشبورد', icon: LayoutDashboard, end: true },
  { to: '/admin/technicians', label: 'تایید متخصصان', icon: BadgeCheck },
  { to: '/admin/users', label: 'کاربران', icon: Users },
  { to: '/admin/requests', label: 'پروژه‌ها', icon: ClipboardList },
  { to: '/admin/finance', label: 'گزارش مالی', icon: Coins },
  { to: '/admin/withdrawals', label: 'تسویه بانکی', icon: Banknote },
  { to: '/admin/violations', label: 'گزارش تخلف', icon: ShieldAlert },
  { to: '/admin/categories', label: 'دسته‌بندی خدمات', icon: LayoutGrid },
  { to: '/admin/products', label: 'محصولات', icon: Package },
  { to: '/admin/tickets', label: 'تیکت‌ها', icon: LifeBuoy },
  { to: '/admin/settings', label: 'تنظیمات سایت', icon: Settings },
]

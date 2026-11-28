import { ClipboardList, LayoutDashboard, LifeBuoy, Receipt, UserCog } from 'lucide-react'

/** آیتم‌های سایدبار پنل مشتری */
export const CUSTOMER_NAV = [
  { to: '/panel', label: 'داشبورد', icon: LayoutDashboard, end: true },
  { to: '/panel/requests', label: 'درخواست‌های من', icon: ClipboardList },
  { to: '/panel/payments', label: 'پرداخت‌ها', icon: Receipt },
  { to: '/panel/tickets', label: 'تیکت پشتیبانی', icon: LifeBuoy },
  { to: '/panel/profile', label: 'پروفایل', icon: UserCog },
]

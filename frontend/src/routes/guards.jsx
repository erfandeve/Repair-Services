import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth, homeForRole } from '@/store/authStore'
import { PageLoader } from '@/components/ui'
import { ROLES } from '@/lib/constants'

/**
 * محافظت از مسیرها بر اساس نقش — معادل middleware('auth:sanctum','role:x') در لاراول.
 * @param {{allow: string[], redirect?: string}} props
 */
export function RequireRole({ allow, redirect = '/login' }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader label="در حال بررسی دسترسی…" />

  if (!user) return <Navigate to={redirect} replace state={{ from: location.pathname }} />

  if (!allow.includes(user.role)) {
    // کاربر لاگین است ولی نقشش اجازه ندارد → به خانه‌ی خودش برمی‌گردد
    return <Navigate to={homeForRole(user.role)} replace />
  }

  // متخصص تاییدنشده فقط به پروفایل و تیکت دسترسی دارد
  if (
    user.role === ROLES.TECHNICIAN &&
    user.technician?.verification_status !== 'approved' &&
    !/^\/tech\/(profile|tickets|pending)/.test(location.pathname)
  ) {
    return <Navigate to="/tech/pending" replace />
  }

  return <Outlet />
}

/** صفحات ورود/ثبت‌نام برای کاربر لاگین‌شده معنا ندارند */
export function GuestOnly() {
  const { user, loading } = useAuth()
  if (loading) return <PageLoader />
  if (user) return <Navigate to={homeForRole(user.role)} replace />
  return <Outlet />
}

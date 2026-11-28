import { useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { PanelLayout } from '@/components/layout/PanelLayout'
import { Toaster } from '@/components/ui'
import { LiveBridge } from '@/components/layout/LiveBridge'
import { RequireRole, GuestOnly } from '@/routes/guards'
import { CUSTOMER_NAV } from '@/routes/customerNav'
import { TECH_NAV } from '@/routes/techNav'
import { ADMIN_NAV } from '@/routes/adminNav'
import { useAuth } from '@/store/authStore'
import { ROLES } from '@/lib/constants'

/* عمومی */
import Home from '@/pages/public/Home'
import Services from '@/pages/public/Services'
import ServiceLanding from '@/pages/public/ServiceLanding'
import Shop from '@/pages/public/Shop'
import ProductDetail from '@/pages/public/ProductDetail'
import HowItWorks from '@/pages/public/HowItWorks'
import About from '@/pages/public/About'
import Contact from '@/pages/public/Contact'
import Terms from '@/pages/public/Terms'
import Blog from '@/pages/public/Blog'
import Article from '@/pages/public/Article'
import NotFound from '@/pages/public/NotFound'

/* احراز هویت */
import Login from '@/pages/auth/Login'
import Register from '@/pages/auth/Register'
import ForgotPassword from '@/pages/auth/ForgotPassword'
import AdminLogin from '@/pages/auth/AdminLogin'

/* پنل مشتری */
import CustomerDashboard from '@/pages/customer/Dashboard'
import CustomerRequests from '@/pages/customer/Requests'
import NewRequest from '@/pages/customer/NewRequest'
import RequestDetail from '@/pages/customer/RequestDetail'
import Payment from '@/pages/customer/Payment'
import Payments from '@/pages/customer/Payments'
import CustomerProfile from '@/pages/customer/Profile'

/* پنل متخصص */
import TechnicianDashboard from '@/pages/technician/Dashboard'
import Available from '@/pages/technician/Available'
import Jobs from '@/pages/technician/Jobs'
import JobDetail from '@/pages/technician/JobDetail'
import TechnicianWallet from '@/pages/technician/Wallet'
import TechnicianReviews from '@/pages/technician/Reviews'
import TechnicianProfile from '@/pages/technician/Profile'
import TechnicianPending from '@/pages/technician/Pending'

/* پنل ادمین */
import AdminDashboard from '@/pages/admin/Dashboard'
import AdminTechnicians from '@/pages/admin/Technicians'
import AdminUsers from '@/pages/admin/Users'
import AdminRequests from '@/pages/admin/Requests'
import AdminViolations from '@/pages/admin/Violations'
import AdminFinance from '@/pages/admin/Finance'
import AdminWithdrawals from '@/pages/admin/Withdrawals'
import AdminCategories from '@/pages/admin/Categories'
import AdminProducts from '@/pages/admin/Products'
import AdminTickets from '@/pages/admin/Tickets'
import AdminSettings from '@/pages/admin/Settings'

/* مشترک */
import Tickets from '@/pages/shared/Tickets'
import NewTicket from '@/pages/shared/NewTicket'
import TicketDetail from '@/pages/shared/TicketDetail'

export default function App() {
  const init = useAuth((s) => s.init)

  useEffect(() => {
    init()
  }, [init])

  return (
    <BrowserRouter>
      <Routes>
        {/* ─────────────────────── عمومی ─────────────────────── */}
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/:slug" element={<ServiceLanding />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/shop/:slug" element={<ProductDetail />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<Article />} />
        </Route>

        {/* ─────────────────── احراز هویت ─────────────────── */}
        <Route element={<GuestOnly />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
          </Route>
        </Route>

        {/*
          ورود ادمین همیشه در دسترس است (بیرون از GuestOnly) تا کاربرِ لاگین‌شده‌ی
          غیر‌ادمین هم بتواند به آن برسد و با حساب مدیر وارد شود. خودِ صفحه اگر
          کاربر از قبل ادمین باشد او را به داشبورد می‌فرستد.
        */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* ─────────────────── پنل مشتری ─────────────────── */}
        <Route element={<RequireRole allow={[ROLES.CUSTOMER]} />}>
          <Route element={<PanelLayout nav={CUSTOMER_NAV} title="پنل مشتری" />}>
            <Route path="/panel" element={<CustomerDashboard />} />
            <Route path="/panel/requests" element={<CustomerRequests />} />
            <Route path="/panel/requests/new" element={<NewRequest />} />
            <Route path="/panel/requests/:id" element={<RequestDetail />} />
            <Route path="/panel/payment/:id" element={<Payment />} />
            <Route path="/panel/payments" element={<Payments />} />
            <Route path="/panel/tickets" element={<Tickets basePath="/panel" />} />
            <Route path="/panel/tickets/new" element={<NewTicket basePath="/panel" />} />
            <Route path="/panel/tickets/:id" element={<TicketDetail basePath="/panel" />} />
            <Route path="/panel/profile" element={<CustomerProfile />} />
          </Route>
        </Route>

        {/* ─────────────────── پنل متخصص ─────────────────── */}
        <Route element={<RequireRole allow={[ROLES.TECHNICIAN]} />}>
          {/* صفحه‌ی انتظار/رد تایید — بیرون از قاب پنل */}
          <Route path="/tech/pending" element={<TechnicianPending />} />

          <Route element={<PanelLayout nav={TECH_NAV} title="پنل متخصص" accent="amber" />}>
            <Route path="/tech" element={<TechnicianDashboard />} />
            <Route path="/tech/available" element={<Available />} />
            <Route path="/tech/jobs" element={<Jobs />} />
            <Route path="/tech/jobs/:id" element={<JobDetail />} />
            <Route path="/tech/wallet" element={<TechnicianWallet />} />
            <Route path="/tech/payment/:id" element={<Payment />} />
            <Route path="/tech/reviews" element={<TechnicianReviews />} />
            <Route path="/tech/tickets" element={<Tickets basePath="/tech" />} />
            <Route path="/tech/tickets/new" element={<NewTicket basePath="/tech" />} />
            <Route path="/tech/tickets/:id" element={<TicketDetail basePath="/tech" />} />
            <Route path="/tech/profile" element={<TechnicianProfile />} />
          </Route>
        </Route>

        {/* ─────────────────── پنل ادمین ─────────────────── */}
        <Route element={<RequireRole allow={[ROLES.ADMIN]} redirect="/admin/login" />}>
          <Route element={<PanelLayout nav={ADMIN_NAV} title="پنل مدیریت" />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/technicians" element={<AdminTechnicians />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/requests" element={<AdminRequests />} />
            <Route path="/admin/violations" element={<AdminViolations />} />
            <Route path="/admin/finance" element={<AdminFinance />} />
            <Route path="/admin/withdrawals" element={<AdminWithdrawals />} />
            <Route path="/admin/categories" element={<AdminCategories />} />
            <Route path="/admin/products" element={<AdminProducts />} />
            <Route path="/admin/tickets" element={<AdminTickets />} />
            <Route path="/admin/tickets/:id" element={<TicketDetail basePath="/admin" isAdmin />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>

      <LiveBridge />
      <Toaster />
    </BrowserRouter>
  )
}

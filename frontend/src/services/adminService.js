import api from './apiClient'

/**
 * پنل ادمین — گروه مسیرهای `/api/admin/*` که با
 * middleware('auth:sanctum', 'role:admin') محافظت می‌شوند.
 */

/* ------------------------------------------------------------- داشبورد ---- */

export async function dashboardStats() {
  return api.get('/admin/dashboard')
}

/* -------------------------------------------------------------- کاربران --- */

export async function listUsers({ role, status, q } = {}) {
  return api.get('/admin/users', { params: { role, status, q } })
}

export async function setUserStatus(userId, status) {
  return api.post(`/admin/users/${userId}/status`, { status })
}

export async function deleteUser(userId) {
  return api.delete(`/admin/users/${userId}`)
}

/* ------------------------------------------------------ تایید متخصص‌ها ---- */

export async function listTechnicians({ verification_status, q } = {}) {
  return api.get('/admin/technicians', { params: { verification_status, q } })
}

/** جزئیات کامل متخصص — مدارک فقط اینجا می‌آیند، نه در لیست */
export async function getTechnician(id) {
  return api.get(`/admin/technicians/${id}`)
}

export async function setVerification(technicianId, status, note = '') {
  return api.post(`/admin/technicians/${technicianId}/verification`, { status, note })
}

/* ------------------------------------------------ دسته‌بندی خدمات --------- */

export async function listAllCategories() {
  return api.get('/admin/categories')
}

export async function saveCategory(payload) {
  return api.post('/admin/categories', payload)
}

export async function deleteCategory(id) {
  return api.delete(`/admin/categories/${id}`)
}

/* ---------------------------------------------------- درخواست‌های تعمیر --- */

export async function listAllRequests(filters = {}) {
  return api.get('/admin/requests', { params: filters })
}

/* ------------------------------------------------------------- محصولات --- */

export async function listAllProducts({ q, category_id } = {}) {
  return api.get('/admin/products', { params: { q, category_id } })
}

export async function saveProduct(payload) {
  return api.post('/admin/products', payload)
}

export async function deleteProduct(id) {
  return api.delete(`/admin/products/${id}`)
}

export async function listAllProductCategories() {
  return api.get('/admin/product-categories')
}

/* ---------------------------------------------------- گزارش‌های تخلف ----- */

export async function listViolations({ status } = {}) {
  return api.get('/admin/violations', { params: { status } })
}

export async function resolveViolation(id, { action, note } = {}) {
  return api.post(`/admin/violations/${id}/resolve`, { action, note })
}

/* ------------------------------------------------------------ تنظیمات ---- */

export async function updateSettings(patch) {
  return api.put('/admin/settings', patch)
}

export async function saveHeroSlide(slide) {
  return api.post('/admin/settings/hero-slides', slide)
}

export async function deleteHeroSlide(id) {
  return api.delete(`/admin/settings/hero-slides/${id}`)
}

/* ─────────────────── تسویه‌ی بانکی استادکاران ─────────────────── */

export async function listWithdrawals({ status } = {}) {
  return api.get('/admin/withdrawals', { params: status ? { status } : {} })
}

/** action: 'paid' | 'rejected' */
export async function resolveWithdrawal(id, { action, reference, admin_note } = {}) {
  return api.post(`/admin/withdrawals/${id}/resolve`, { action, reference, admin_note })
}

/* ───────────────────────────── گزارش مالی ───────────────────────────── */

/** ریز پروژه‌ها، پرداخت‌ها و کمیسیون همه‌ی استادکارها */
export async function financeOverview({ from, to } = {}) {
  return api.get('/admin/finance', { params: { from, to } })
}

/** دفتر مالی یک استادکار — کارها، کمیسیون، برداشت‌ها */
export async function technicianLedger(technicianId) {
  return api.get(`/admin/technicians/${technicianId}/ledger`)
}

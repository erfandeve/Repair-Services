import api from './apiClient'

/**
 * درخواست‌های تعمیر — قلب workflow پلتفرم (مچینگ لحظه‌ای بین مشتری و متخصص).
 *
 * چرخه:
 *   pending → (tech accept) → accepted
 *          → (customer accept terms + deposit) → deposit_paid
 *          → (tech start) → in_progress
 *          → (tech finish) → completed
 *          → (settle online/cash) → settled
 */

/* --------------------------------------------------------------- مشتری ---- */

export async function createRequest(customerId, payload) {
  return api.post('/requests', payload)
}

export async function listCustomerRequests(customerId, { status, page = 1, per_page = 8 } = {}) {
  return api.get('/requests', { params: { status, page, per_page } })
}

export async function getRequest(id) {
  return api.get(`/requests/${id}`)
}

export async function cancelRequest(id, { reason } = {}) {
  return api.post(`/requests/${id}/cancel`, { reason })
}

/** پذیرش قوانین مسئولیت — پس از آن اطلاعات تماس متخصص آشکار می‌شود */
export async function acceptTerms(id) {
  return api.post(`/requests/${id}/accept-terms`)
}

export async function respondVisit(id, customerId, accept) {
  return api.post(`/requests/${id}/visit-response`, { accept })
}

export async function respondExtra(id, customerId, extraId, approve) {
  return api.post(`/requests/${id}/extra-response`, { extra_id: extraId, approve })
}

export async function reportViolation(id, customerId, { type, description }) {
  return api.post(`/requests/${id}/violation`, { type, description })
}

/** اعلام تسویه‌ی نقدی — متخصص باید دریافت را تایید کند */
export async function settleCash(id) {
  return api.post(`/requests/${id}/settle-cash`)
}

/* ------------------------------------------------------------- متخصص ----- */

export async function listAvailableRequests(technicianUserId, params = {}) {
  return api.get('/technician/available-requests', { params })
}

export async function acceptRequest(id, technicianUserId, { final_price, days, start_date } = {}) {
  return api.post(`/technician/requests/${id}/accept`, { final_price, days, start_date })
}

export async function requestVisit(id) {
  return api.post(`/technician/requests/${id}/visit`)
}

export async function requestExtra(id, technicianUserId, { amount, reason }) {
  return api.post(`/technician/requests/${id}/extra`, { amount, reason })
}

export async function startJob(id) {
  return api.post(`/technician/requests/${id}/start`)
}

export async function updateProgress(id, technicianUserId, { progress, note }) {
  return api.post(`/technician/requests/${id}/progress`, { progress, note })
}

export async function finishJob(id, technicianUserId, { note } = {}) {
  return api.post(`/technician/requests/${id}/finish`, { note })
}

export async function confirmCash(id, technicianUserId, received) {
  return api.post(`/technician/requests/${id}/confirm-cash`, { received })
}

export async function listTechnicianJobs(technicianUserId, { status } = {}) {
  return api.get('/technician/jobs', { params: { status } })
}

/* ───────── اعلام و تایید قیمت ───────── */

/** استادکار قیمت را اعلام می‌کند (یا اصلاح می‌کند) */
export async function submitQuote(id, { labor, parts, note, days }) {
  return api.post(`/technician/requests/${id}/quote`, { labor, parts, note, days })
}

/** مشتری قیمت اعلام‌شده را می‌پذیرد */
export async function approveQuote(id) {
  return api.post(`/requests/${id}/quote/approve`)
}

/** مشتری قیمت را رد می‌کند */
export async function rejectQuote(id, reason) {
  return api.post(`/requests/${id}/quote/reject`, { reason })
}

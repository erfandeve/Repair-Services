import api from './apiClient'

/**
 * پرداخت — سه نوع تراکنش:
 *   payment    → کل هزینه‌ی کار، پس از پذیرش استادکار و پیش از شروع کار
 *   extra      → هزینه‌ی اضافه‌ای که مشتری پس از بازدید تایید کرده
 *   commission → بدهی کمیسیونِ استادکار بابت کارهایی که نقدی پرداخت شده‌اند
 */

/** پرداخت کل هزینه (یا مابه‌التفاوتِ هزینه‌ی اضافه) */
export async function initiatePayment({ request_id }) {
  return api.post('/payments/pay', { request_id })
}

export async function initiateCommission() {
  return api.post('/technician/commission-payment')
}

export async function getPayment(id) {
  return api.get(`/payments/${id}`)
}

export async function verifyPayment(paymentId, { success = true, card_mask } = {}) {
  return api.post(`/payments/${paymentId}/verify`, { success, card_mask })
}

export async function listUserPayments() {
  return api.get('/my-payments')
}

/**
 * هدایت به صفحه‌ی پرداخت.
 *
 * وقتی درگاه واقعی فعال است، آدرس بازگشتی روی دامنه‌ی زیبال است و
 * navigate() ـه React Router آن را نمی‌پذیرد («external navigation is not
 * allowed»). پس آدرس خارجی با location.href باز می‌شود.
 */
export function goToPayment(redirectUrl, navigate) {
  if (!redirectUrl) return
  if (/^https?:\/\//i.test(redirectUrl)) {
    window.location.href = redirectUrl
    return
  }
  navigate(redirectUrl)
}

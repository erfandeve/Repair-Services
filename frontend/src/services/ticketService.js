import api from './apiClient'

/** تیکتینگ */

export async function listTickets(userId, { status } = {}) {
  return api.get('/tickets', { params: { status } })
}

export async function getTicket(id) {
  return api.get(`/tickets/${id}`)
}

export async function createTicket(userId, { subject, department, priority, body, request_id }) {
  return api.post('/tickets', { subject, department, priority, body, request_id })
}

export async function replyTicket(ticketId, senderId, body) {
  return api.post(`/tickets/${ticketId}/messages`, { body })
}

export async function closeTicket(ticketId) {
  return api.post(`/tickets/${ticketId}/close`)
}

/** همه‌ی تیکت‌ها — فقط ادمین */
export async function listAllTickets({ status, q, priority } = {}) {
  return api.get('/admin/tickets', { params: { status, q, priority } })
}

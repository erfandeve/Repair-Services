import api from './apiClient'

/** اعلان‌های درون‌برنامه‌ای */

export async function listNotifications(userId, { unread_only = false } = {}) {
  return api.get('/notifications', { params: { unread_only: unread_only ? 1 : 0 } })
}

export async function unreadCount() {
  const rows = await api.get('/notifications', { params: { unread_only: 1 } })
  return rows.length
}

export async function markAsRead(id) {
  return api.post(`/notifications/${id}/read`)
}

export async function markAllAsRead() {
  return api.post('/notifications/read-all')
}

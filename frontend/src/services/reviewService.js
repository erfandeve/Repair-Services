import api from './apiClient'

/** امتیاز و نظر */

export async function createReview(requestId, customerId, { rating, comment }) {
  return api.post(`/requests/${requestId}/review`, { rating, comment })
}

export async function listTechnicianReviews(technicianId) {
  return api.get(`/technicians/${technicianId}/reviews`)
}

import api from './apiClient'

/** پروفایل، کیف پول و درآمد متخصص */

export async function getProfile() {
  return api.get('/technician/profile')
}

export async function updateProfile(userId, patch) {
  return api.put('/technician/profile', patch)
}

export async function getEarnings() {
  return api.get('/technician/earnings')
}

export async function toggleAvailability(userId, value) {
  return api.post('/technician/availability', { value })
}

/* ─────────────────── تسویه به حساب بانکی ─────────────────── */

export async function listWithdrawals() {
  return api.get('/technician/withdrawals')
}

export async function requestWithdrawal({ amount, iban, holder_name }) {
  return api.post('/technician/withdrawals', { amount, iban, holder_name })
}

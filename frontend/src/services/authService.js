import api, { setToken, getToken, ApiError } from './apiClient'

/**
 * احراز هویت — متصل به Laravel Sanctum.
 *   POST /api/auth/register        POST /api/auth/login
 *   POST /api/auth/otp/request     POST /api/auth/otp/verify
 *   POST /api/auth/forgot-password POST /api/auth/reset-password
 *   GET  /api/auth/me              POST /api/auth/logout
 */

export async function register(payload) {
  const res = await api.post('/auth/register', payload)
  setToken(res.token)
  return res
}

export async function login({ identifier, password, role }) {
  const res = await api.post('/auth/login', { identifier, password, role })
  setToken(res.token)
  return res
}

export async function requestOtp(phone) {
  return api.post('/auth/otp/request', { phone })
}

export async function verifyOtp({ phone, code, name }) {
  const res = await api.post('/auth/otp/verify', { phone, code, name })
  setToken(res.token)
  return res
}

export async function forgotPassword(identifier) {
  return api.post('/auth/forgot-password', { identifier })
}

export async function resetPassword({ identifier, code, password }) {
  return api.post('/auth/reset-password', { identifier, code, password })
}

/** بازیابی کاربر از روی توکن ذخیره‌شده (هنگام رفرش صفحه) */
export async function me() {
  if (!getToken()) throw new ApiError('احراز هویت نشده.', { status: 401 })
  try {
    return await api.get('/auth/me')
  } catch (err) {
    if (err.status === 401) setToken(null)
    throw err
  }
}

export async function logout() {
  try {
    await api.post('/auth/logout')
  } catch {
    /* حتی اگر سرور در دسترس نبود، نشست محلی پاک می‌شود */
  }
  setToken(null)
  return { message: 'خروج انجام شد.' }
}

export async function updateProfile(userId, patch) {
  return api.put('/auth/profile', patch)
}

export async function changePassword(userId, { current, next }) {
  return api.put('/auth/password', { current, next })
}

/* ------------------------------------------------------------- آدرس‌ها ---- */

export async function addAddress(userId, address) {
  return api.post('/auth/addresses', address)
}

export async function updateAddress(userId, addressId, patch) {
  return api.put(`/auth/addresses/${addressId}`, patch)
}

export async function deleteAddress(userId, addressId) {
  return api.delete(`/auth/addresses/${addressId}`)
}

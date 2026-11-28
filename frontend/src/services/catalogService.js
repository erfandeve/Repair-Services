import api from './apiClient'

/**
 * داده‌های عمومی سایت:
 *   GET /api/settings   GET /api/categories
 *   GET /api/products   GET /api/products/{slug}
 *   GET /api/product-categories
 *   GET /api/top-technicians  GET /api/latest-reviews
 */

export async function getSettings() {
  return api.get('/settings')
}

export async function listCategories() {
  return api.get('/categories')
}

export async function listProductCategories() {
  return api.get('/product-categories')
}

/** لیست محصولات با فیلتر/جستجو/مرتب‌سازی/صفحه‌بندی */
export async function listProducts(params = {}) {
  return api.get('/products', { params })
}

export async function getProduct(slugOrId) {
  return api.get(`/products/${slugOrId}`)
}

export async function listFeaturedProducts() {
  return api.get('/featured-products')
}

export async function listTopTechnicians(limit = 4) {
  return api.get('/top-technicians', { params: { limit } })
}

export async function listLatestReviews(limit = 6) {
  return api.get('/latest-reviews', { params: { limit } })
}

export async function submitContactForm(payload) {
  return api.post('/contact', payload)
}

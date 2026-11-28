import { placeholderImage } from '../../lib/placeholder.js'

import { golestanServices } from './golestan-services.js'
import { whatIsOstap } from './what-is-ostap.js'
import { onlineRepair } from './online-repair.js'
import { pipeBlockage } from './pipe-blockage.js'
import { waterHeater } from './water-heater.js'

/** مقالات سئوشده‌ی بلاگ — به ترتیب نمایش در صفحه‌ی مجله */
export const ARTICLES = [golestanServices, whatIsOstap, onlineRepair, pipeBlockage, waterHeater]
/**
 * تصویر کاور مقاله.
 *
 * اگر مقاله تصویر واقعی داشته باشد همان استفاده می‌شود؛ وگرنه به placeholderِ
 * برندشده برمی‌گردیم تا مقاله‌های قدیمی بدون عکس هم درست نمایش داده شوند.
 */
export const coverSrc = (article, { w = 1200, h = 600 } = {}) =>
  article.cover?.image ??
  placeholderImage({
    seed: article.slug,
    label: article.cover?.label,
    glyph: article.cover?.glyph,
    w,
    h,
  })


export const getArticle = (slug) => ARTICLES.find((a) => a.slug === slug) ?? null

/** مقالات مرتبط (همه به‌جز خودش) */
export const relatedArticles = (slug, limit = 2) =>
  ARTICLES.filter((a) => a.slug !== slug).slice(0, limit)

import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * مدیریت متاتگ‌های هر صفحه (title، description، canonical، Open Graph، توییتر)
 * به‌علاوه‌ی دیتای ساختاریافته‌ی JSON-LD برای گوگل.
 *
 * چرا دستی و بدون کتابخانه: فقط چند تگ ساده لازم داریم و افزودن وابستگی
 * برای این کار ارزش ندارد.
 */

const SITE = 'اوستاپ'
/** بیلد تستی/استیجینگ: با VITE_NOINDEX=1 کل سایت noindex می‌شود */
const NOINDEX_BUILD = import.meta.env.VITE_NOINDEX === '1'
const ORIGIN = typeof window !== 'undefined' ? window.location.origin : 'https://ostap.ir'

/** تگ meta/link را می‌سازد یا به‌روز می‌کند و نشانه‌گذاری می‌کند تا بعداً پاک شود */
function setTag(selector, create, attrs) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = create()
    el.setAttribute('data-seo', '')
    document.head.appendChild(el)
  }
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v))
  return el
}

const meta = (name, content) =>
  content && setTag(`meta[name="${name}"]`, () => document.createElement('meta'), { name, content })

const prop = (property, content) =>
  content &&
  setTag(`meta[property="${property}"]`, () => document.createElement('meta'), { property, content })

export function Seo({
  title,
  description,
  keywords,
  image = '/og-image.jpg',
  type = 'website',
  noindex = false,
  jsonLd,
  children,
}) {
  const { pathname } = useLocation()

  useEffect(() => {
    // اگر نام برند از قبل داخل عنوان باشد، دوباره اضافه نمی‌شود
    const fullTitle = !title
      ? `${SITE} | تعمیر آنلاین لوله‌کشی، آبگرمکن و تاسیسات`
      : title.includes(SITE)
        ? title
        : `${title} | ${SITE}`
    const url = ORIGIN + pathname

    document.title = fullTitle
    meta('description', description)
    meta('keywords', keywords)
    // بیلد تستی (روی IP یا استیجینگ) هیچ‌وقت نباید ایندکس شود، وگرنه همان محتوا
    // دو بار در گوگل ثبت می‌شود و با دامنه‌ی اصلی تداخل پیدا می‌کند.
    meta(
      'robots',
      noindex || NOINDEX_BUILD ? 'noindex, nofollow' : 'index, follow, max-image-preview:large',
    )

    setTag('link[rel="canonical"]', () => document.createElement('link'), { rel: 'canonical', href: url })

    prop('og:title', fullTitle)
    prop('og:description', description)
    prop('og:type', type)
    prop('og:url', url)
    prop('og:image', ORIGIN + image)
    prop('og:image:width', '1200')
    prop('og:image:height', '630')
    prop('og:image:alt', title || SITE)
    prop('og:site_name', SITE)
    prop('og:locale', 'fa_IR')
    meta('twitter:card', 'summary_large_image')
    meta('twitter:title', fullTitle)
    meta('twitter:description', description)
    meta('twitter:image', ORIGIN + image)
    meta('twitter:image:alt', title || SITE)

    // JSON-LD: داده‌ی ساختاریافته‌ای که گوگل برای نتایج غنی می‌خواند
    const scripts = []
    const blocks = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : []
    blocks.forEach((block) => {
      const s = document.createElement('script')
      s.type = 'application/ld+json'
      s.setAttribute('data-seo-jsonld', '')
      s.textContent = JSON.stringify(block)
      document.head.appendChild(s)
      scripts.push(s)
    })

    return () => scripts.forEach((s) => s.remove())
  }, [title, description, keywords, image, type, noindex, pathname, JSON.stringify(jsonLd)])

  return children ?? null
}

/* ───────────────── سازنده‌های JSON-LD ───────────────── */

/**
 * هویت برند برای گوگل.
 *
 * `@id` ثابت است تا گوگل همه‌ی ارجاع‌ها را به یک موجودیت واحد وصل کند،
 * و `sameAs` (کانال‌های رسمی) مهم‌ترین سیگنال برای اثبات واقعی بودن برند است.
 */
export const orgJsonLd = (settings) => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${ORIGIN}/#organization`,
  name: 'اوستاپ',
  legalName: 'اوستاپ',
  alternateName: ['Ostap', 'ostupp', 'اوستاپ تعمیرات آنلاین', 'پلتفرم اوستاپ'],
  url: ORIGIN,
  logo: { '@type': 'ImageObject', url: `${ORIGIN}/icon-512.png`, width: 512, height: 512 },
  image: `${ORIGIN}/og-image.jpg`,
  slogan: 'از درخواست تا تعمیر',
  description:
    'اوستاپ پلتفرم تعمیر آنلاین تاسیسات ساختمان است؛ درخواست تعمیر ثبت می‌کنید، نزدیک‌ترین استادکار تاییدشده آن را می‌پذیرد، قیمت پیش از شروع کار مشخص می‌شود و پرداخت تا تحویل کار نزد اوستاپ امانت می‌ماند.',
  knowsAbout: [
    'تعمیر آنلاین',
    'تعمیر آبگرمکن',
    'تعمیر اسپلیت',
    'رفع گرفتگی لوله',
    'لوله‌کشی ساختمان',
    'نصب لوازم بهداشتی',
    'تعمیرات تاسیسات ساختمان',
  ],
  areaServed: { '@type': 'Country', name: 'ایران' },
  telephone: settings?.landline ?? settings?.phone,
  email: settings?.email,
  contactPoint: [
    {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      telephone: settings?.phone,
      email: settings?.email,
      areaServed: 'IR',
      availableLanguage: ['fa'],
    },
    settings?.landline && {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: settings.landline,
      areaServed: 'IR',
      availableLanguage: ['fa'],
    },
  ].filter(Boolean),
  address: {
    '@type': 'PostalAddress',
    addressCountry: 'IR',
    addressRegion: 'گلستان',
    addressLocality: 'گرگان',
    postalCode: settings?.postal_code,
    streetAddress: settings?.address,
  },
  sameAs: Object.values(settings?.socials ?? {}).filter(Boolean),
})

export const websiteJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${ORIGIN}/#website`,
  name: 'اوستاپ',
  alternateName: 'Ostap',
  url: ORIGIN,
  inLanguage: 'fa-IR',
  publisher: { '@id': `${ORIGIN}/#organization` },
  potentialAction: {
    '@type': 'SearchAction',
    target: { '@type': 'EntryPoint', urlTemplate: `${ORIGIN}/shop?q={search_term_string}` },
    'query-input': 'required name=search_term_string',
  },
})

export const breadcrumbJsonLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: it.name,
    item: ORIGIN + it.url,
  })),
})

export const faqJsonLd = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
})

export const serviceJsonLd = (category) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  serviceType: category.name,
  name: `${category.name} — تعمیر آنلاین با اوستاپ`,
  description: category.description,
  provider: { '@type': 'Organization', name: 'اوستاپ', url: ORIGIN },
  areaServed: { '@type': 'Country', name: 'ایران' },
  offers: {
    '@type': 'Offer',
    priceCurrency: 'IRT',
    price: category.base_price,
    availability: 'https://schema.org/InStock',
  },
})

export const articleJsonLd = (article) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: article.title,
  description: article.excerpt,
  inLanguage: 'fa-IR',
  datePublished: article.published_at,
  dateModified: article.updated_at ?? article.published_at,
  wordCount: article.word_count,
  author: { '@type': 'Organization', name: 'اوستاپ' },
  publisher: {
    '@type': 'Organization',
    name: 'اوستاپ',
    logo: { '@type': 'ImageObject', url: ORIGIN + '/icon-512.png' },
  },
  mainEntityOfPage: { '@type': 'WebPage', '@id': `${ORIGIN}/blog/${article.slug}` },
})

/**
 * Prerender — بعد از `vite build` اجرا می‌شود.
 *
 * چرا لازم است: سایت یک SPA سمت کلاینت است، پس تا وقتی جاوااسکریپت اجرا نشود
 * فایل HTML فقط یک <div id="root"> خالی است. گوگل معمولاً JS را اجرا می‌کند ولی
 * با تأخیر، و بینگ و پیش‌نمایش تلگرام/واتساپ/توییتر اغلب اصلاً اجرا نمی‌کنند.
 *
 * این اسکریپت برای هر مسیر عمومی یک index.html جدا می‌سازد که از همان اول
 * عنوان، توضیحات، canonical، OG/Twitter، JSON-LD و متن واقعی صفحه را دارد.
 * وقتی React بالا می‌آید، #root را با نسخه‌ی تعاملی جایگزین می‌کند.
 *
 * بدون وابستگی و بدون مرورگر headless — محتوا از همان فایل‌های داده‌ی سایت
 * خوانده می‌شود، پس نمی‌تواند با چیزی که React رندر می‌کند فرق کند.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { ROUTE_SEO, HOME_BRAND } from '../src/content/routeSeo.js'
import { ARTICLES } from '../src/content/articles/index.js'
import { HOME_FAQS } from '../src/content/homeFaqs.js'
import { SERVICE_LANDINGS } from '../src/content/serviceLandings.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(ROOT, 'dist')
const ORIGIN = process.env.SITE_ORIGIN ?? 'https://ostap.ir'
const SITE = 'اوستاپ'
const OG_IMAGE = '/og-image.jpg'
/** بیلد تستی (مثلاً روی IP): هیچ صفحه‌ای نباید ایندکس شود */
const NOINDEX_BUILD = process.env.SITE_NOINDEX === '1'

/* ───────────────────────────── کمکی‌ها ───────────────────────────── */

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** JSON-LD داخل <script> نباید بتواند تگ را ببندد */
const jsonLdSafe = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c')

const fullTitle = (t) => (!t ? `${SITE} | تعمیر آنلاین تاسیسات` : t.includes(SITE) ? t : `${t} | ${SITE}`)

/* ────────────────────── سازنده‌های JSON-LD ────────────────────── */

/** کانال‌های رسمی — sameAs مهم‌ترین سیگنال اثبات هویت برند برای گوگل است */
const SOCIALS = [
  'https://www.youtube.com/channel/UCWmCUfMKXzn9khOKPdLrLlg',
  'https://www.aparat.com/ostupp',
]

/*
 * اطلاعات تماسِ رسمی. این فایل در زمان build اجرا می‌شود و به دیتابیس
 * دسترسی ندارد، پس باید با مقدارِ همان کلیدها در تنظیمات سایت یکی بماند.
 */
const CONTACT = {
  mobile: '09192434245',
  landline: '01732531926',
  email: 'etahmasbi09@gmail.com',
  postalCode: '4913817436',
  street: 'گلستان، گرگان، محله‌ی آموزشگاه جنگل، خیابان بهشت ۹، کوچه‌ی حسین‌پور (ولیعصر)، پلاک ۳۶، طبقه ۲',
  city: 'گرگان',
  region: 'گلستان',
}

const orgJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${ORIGIN}/#organization`,
  name: SITE,
  legalName: SITE,
  alternateName: ['Ostap', 'ostupp', 'اوستاپ تعمیرات آنلاین', 'پلتفرم اوستاپ'],
  url: ORIGIN,
  logo: { '@type': 'ImageObject', url: `${ORIGIN}/icon-512.png`, width: 512, height: 512 },
  image: ORIGIN + OG_IMAGE,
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
  telephone: CONTACT.landline,
  email: CONTACT.email,
  contactPoint: [
    {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      telephone: CONTACT.mobile,
      email: CONTACT.email,
      areaServed: 'IR',
      availableLanguage: ['fa'],
    },
    {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: CONTACT.landline,
      areaServed: 'IR',
      availableLanguage: ['fa'],
    },
  ],
  address: {
    '@type': 'PostalAddress',
    addressCountry: 'IR',
    addressRegion: CONTACT.region,
    addressLocality: CONTACT.city,
    postalCode: CONTACT.postalCode,
    streetAddress: CONTACT.street,
  },
  sameAs: SOCIALS,
})

const websiteJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${ORIGIN}/#website`,
  name: SITE,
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

const breadcrumbJsonLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: it.name,
    item: ORIGIN + it.url,
  })),
})

const faqJsonLd = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
})

const articleJsonLd = (a) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: a.title,
  description: a.excerpt,
  inLanguage: 'fa-IR',
  datePublished: a.published_at,
  dateModified: a.updated_at ?? a.published_at,
  wordCount: a.word_count,
  keywords: a.keywords,
  author: { '@type': 'Organization', name: SITE },
  publisher: {
    '@type': 'Organization',
    name: SITE,
    logo: { '@type': 'ImageObject', url: `${ORIGIN}/icon-512.png` },
  },
  mainEntityOfPage: { '@type': 'WebPage', '@id': `${ORIGIN}/blog/${a.slug}` },
})

/* ─────────────────── تبدیل بلاک‌های مقاله به HTML ─────────────────── */

function blockToHtml(b) {
  switch (b.type) {
    case 'h2':
      return `<h2>${esc(b.text)}</h2>`
    case 'h3':
      return `<h3>${esc(b.text)}</h3>`
    case 'p':
      return `<p>${esc(b.text)}</p>`
    case 'tip':
    case 'quote':
      return `<blockquote><p>${esc(b.text)}</p></blockquote>`
    case 'list':
      return `<ul>${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`
    case 'table':
      return (
        `<table><thead><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>` +
        `<tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` +
        (b.caption ? `<p><em>${esc(b.caption)}</em></p>` : '')
      )
    default:
      return ''
  }
}

/* ───────────────────────── تزریق در HTML ───────────────────────── */

function buildHead({ title, description, keywords, canonical, noindex, type = 'website', jsonLd = [] }) {
  const t = fullTitle(title)
  const img = ORIGIN + OG_IMAGE
  return [
    `<title>${esc(t)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    keywords ? `<meta name="keywords" content="${esc(keywords)}" />` : '',
    `<meta name="robots" content="${noindex || NOINDEX_BUILD ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}" />`,
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta property="og:title" content="${esc(t)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:url" content="${esc(canonical)}" />`,
    `<meta property="og:image" content="${esc(img)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:site_name" content="${esc(SITE)}" />`,
    `<meta property="og:locale" content="fa_IR" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(t)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${esc(img)}" />`,
    ...jsonLd.map((j) => `<script type="application/ld+json">${jsonLdSafe(j)}</script>`),
  ]
    .filter(Boolean)
    .join('\n    ')
}

/**
 * محتوای جایگزین داخل #root. React بعد از mount آن را پاک می‌کند، پس استایلِ
 * inline می‌گیرد تا در آن کسری از ثانیه شبیه یک حالت لودینگ تیره دیده شود،
 * نه یک صفحه‌ی بهم‌ریخته‌ی بدون استایل.
 */
function fallbackBody(inner) {
  return (
    `<div id="root"><div data-prerender style="max-width:52rem;margin:0 auto;padding:3rem 1.25rem;` +
    `color:#94a3b8;font-family:Vazirmatn,system-ui,sans-serif;line-height:2;font-size:15px">${inner}</div></div>`
  )
}

/*
 * قالب فقط یک‌بار خوانده می‌شود. مسیر '/' روی همین dist/index.html نوشته می‌شود،
 * پس اگر هر بار از دیسک بخوانیم، بقیه‌ی مسیرها صفحه‌ی اصلیِ prerender‌شده را
 * به‌عنوان قالب برمی‌دارند و محتوای آن را تکرار می‌کنند.
 */
const TEMPLATE = await readFile(join(DIST, 'index.html'), 'utf8')

async function emit(route, { head, body }) {
  let html = TEMPLATE
    // head قبلی (title/description/canonical/robots) را دور بریز و نسخه‌ی این مسیر را بگذار
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta\s+name="description"[\s\S]*?\/>\s*/, '')
    .replace(/<meta\s+name="robots"[\s\S]*?\/>\s*/, '')
    .replace(/<link\s+rel="canonical"[\s\S]*?\/>\s*/, '')
    .replace('</head>', `  ${head}\n  </head>`)
    .replace('<div id="root"></div>', body)

  // preload تصویر هیرو فقط به‌درد صفحه‌ی اصلی می‌خورد
  if (route !== '/') {
    html = html.replace(/<link\s+rel="preload"[\s\S]*?\/>\s*/, '')
  }

  const dir = route === '/' ? DIST : join(DIST, route)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'index.html'), html, 'utf8')
  return join(route === '/' ? '' : route, 'index.html')
}

/* ─────────────────────────────── اجرا ─────────────────────────────── */

const written = []

// ۱) مسیرهای ثابت
for (const [route, seo] of Object.entries(ROUTE_SEO)) {
  const canonical = ORIGIN + (route === '/' ? '/' : route)
  const jsonLd = []

  if (route === '/') {
    jsonLd.push(orgJsonLd(), websiteJsonLd(), faqJsonLd(HOME_FAQS))
  } else {
    jsonLd.push(
      breadcrumbJsonLd([
        { name: 'خانه', url: '/' },
        { name: seo.heading ?? seo.title, url: route },
      ]),
    )
  }

  if (route === '/blog') {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      itemListElement: ARTICLES.map((a, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${ORIGIN}/blog/${a.slug}`,
        name: a.title,
      })),
    })
  }

  let inner = `<h1>${esc(seo.heading ?? seo.title)}</h1><p>${esc(seo.intro ?? seo.description)}</p>`

  if (route === '/') {
    inner +=
      `<h2>${esc(HOME_BRAND.heading)}</h2>` +
      HOME_BRAND.paragraphs.map((x) => `<p>${esc(x)}</p>`).join('') +
      `<ul>` + HOME_BRAND.bullets.map((x) => `<li>${esc(x)}</li>`).join('') + `</ul>` +
      `<h2>سوالات پرتکرار درباره‌ی تعمیر آنلاین</h2>` +
      HOME_FAQS.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('') +
      `<h2>مجله اوستاپ</h2><ul>` +
      ARTICLES.map((a) => `<li><a href="/blog/${a.slug}">${esc(a.title)}</a></li>`).join('') +
      `</ul>`
  }

  if (route === '/blog') {
    inner += ARTICLES.map(
      (a) => `<h2><a href="/blog/${a.slug}">${esc(a.title)}</a></h2><p>${esc(a.excerpt)}</p>`,
    ).join('')
  }

  written.push(
    await emit(route, {
      head: buildHead({ ...seo, canonical, jsonLd }),
      body: fallbackBody(inner),
    }),
  )
}

// ۲) مقالات
for (const a of ARTICLES) {
  const route = `/blog/${a.slug}`
  const canonical = ORIGIN + route

  const inner =
    `<nav><a href="/">خانه</a> › <a href="/blog">مجله</a> › ${esc(a.title)}</nav>` +
    `<h1>${esc(a.title)}</h1>` +
    `<p>${esc(a.excerpt)}</p>` +
    a.body.map(blockToHtml).join('') +
    (a.faqs?.length
      ? `<h2>سوالات پرتکرار</h2>` +
        a.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')
      : '')

  written.push(
    await emit(route, {
      head: buildHead({
        title: a.title,
        description: a.excerpt,
        keywords: a.keywords,
        canonical,
        type: 'article',
        jsonLd: [
          articleJsonLd(a),
          faqJsonLd(a.faqs ?? []),
          breadcrumbJsonLd([
            { name: 'خانه', url: '/' },
            { name: 'مجله', url: '/blog' },
            { name: a.title, url: route },
          ]),
        ],
      }),
      body: fallbackBody(inner),
    }),
  )
}

// ۲.۵) صفحات فرود خدمات — هرکدام روی یک کلمه‌ی کلیدی
for (const svc of SERVICE_LANDINGS) {
  const route = `/services/${svc.slug}`
  const canonical = ORIGIN + route

  const inner =
    `<nav><a href="/">خانه</a> › <a href="/services">خدمات</a> › ${esc(svc.keyword)}</nav>` +
    `<h1>${esc(svc.h1)}</h1>` +
    `<p>${esc(svc.intro)}</p>` +
    `<h2>${esc(svc.symptoms.heading)}</h2><ul>` +
    svc.symptoms.items.map((i) => `<li>${esc(i)}</li>`).join('') +
    `</ul>` +
    `<h2>${esc(svc.services.heading)}</h2><ul>` +
    svc.services.items.map((i) => `<li>${esc(i)}</li>`).join('') +
    `</ul>` +
    (svc.sections ?? [])
      .map((sec) => `<h2>${esc(sec.h)}</h2>` + sec.p.map((x) => `<p>${esc(x)}</p>`).join(''))
      .join('') +
    `<h2>سوالات پرتکرار درباره‌ی ${esc(svc.keyword)}</h2>` +
    svc.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')

  written.push(
    await emit(route, {
      head: buildHead({
        title: svc.title,
        description: svc.description,
        keywords: svc.keywords,
        canonical,
        jsonLd: [
          breadcrumbJsonLd([
            { name: 'خانه', url: '/' },
            { name: 'خدمات', url: '/services' },
            { name: svc.keyword, url: route },
          ]),
          faqJsonLd(svc.faqs),
          {
            '@context': 'https://schema.org',
            '@type': 'Service',
            serviceType: svc.keyword,
            name: svc.h1,
            description: svc.description,
            provider: { '@type': 'Organization', name: SITE, url: ORIGIN },
            areaServed: { '@type': 'Country', name: 'ایران' },
          },
        ],
      }),
      body: fallbackBody(inner),
    }),
  )
}

// ۳) sitemap.xml از روی همان مسیرها ساخته می‌شود تا از قلم نیفتد
const today = new Date().toISOString().slice(0, 10)
const urls = [
  ...Object.entries(ROUTE_SEO)
    .filter(([, s]) => !s.noindex)
    .map(([r]) => ({ loc: ORIGIN + (r === '/' ? '/' : r), priority: r === '/' ? '1.0' : '0.8' })),
  ...SERVICE_LANDINGS.map((v) => ({ loc: `${ORIGIN}/services/${v.slug}`, priority: '0.9' })),
  ...ARTICLES.map((a) => ({ loc: `${ORIGIN}/blog/${a.slug}`, priority: '0.7' })),
]

await writeFile(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map(
        (u) =>
          `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`,
      )
      .join('\n') +
    `\n</urlset>\n`,
  'utf8',
)

// ۳.۵) llms.txt — نسخه‌ی ماشین‌خوانِ سایت برای موتورهای پاسخ‌گوی هوش مصنوعی
//      (ChatGPT, Perplexity, Gemini…). قالبی ساده و مارک‌داون که مدل‌ها
//      سریع‌تر از HTML می‌فهمند و در پاسخ‌هایشان به آن ارجاع می‌دهند.
await writeFile(
  join(DIST, 'llms.txt'),
  `# اوستاپ (Ostap)

> اوستاپ پلتفرم تعمیر آنلاین تاسیسات ساختمان در ایران است. کاربر درخواست تعمیر را ثبت می‌کند، نزدیک‌ترین استادکار تاییدشده آن را می‌پذیرد، قیمت را پیش از شروع کار اعلام می‌کند و پرداخت تا تحویل کار نزد اوستاپ امانت می‌ماند.

وب‌سایت: ${ORIGIN}
زبان: فارسی
کشور: ایران

## اوستاپ چیست
اوستاپ یک پلتفرم واسط میان مشتریان و استادکاران تاسیساتی است. خودش تعمیرکار ندارد؛ استادکاران افراد مستقلی هستند که مدارکشان پیش از فعال‌سازی حساب بررسی می‌شود.

## چطور کار می‌کند
1. مشتری درخواست را رایگان ثبت می‌کند (بدون پیش‌پرداخت).
2. درخواست به استادکاران هم‌تخصص و هم‌منطقه اعلان می‌شود؛ اولین نفری که بپذیرد کار را می‌گیرد.
3. استادکار قیمت را اعلام می‌کند — مستقیم، یا پس از بازدید حضوری.
4. مشتری قیمت را تایید یا رد می‌کند. سامانه خودش قیمت تعیین نمی‌کند.
5. پس از تایید، مشتری آنلاین یا نقدی پرداخت می‌کند.
6. مبلغ تا تایید پایان کار توسط مشتری نزد اوستاپ امانت می‌ماند.

## خدمات
- تعمیر و نصب آبگرمکن دیواری و مخزنی
- تعمیر و نصب اسپلیت و کولر گازی
- رفع گرفتگی لوله و فنرزنی کفشور و توالت
- لوله‌کشی آب و فاضلاب
- تعمیر شیرآلات و فلاش‌تانک
- نصب لوازم بهداشتی (روشویی، توالت فرنگی)
- نصب و تعمیر پمپ و مخزن آب

## نکات کلیدی
- ثبت درخواست رایگان است؛ تا پذیرش استادکار و تایید قیمت هیچ پرداختی انجام نمی‌شود.
- قیمت را استادکار تعیین می‌کند، نه سامانه.
- پرداخت امانی است و پس از تایید پایان کار آزاد می‌شود.
- پرداخت خارج از سامانه ضمانت و امکان پیگیری را از بین می‌برد.

## صفحات اصلی
${[...Object.entries(ROUTE_SEO).filter(([, v]) => !v.noindex).map(([r, v]) => `- [${v.heading ?? v.title}](${ORIGIN}${r === '/' ? '/' : r}): ${v.description}`), ...SERVICE_LANDINGS.map((v) => `- [${v.h1}](${ORIGIN}/services/${v.slug}): ${v.description}`)].join('\n')}

## مقالات
${ARTICLES.map((a) => `- [${a.title}](${ORIGIN}/blog/${a.slug}): ${a.excerpt}`).join('\n')}

## کانال‌های رسمی
${SOCIALS.map((u) => `- ${u}`).join('\n')}
`,
  'utf8',
)

// ۴) robots.txt هم از همین ORIGIN ساخته می‌شود تا دامنه جای دیگری هاردکد نماند
await writeFile(
  join(DIST, 'robots.txt'),
  NOINDEX_BUILD
    ? `# نسخه‌ی تستی — نباید ایندکس شود\nUser-agent: *\nDisallow: /\n`
    : `# اوستاپ — تعمیر آنلاین تاسیسات\nUser-agent: *\nAllow: /\n\n` +
      // خزنده‌های موتورهای پاسخ‌گوی هوش مصنوعی صریحاً مجاز می‌شوند
      `# موتورهای پاسخ‌گوی هوش مصنوعی\n` +
      ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Perplexity-User',
       'Google-Extended', 'ClaudeBot', 'Claude-User', 'Applebot-Extended', 'Bingbot', 'CCBot']
        .map((b) => `User-agent: ${b}\nAllow: /\n`)
        .join('') +
      `\nUser-agent: *\n` +
    `# صفحات خصوصی و پنل‌ها نباید ایندکس شوند\n` +
    ['/panel', '/tech', '/admin', '/login', '/register', '/forgot-password', '/terms']
      .map((p) => `Disallow: ${p}`)
      .join('\n') +
    `\n\nSitemap: ${ORIGIN}/sitemap.xml\n` +
    `# راهنمای ماشین‌خوان برای مدل‌های زبانی\n# ${ORIGIN}/llms.txt\n`,
  'utf8',
)

console.log(`✓ prerendered ${written.length} routes + sitemap.xml + robots.txt (${urls.length} urls)`)
console.log(`   origin: ${ORIGIN}   ← با SITE_ORIGIN قابل تغییر است`)
written.forEach((w) => console.log('  ', w))
console.log(
  '\nℹ  برای تست محلی از یک سرور استاتیک استفاده کن (مثلاً `npx serve dist`)، نه `vite preview`:\n' +
    '   vite preview هر مسیر را به index.html برمی‌گرداند و صفحات prerender‌شده دیده نمی‌شوند.\n' +
    '   روی هاست هم باید فایل‌های موجود بر SPA fallback اولویت داشته باشند (vercel.json و _redirects همین کار را می‌کنند).',
)

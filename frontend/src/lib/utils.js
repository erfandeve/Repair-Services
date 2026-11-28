import clsx from 'clsx'

/** ترکیب کلاس‌های شرطی */
export const cn = (...args) => clsx(...args)

/** مکث مصنوعی برای شبیه‌سازی تاخیر شبکه در لایه‌ی mock */
export const sleep = (ms = 350) => new Promise((r) => setTimeout(r, ms))

/** شناسه یکتا (جای auto-increment دیتابیس در فاز mock) */
export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

const faNum = new Intl.NumberFormat('fa-IR')
const enNum = new Intl.NumberFormat('en-US')

/** ۱۲۵۰۰۰۰ → «۱٬۲۵۰٬۰۰۰» */
export const formatNumber = (n) => faNum.format(Number(n) || 0)

/** ۱۲۵۰۰۰۰ → «۱٬۲۵۰٬۰۰۰ تومان» */
export const formatToman = (n) => `${faNum.format(Number(n) || 0)} تومان`

/** برای ورودی‌های عددی: جداکننده‌ی هزارگان لاتین */
/**
 * نمایش عدد ورودی با جداکننده‌ی هزارگان.
 *
 * ورودی ممکن است از قبل جداکننده داشته باشد (مثلاً وقتی مقدار فرمت‌شده
 * دوباره به تابع برگردد)؛ در آن حالت Number() مقدار NaN می‌دهد و عدد ناگهان
 * صفر می‌شود. پس اول هر چیزی جز رقم حذف می‌شود.
 */
export const formatInputNumber = (n) => {
  if (n === '' || n == null) return ''
  const digits = String(n).replace(/\D/g, '')
  return digits === '' ? '' : enNum.format(Number(digits))
}

/** رقم‌های فارسی/عربی را به لاتین تبدیل می‌کند (ورودی کاربر) */
export const toEnglishDigits = (str = '') =>
  String(str)
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))

const dateFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
})
const dateTimeFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const shortFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  month: 'short',
  day: 'numeric',
})

/** تاریخ شمسی: «۲۴ تیر ۱۴۰۵» */
export const formatDate = (iso) => (iso ? dateFmt.format(new Date(iso)) : '—')
export const formatDateTime = (iso) => (iso ? dateTimeFmt.format(new Date(iso)) : '—')
export const formatDateShort = (iso) => (iso ? shortFmt.format(new Date(iso)) : '—')

/** «۳ روز پیش» */
export function timeAgo(iso) {
  if (!iso) return '—'
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'همین الان'
  if (min < 60) return `${formatNumber(min)} دقیقه پیش`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${formatNumber(hr)} ساعت پیش`
  const day = Math.floor(hr / 24)
  if (day < 30) return `${formatNumber(day)} روز پیش`
  return formatDate(iso)
}

/** اعتبارسنجی موبایل ایران */
export const isValidIranMobile = (v) => /^09\d{9}$/.test(toEnglishDigits(v || ''))

/**
 * اعتبارسنجی کد ملی ایران — ده رقم، با رقم کنترلیِ آخر.
 * همان فرمولی که سمت سرور در App\Support\NationalCode اجرا می‌شود.
 */
export const isValidNationalCode = (v) => {
  const code = toEnglishDigits(v || '').replace(/\D/g, '')
  if (!/^\d{10}$/.test(code) || /^(\d)\1{9}$/.test(code)) return false
  const sum = code
    .slice(0, 9)
    .split('')
    .reduce((acc, d, i) => acc + Number(d) * (10 - i), 0)
  const r = sum % 11
  const check = Number(code[9])
  return r < 2 ? check === r : check === 11 - r
}

/** مخفی‌سازی جزئی شماره: ۰۹۱۲***۴۵۶۷ */
export const maskPhone = (p = '') => (p.length === 11 ? `${p.slice(0, 4)}***${p.slice(7)}` : p)

/** حروف اول نام برای آواتار */
export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')

/** دانلود یک فایل متنی/CSV در مرورگر */
export function downloadFile(filename, content, type = 'text/csv;charset=utf-8') {
  const blob = new Blob(['﻿' + content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** آرایه‌ی آبجکت → CSV (برای خروجی اکسل در پنل ادمین) */
export function toCSV(rows, columns) {
  const head = columns.map((c) => `"${c.label}"`).join(',')
  const body = rows
    .map((row) =>
      columns
        .map((c) => {
          const val = typeof c.value === 'function' ? c.value(row) : row[c.value]
          return `"${String(val ?? '').replace(/"/g, '""')}"`
        })
        .join(','),
    )
    .join('\n')
  return `${head}\n${body}`
}

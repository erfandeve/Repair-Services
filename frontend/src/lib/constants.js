/**
 * ثابت‌های دامنه — دقیقاً منطبق بر enum های بک‌اند Laravel.
 * هر مقدار کلید (key) همان چیزی است که در API رد و بدل می‌شود.
 */

export const ROLES = {
  CUSTOMER: 'customer',
  TECHNICIAN: 'technician',
  ADMIN: 'admin',
}

export const ROLE_LABELS = {
  customer: 'مشتری',
  technician: 'متخصص',
  admin: 'ادمین',
}

/**
 * چرخه‌ی حیات درخواست تعمیر (workflow اصلی پلتفرم — مچینگ لحظه‌ای: اولین متخصصی که بپذیرد کار را می‌گیرد).
 *
 *  pending → accepted → paid → in_progress → completed
 *
 *  - accepted:    متخصص پذیرفت و قیمت نهایی را اعلام کرد؛ مشتری قوانین را می‌پذیرد
 *                 و **کل هزینه** را پرداخت می‌کند (آنلاین یا نقدی)
 *  - paid:        هزینه پرداخت شد؛ بازدید/هماهنگی/ثبت هزینه‌ی اضافه
 *  - in_progress: متخصص «شروع کار» زده
 *  - completed:   کار تمام شد و سهم متخصص آزاد شد؛ امتیازدهی فعال
 */
export const REQUEST_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  QUOTED: 'quoted',
  PAID: 'paid',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
}

export const REQUEST_STATUS_META = {
  pending: { label: 'در انتظار پذیرش', tone: 'amber', step: 1 },
  accepted: { label: 'در انتظار اعلام قیمت', tone: 'electric', step: 2 },
  quoted: { label: 'قیمت اعلام شد', tone: 'electric', step: 3 },
  paid: { label: 'پرداخت‌شده', tone: 'neon', step: 4 },
  in_progress: { label: 'در حال انجام', tone: 'neon', step: 5 },
  completed: { label: 'تکمیل‌شده', tone: 'lime', step: 6 },
  cancelled: { label: 'لغوشده', tone: 'rose', step: 0 },
}

export const REQUEST_FLOW = ['pending', 'accepted', 'quoted', 'paid', 'in_progress', 'completed']

/** کمیسیون پلتفرم از هر پروژه — در فاز بک‌اند از جدول settings خوانده می‌شود */
export const PLATFORM_COMMISSION = 0.1

/** روش پرداختِ کل هزینه توسط مشتری */
export const SETTLE_METHOD = {
  ONLINE: 'online',
  CASH: 'cash',
}

/** وضعیت درخواست هزینه‌ی اضافه که متخصص پس از بازدید ثبت می‌کند */
export const EXTRA_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
}

export const EXTRA_STATUS_META = {
  pending: { label: 'در انتظار تایید مشتری', tone: 'amber' },
  approved: { label: 'تاییدشده', tone: 'lime' },
  rejected: { label: 'ردشده', tone: 'rose' },
}

/** وضعیت درخواست بازدید حضوری */
export const VISIT_STATUS = {
  NONE: 'none',
  REQUESTED: 'requested',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
}

/** وضعیت تایید مدارک متخصص توسط ادمین */
export const VERIFICATION_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
}

export const VERIFICATION_META = {
  pending: { label: 'در انتظار تایید', tone: 'amber' },
  approved: { label: 'تاییدشده', tone: 'lime' },
  rejected: { label: 'ردشده', tone: 'rose' },
}

export const USER_STATUS_META = {
  active: { label: 'فعال', tone: 'lime' },
  suspended: { label: 'معلق', tone: 'rose' },
  pending: { label: 'در انتظار تایید', tone: 'amber' },
}

export const TICKET_STATUS = {
  OPEN: 'open',
  PENDING: 'pending',
  CLOSED: 'closed',
}

export const TICKET_STATUS_META = {
  open: { label: 'باز', tone: 'neon' },
  pending: { label: 'در حال بررسی', tone: 'amber' },
  closed: { label: 'بسته', tone: 'slate' },
}

export const TICKET_PRIORITY_META = {
  low: { label: 'کم', tone: 'slate' },
  normal: { label: 'عادی', tone: 'electric' },
  high: { label: 'زیاد', tone: 'amber' },
  urgent: { label: 'فوری', tone: 'rose' },
}

export const PAYMENT_STATUS_META = {
  pending: { label: 'در انتظار', tone: 'amber' },
  success: { label: 'موفق', tone: 'lime' },
  failed: { label: 'ناموفق', tone: 'rose' },
}

/** انواع تراکنش — بیعانه، تسویه، پرداخت کمیسیون توسط متخصص */
export const PAYMENT_TYPE = {
  PAYMENT: 'payment',
  EXTRA: 'extra',
  COMMISSION: 'commission',
}

export const PAYMENT_TYPE_META = {
  payment: { label: 'پرداخت هزینه کار', tone: 'neon' },
  extra: { label: 'هزینه اضافه', tone: 'electric' },
  commission: { label: 'پرداخت کمیسیون', tone: 'amber' },
}

/**
 * مناطق تحت پوشش.
 *
 * فعلاً فقط استان گلستان. گرگان اول فهرست است چون مرکز استان و
 * پرتقاضاترین شهر ماست.
 */
export const PROVINCES = [
  {
    name: 'گلستان',
    cities: [
      'گرگان',
      'گنبد کاووس',
      'علی‌آباد کتول',
      'آق‌قلا',
      'کردکوی',
      'بندر ترکمن',
      'بندر گز',
      'آزادشهر',
      'رامیان',
      'مینودشت',
      'کلاله',
      'گالیکش',
      'مراوه‌تپه',
      'گمیشان',
    ],
  },
]

export const COUNTRIES = [{ code: 'IR', name: 'ایران' }]

/** مرکز پیش‌فرض نقشه (گرگان — مرکز استان گلستان) */
export const DEFAULT_MAP_CENTER = [36.8427, 54.4342]

/**
 * مدارکی که متخصص هنگام ثبت‌نام باید بارگذاری کند.
 * کلیدها باید دقیقاً با App\Support\TechnicianDocs::TYPES در بک‌اند یکی بماند.
 */
export const TECHNICIAN_DOCS = [
  {
    key: 'national_card',
    label: 'تصویر کارت ملی',
    hint: 'هر دو رو، واضح و بدون انعکاس نور.',
  },
  {
    key: 'birth_certificate',
    label: 'تصویر شناسنامه',
    hint: 'صفحه‌ی اول شناسنامه.',
  },
  {
    key: 'skill_certificate',
    label: 'مدرک فنی',
    hint: 'کارت مهارت فنی‌وحرفه‌ای، پروانه اشتغال یا گواهی دوره.',
  },
  {
    key: 'utility_bill',
    label: 'قبض محل سکونت',
    hint: 'قبض آب، برق یا تلفن به نشانی محل سکونت فعلی.',
  },
  {
    key: 'clearance',
    label: 'گواهی عدم سوء پیشینه',
    hint: 'باید حداکثر ۲ هفته پیش صادر شده باشد؛ تاریخ صدور روی خودِ گواهی بررسی می‌شود.',
  },
]

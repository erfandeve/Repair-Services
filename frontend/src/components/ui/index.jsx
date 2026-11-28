import { forwardRef, useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Info,
  Loader2,
  Search,
  Star,
  X,
  XCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useToast } from '@/store/toastStore'

/* ═══════════════════════════════════════════════════════════════ Button ═══ */

const VARIANTS = {
  primary:
    'bg-gradient-to-l from-electric-500 to-neon-500 text-ink-950 font-bold shadow-[0_0_20px_-4px_rgba(34,225,255,.6)] hover:shadow-[0_0_32px_-4px_rgba(34,225,255,.9)] hover:brightness-110',
  secondary:
    'bg-ink-700/70 text-slate-100 border border-ink-500/80 hover:border-neon-500/60 hover:bg-ink-600/70',
  outline:
    'border border-neon-500/40 text-neon-400 hover:bg-neon-500/10 hover:border-neon-500/80 hover:shadow-[0_0_20px_-8px_rgba(34,225,255,.8)]',
  ghost: 'text-slate-300 hover:bg-ink-700/60 hover:text-white',
  danger: 'bg-rose-glow/90 text-white font-semibold hover:bg-rose-glow shadow-[0_0_20px_-6px_rgba(244,80,106,.7)]',
  success: 'bg-lime-glow/90 text-ink-950 font-bold hover:bg-lime-glow shadow-[0_0_20px_-6px_rgba(53,208,127,.7)]',
  amber: 'bg-amber-glow/90 text-ink-950 font-bold hover:bg-amber-glow',
}

const SIZES = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5 rounded-lg',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-13 px-7 text-base gap-2.5 rounded-xl',
  icon: 'size-10 rounded-xl',
}

export const Button = forwardRef(function Button(
  { as, to, href, variant = 'primary', size = 'md', loading, className, children, disabled, ...props },
  ref,
) {
  const Comp = to ? Link : href ? 'a' : (as ?? 'button')
  return (
    <Comp
      ref={ref}
      to={to}
      href={href}
      disabled={Comp === 'button' ? disabled || loading : undefined}
      className={cn(
        'relative inline-flex select-none items-center justify-center whitespace-nowrap transition-all duration-200 active:scale-[.97]',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </Comp>
  )
})

/* ═════════════════════════════════════════════════════════════════ Card ═══ */

/** `as` برای وقتی کارت خودش باید لینک باشد (مثل کارت‌های آماری داشبورد) */
export function Card({ as: Tag = 'div', className, hover = false, children, ...props }) {
  return (
    <Tag
      className={cn(
        'panel p-5 transition-all duration-300',
        hover && 'hover:border-neon-500/40 hover:shadow-[0_0_40px_-20px_rgba(34,225,255,.55)]',
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  )
}

export function CardHeader({ title, subtitle, icon: Icon, action, className }) {
  return (
    <div className={cn('mb-5 flex items-start justify-between gap-3', className)}>
      <div className="flex items-center gap-3">
        {Icon && (
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-neon-500/25 bg-neon-500/10 text-neon-400">
            <Icon className="size-5" />
          </span>
        )}
        <div>
          <h3 className="text-[15px] font-bold text-slate-100">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════ Badge ═══ */

const TONES = {
  neon: 'bg-neon-500/12 text-neon-400 border-neon-500/30',
  electric: 'bg-electric-500/12 text-electric-400 border-electric-500/30',
  amber: 'bg-amber-glow/12 text-amber-glow border-amber-glow/30',
  lime: 'bg-lime-glow/12 text-lime-glow border-lime-glow/30',
  rose: 'bg-rose-glow/12 text-rose-glow border-rose-glow/30',
  slate: 'bg-ink-600/40 text-slate-300 border-ink-500/60',
}

export function Badge({ tone = 'slate', className, children, dot = false, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
        TONES[tone] ?? TONES.slate,
        className,
      )}
      {...props}
    >
      {dot && <span className="size-1.5 animate-pulse rounded-full bg-current" />}
      {children}
    </span>
  )
}

/* ════════════════════════════════════════════════════════════════ Input ═══ */

export const Input = forwardRef(function Input(
  { label, error, hint, icon: Icon, suffix, className, wrapperClassName, ...props },
  ref,
) {
  const id = useId()
  return (
    <div className={cn('w-full', wrapperClassName)}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-slate-300">
          {label}
          {props.required && <span className="mr-1 text-rose-glow">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
        )}
        <input
          id={id}
          ref={ref}
          className={cn(
            'h-11 w-full rounded-xl border bg-ink-850/80 px-4 text-sm text-slate-100 outline-none transition',
            'placeholder:text-slate-600',
            'focus:border-neon-500/60 focus:bg-ink-850 focus:shadow-[0_0_0_3px_rgba(34,225,255,.09)]',
            Icon && 'pr-10',
            suffix && 'pl-16',
            error ? 'border-rose-glow/60' : 'border-ink-600/80',
            className,
          )}
          {...props}
        />
        {suffix && (
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-500">
            {suffix}
          </span>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs text-rose-glow">{error}</p>}
      {hint && !error && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  )
})

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, className, rows = 4, ...props },
  ref,
) {
  const id = useId()
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-slate-300">
          {label}
          {props.required && <span className="mr-1 text-rose-glow">*</span>}
        </label>
      )}
      <textarea
        id={id}
        ref={ref}
        rows={rows}
        className={cn(
          'w-full resize-y rounded-xl border bg-ink-850/80 p-4 text-sm leading-7 text-slate-100 outline-none transition',
          'placeholder:text-slate-600 focus:border-neon-500/60 focus:shadow-[0_0_0_3px_rgba(34,225,255,.09)]',
          error ? 'border-rose-glow/60' : 'border-ink-600/80',
          className,
        )}
        {...props}
      />
      {error && <p className="mt-1.5 text-xs text-rose-glow">{error}</p>}
      {hint && !error && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  )
})

export const Select = forwardRef(function Select(
  { label, error, hint, options = [], placeholder, className, children, ...props },
  ref,
) {
  const id = useId()
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-slate-300">
          {label}
          {props.required && <span className="mr-1 text-rose-glow">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          ref={ref}
          className={cn(
            'h-11 w-full appearance-none rounded-xl border bg-ink-850/80 px-4 pl-10 text-sm text-slate-100 outline-none transition',
            'focus:border-neon-500/60 focus:shadow-[0_0_0_3px_rgba(34,225,255,.09)]',
            error ? 'border-rose-glow/60' : 'border-ink-600/80',
            className,
          )}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
      </div>
      {error && <p className="mt-1.5 text-xs text-rose-glow">{error}</p>}
      {hint && !error && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  )
})

export function SearchInput({ value, onChange, placeholder = 'جستجو…', className }) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-xl border border-ink-600/80 bg-ink-850/80 pr-10 pl-4 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-neon-500/60"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}

export function Switch({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      {(label || description) && (
        <span>
          {label && <span className="block text-sm font-medium text-slate-200">{label}</span>}
          {description && <span className="mt-0.5 block text-xs text-slate-500">{description}</span>}
        </span>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full border transition-colors',
          checked
            ? 'border-neon-500/60 bg-neon-500/25 shadow-[0_0_16px_-4px_rgba(34,225,255,.7)]'
            : 'border-ink-500 bg-ink-700',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-4.5 rounded-full transition-all',
            checked ? 'right-[calc(100%-1.375rem)] bg-neon-400' : 'right-0.5 bg-slate-500',
          )}
        />
      </button>
    </label>
  )
}

/* ═════════════════════════════════════════════════════════════════ Misc ═══ */

export function Spinner({ className }) {
  return <Loader2 className={cn('size-5 animate-spin text-neon-500', className)} />
}

/**
 * اسپینر تمام‌صفحه.
 *
 * بعد از ۱۲ ثانیه یک راه خروج نشان می‌دهد: کاربر هیچ‌وقت نباید روی یک
 * چرخنده‌ی بی‌پایان گیر کند — مخصوصاً روی موبایل که اپ از روی نوتیفیکیشن
 * باز می‌شود و شبکه هنوز بیدار نشده.
 */
export function PageLoader({ label = 'در حال بارگذاری…' }) {
  const [stuck, setStuck] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setStuck(true), 12000)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="relative">
        <div className="size-12 rounded-full border-2 border-ink-600" />
        <div className="absolute inset-0 size-12 animate-spin rounded-full border-2 border-transparent border-t-neon-500" />
      </div>
      <p className="text-sm text-slate-500">{label}</p>

      {stuck && (
        <div className="mt-4 flex flex-col items-center gap-3">
          <p className="max-w-xs text-[12.5px] leading-7 text-slate-500">
            بارگذاری بیش از حد طول کشید. اتصال اینترنت را بررسی کن.
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => window.location.reload()}
              className="rounded-xl border border-neon-500/40 px-4 py-2 text-[12.5px] font-semibold text-neon-400 transition hover:bg-neon-500/10"
            >
              تلاش دوباره
            </button>
            <button
              onClick={() => {
                window.location.href = '/'
              }}
              className="rounded-xl border border-ink-600 px-4 py-2 text-[12.5px] font-semibold text-slate-400 transition hover:text-slate-200"
            >
              صفحه‌ی اصلی
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-600 bg-ink-850/40 px-6 py-16 text-center">
      {Icon && (
        <span className="mb-4 grid size-16 place-items-center rounded-2xl border border-ink-600 bg-ink-800 text-slate-600">
          <Icon className="size-7" />
        </span>
      )}
      <h3 className="text-base font-bold text-slate-300">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function Skeleton({ className }) {
  return <div className={cn('animate-pulse rounded-xl bg-ink-700/60', className)} />
}

export function Rating({ value = 0, size = 'sm', showValue = true, count }) {
  const px = size === 'sm' ? 'size-3.5' : size === 'lg' ? 'size-5' : 'size-4'
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={cn(
              px,
              i <= Math.round(value)
                ? 'fill-amber-glow text-amber-glow'
                : 'fill-ink-600 text-ink-600',
            )}
          />
        ))}
      </span>
      {showValue && (
        <span className="text-xs font-semibold text-slate-400">
          {value ? value.toLocaleString('fa-IR') : '—'}
          {count != null && <span className="mr-1 text-slate-600">({count.toLocaleString('fa-IR')})</span>}
        </span>
      )}
    </span>
  )
}

export function ProgressBar({ value = 0, className, showLabel = false }) {
  return (
    <div className={cn('w-full', className)}>
      <div className="h-2 overflow-hidden rounded-full bg-ink-700">
        <div
          className="h-full rounded-full bg-gradient-to-l from-electric-500 to-neon-400 shadow-[0_0_12px_rgba(34,225,255,.6)] transition-all duration-700"
          style={{ width: `${value}%` }}
        />
      </div>
      {showLabel && (
        <p className="mt-1.5 text-left text-[11px] font-semibold text-neon-400">
          {value.toLocaleString('fa-IR')}٪
        </p>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════ Modal ═══ */

export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }

  return createPortal(
    <div className="fixed inset-0 z-100 grid place-items-center overflow-y-auto p-4">
      <div
        className="fixed inset-0 bg-ink-950/80 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'panel relative z-10 w-full animate-[float_.35s_ease-out] p-6',
          widths[size] ?? widths.md,
        )}
        style={{ animation: 'none' }}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-100">{title}</h3>
            {description && <p className="mt-1 text-sm text-slate-400">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-ink-700 hover:text-slate-200"
          >
            <X className="size-4" />
          </button>
        </div>
        <div>{children}</div>
        {footer && <div className="mt-6 flex justify-end gap-3 border-t border-ink-700 pt-5">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'تایید', danger = true }) {
  const [busy, setBusy] = useState(false)
  const handle = async () => {
    setBusy(true)
    try {
      await onConfirm()
      onClose()
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            انصراف
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={handle} loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-7 text-slate-300">{message}</p>
    </Modal>
  )
}

/* ═══════════════════════════════════════════════════════════════ Tabs ═════ */

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cn('no-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-ink-700 bg-ink-850/60 p-1', className)}>
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            'relative flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-[13px] font-semibold transition',
            value === t.value
              ? 'bg-gradient-to-l from-electric-500/20 to-neon-500/20 text-neon-400 shadow-[inset_0_0_0_1px_rgba(34,225,255,.25)]'
              : 'text-slate-400 hover:bg-ink-700/60 hover:text-slate-200',
          )}
        >
          {t.label}
          {t.count != null && (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                value === t.value ? 'bg-neon-500/20 text-neon-300' : 'bg-ink-700 text-slate-500',
              )}
            >
              {t.count.toLocaleString('fa-IR')}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════ Table ════ */

export function Table({ columns, rows, empty, onRowClick, keyField = 'id' }) {
  if (!rows?.length) return empty ?? null
  return (
    <div className="overflow-x-auto rounded-xl border border-ink-700">
      <table className="w-full min-w-[640px] text-right">
        <thead>
          <tr className="border-b border-ink-700 bg-ink-850/80">
            {columns.map((c) => (
              <th
                key={c.key}
                className="whitespace-nowrap px-4 py-3.5 text-[12px] font-bold text-slate-400"
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row[keyField]}
              onClick={() => onRowClick?.(row)}
              className={cn(
                'border-b border-ink-800/80 text-sm transition last:border-0',
                onRowClick && 'cursor-pointer hover:bg-ink-800/60',
              )}
            >
              {columns.map((c) => (
                <td key={c.key} className="px-4 py-3.5 align-middle text-slate-300">
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════ Toaster ═══ */

const TOAST_STYLE = {
  success: { icon: Check, cls: 'border-lime-glow/40 text-lime-glow', bg: 'bg-lime-glow/10' },
  error: { icon: XCircle, cls: 'border-rose-glow/40 text-rose-glow', bg: 'bg-rose-glow/10' },
  warn: { icon: AlertTriangle, cls: 'border-amber-glow/40 text-amber-glow', bg: 'bg-amber-glow/10' },
  info: { icon: Info, cls: 'border-neon-500/40 text-neon-400', bg: 'bg-neon-500/10' },
}

export function Toaster() {
  const { toasts, dismiss } = useToast()
  return createPortal(
    <div className="pointer-events-none fixed bottom-5 left-5 z-200 flex w-[min(22rem,calc(100vw-2.5rem))] flex-col gap-2.5">
      {toasts.map((t) => {
        const s = TOAST_STYLE[t.type] ?? TOAST_STYLE.info
        const Icon = s.icon
        return (
          <div
            key={t.id}
            className={cn(
              'glass pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-panel',
              s.cls,
            )}
            style={{ animation: 'float .3s ease-out' }}
          >
            <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg', s.bg)}>
              <Icon className="size-4" />
            </span>
            <div
              className={cn('flex-1 pt-0.5', t.onClick && 'cursor-pointer')}
              onClick={
                t.onClick
                  ? () => {
                      t.onClick()
                      dismiss(t.id)
                    }
                  : undefined
              }
            >
              <p className="text-[13px] font-bold">{t.title}</p>
              {t.message && <p className="mt-1 text-xs leading-5 text-slate-300">{t.message}</p>}
              {t.onClick && <p className="mt-1.5 text-[11px] font-semibold text-neon-400">مشاهده ←</p>}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="text-slate-500 transition hover:text-slate-200"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )
      })}
    </div>,
    document.body,
  )
}

/* ═══════════════════════════════════════════════════════════ Pagination ═══ */

export function Pagination({ meta, onPage }) {
  if (!meta || meta.last_page <= 1) return null
  const pages = Array.from({ length: meta.last_page }, (_, i) => i + 1)
  return (
    <div className="mt-8 flex items-center justify-center gap-1.5">
      <Button
        size="sm"
        variant="secondary"
        disabled={meta.current_page === 1}
        onClick={() => onPage(meta.current_page - 1)}
      >
        قبلی
      </Button>
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onPage(p)}
          className={cn(
            'size-9 rounded-lg text-sm font-semibold transition',
            p === meta.current_page
              ? 'bg-neon-500/15 text-neon-400 shadow-[inset_0_0_0_1px_rgba(34,225,255,.35)]'
              : 'text-slate-400 hover:bg-ink-700',
          )}
        >
          {p.toLocaleString('fa-IR')}
        </button>
      ))}
      <Button
        size="sm"
        variant="secondary"
        disabled={meta.current_page === meta.last_page}
        onClick={() => onPage(meta.current_page + 1)}
      >
        بعدی
      </Button>
    </div>
  )
}

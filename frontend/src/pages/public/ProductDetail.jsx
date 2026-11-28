import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, Package, PackageCheck, PackageX, Phone, ShieldCheck, Truck } from 'lucide-react'
import { Badge, Button, Card, PageLoader, Rating } from '@/components/ui'
import { ProductCard } from '@/components/home/ProductCard'
import { useApi } from '@/hooks/useApi'
import { useSettings } from '@/hooks/useSettings'
import * as catalog from '@/services/catalogService'
import { cn, formatNumber, formatToman } from '@/lib/utils'
import NotFound from './NotFound'
import { FetchError, isMissing } from '@/components/ui/FetchError'

export default function ProductDetail() {
  const { slug } = useParams()
  const { settings } = useSettings()
  const { data: p, loading, error } = useApi(() => catalog.getProduct(slug), [slug])
  const [active, setActive] = useState(0)

  if (loading) return <PageLoader label="در حال بارگذاری محصول…" />
  // ۴۰۴/۴۰۳ یعنی واقعاً وجود ندارد؛ خطای شبکه یا timeout فقط یعنی الان نشد
  if (error && isMissing(error)) return <NotFound />
  if (error) return <FetchError error={error} onRetry={() => window.location.reload()} />
  if (!p) return <NotFound />

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* مسیر راهنما */}
      <nav className="mb-8 flex items-center gap-1.5 text-[12px] text-slate-500">
        <Link to="/" className="transition hover:text-neon-400">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" />
        <Link to="/shop" className="transition hover:text-neon-400">
          فروشگاه
        </Link>
        <ChevronLeft className="size-3.5" />
        <Link to={`/shop?category=${p.category?.id}`} className="transition hover:text-neon-400">
          {p.category?.name}
        </Link>
        <ChevronLeft className="size-3.5" />
        <span className="truncate text-slate-400">{p.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* ── گالری ── */}
        <div>
          <div className="panel relative aspect-square overflow-hidden p-0">
            <img
              src={p.images?.[active]}
              alt={p.name}
              className="size-full object-cover transition-all duration-500"
            />
            {p.discount_percent > 0 && (
              <Badge tone="rose" className="absolute right-4 top-4 shadow-lg">
                {formatNumber(p.discount_percent)}٪ تخفیف
              </Badge>
            )}
          </div>

          {p.images?.length > 1 && (
            <div className="mt-3 flex gap-3">
              {p.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  className={cn(
                    'size-20 overflow-hidden rounded-xl border-2 transition',
                    i === active
                      ? 'border-neon-500 shadow-[0_0_20px_-6px_rgba(34,225,255,.9)]'
                      : 'border-ink-700 opacity-60 hover:opacity-100',
                  )}
                >
                  <img src={img} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── اطلاعات ── */}
        <div>
          {p.brand && (
            <Badge tone="electric" className="mb-3">
              {p.brand}
            </Badge>
          )}
          <h1 className="text-2xl font-black leading-relaxed text-slate-50">{p.name}</h1>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Rating value={p.rating} size="md" />
            <span className="text-[12px] text-slate-500">
              {formatNumber(p.sold)} فروش موفق
            </span>
            {p.in_stock ? (
              <Badge tone="lime">
                <PackageCheck className="size-3" />
                موجود در انبار ({formatNumber(p.stock)} عدد)
              </Badge>
            ) : (
              <Badge tone="rose">
                <PackageX className="size-3" />
                ناموجود
              </Badge>
            )}
          </div>

          <p className="mt-6 text-[14px] leading-8 text-slate-400">{p.description}</p>

          {/* قیمت */}
          <Card className="mt-7">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[12px] text-slate-500">قیمت</p>
                {p.discount_price ? (
                  <div className="mt-1.5 flex items-baseline gap-3">
                    <span className="text-2xl font-black text-neon-400">
                      {formatNumber(p.discount_price)}
                      <span className="mr-1.5 text-xs font-medium text-slate-500">تومان</span>
                    </span>
                    <span className="text-sm text-slate-600 line-through">
                      {formatNumber(p.price)}
                    </span>
                  </div>
                ) : (
                  <p className="mt-1.5 text-2xl font-black text-slate-100">
                    {formatNumber(p.price)}
                    <span className="mr-1.5 text-xs font-medium text-slate-500">تومان</span>
                  </p>
                )}
              </div>

              {p.discount_price && (
                <span className="rounded-xl bg-rose-glow/12 px-3 py-2 text-center">
                  <span className="block text-[10px] text-rose-glow/80">سود شما</span>
                  <span className="block text-sm font-black text-rose-glow">
                    {formatToman(p.price - p.discount_price)}
                  </span>
                </span>
              )}
            </div>

            {/* در این فاز فروشگاه فقط کاتالوگ است — خرید تلفنی */}
            <div className="mt-6 flex flex-wrap gap-3">
              <Button href={`tel:${settings?.phone ?? ""}`} size="lg" disabled={!p.in_stock} className="flex-1">
                <Phone className="size-4.5" />
                {p.in_stock ? 'استعلام و سفارش تلفنی' : 'فعلاً ناموجود'}
              </Button>
              <Button to="/contact" variant="secondary" size="lg">
                مشاوره خرید
              </Button>
            </div>
            <p className="mt-3 text-center text-[11px] text-slate-600">
              برای ثبت سفارش با پشتیبانی تماس بگیرید — پرداخت آنلاین محصولات به‌زودی
            </p>
          </Card>

          {/* تضمین‌ها */}
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[
              { Icon: ShieldCheck, t: 'اصالت کالا', s: 'ضمانت اصل بودن' },
              { Icon: Truck, t: 'ارسال سریع', s: 'تهران: همان روز' },
              { Icon: Package, t: 'بازگشت کالا', s: 'تا ۷ روز' },
            ].map(({ Icon, t, s }) => (
              <div
                key={t}
                className="rounded-xl border border-ink-700 bg-ink-850/50 p-3.5 text-center"
              >
                <Icon className="mx-auto size-5 text-neon-500/80" />
                <p className="mt-2 text-[12px] font-bold text-slate-200">{t}</p>
                <p className="mt-0.5 text-[10px] text-slate-500">{s}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── مشخصات فنی ── */}
      {Object.keys(p.specs ?? {}).length > 0 && (
        <Card className="mt-12">
          <h2 className="mb-5 text-base font-bold text-slate-100">مشخصات فنی</h2>
          <div className="grid gap-x-8 gap-y-0 sm:grid-cols-2">
            {Object.entries(p.specs).map(([k, v]) => (
              <div
                key={k}
                className="flex items-center justify-between border-b border-ink-800 py-3.5 last:border-0"
              >
                <span className="text-[13px] text-slate-500">{k}</span>
                <span className="text-[13px] font-semibold text-slate-200">{v}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── محصولات مرتبط ── */}
      {p.related?.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-6 text-xl font-black text-slate-100">محصولات مشابه</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {p.related.map((r) => (
              <ProductCard key={r.id} product={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

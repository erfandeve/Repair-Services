import { Link } from 'react-router-dom'
import { PackageX } from 'lucide-react'
import { Badge, Rating } from '@/components/ui'
import { cn, formatNumber } from '@/lib/utils'

/** کارت محصول — هم در اسلایدر صفحه اصلی و هم در گرید فروشگاه استفاده می‌شود */
export function ProductCard({ product, className }) {
  const p = product
  return (
    <Link
      to={`/shop/${p.slug}`}
      className={cn(
        'panel group flex flex-col overflow-hidden p-0 transition-all duration-300',
        'hover:-translate-y-1 hover:border-neon-500/40 hover:shadow-[0_20px_60px_-30px_rgba(34,225,255,.6)]',
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-ink-850">
        <img
          src={p.images?.[0]}
          alt={p.name}
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 to-transparent" />

        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          {p.discount_percent > 0 && (
            <Badge tone="rose" className="shadow-lg">
              {formatNumber(p.discount_percent)}٪ تخفیف
            </Badge>
          )}
          {!p.in_stock && (
            <Badge tone="slate" className="shadow-lg">
              <PackageX className="size-3" />
              ناموجود
            </Badge>
          )}
        </div>

        {p.brand && (
          <span className="absolute bottom-3 right-3 rounded-lg bg-ink-950/70 px-2 py-1 text-[10px] font-bold text-slate-300 backdrop-blur-sm">
            {p.brand}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 min-h-[2.8rem] text-[13.5px] font-bold leading-6 text-slate-100 transition group-hover:text-neon-400">
          {p.name}
        </h3>

        <div className="mt-2.5 flex items-center justify-between">
          <Rating value={p.rating} showValue={false} />
          <span className="text-[11px] text-slate-500">
            {formatNumber(p.sold)} فروش
          </span>
        </div>

        <div className="mt-auto pt-4">
          {p.discount_price ? (
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-slate-600 line-through">{formatNumber(p.price)}</span>
              <span className="text-[15px] font-black text-neon-400">
                {formatNumber(p.discount_price)}
                <span className="mr-1 text-[11px] font-medium text-slate-500">تومان</span>
              </span>
            </div>
          ) : (
            <div className="text-left text-[15px] font-black text-slate-100">
              {formatNumber(p.price)}
              <span className="mr-1 text-[11px] font-medium text-slate-500">تومان</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}

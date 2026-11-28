import { useRef } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProductCard } from './ProductCard'
import { Skeleton } from '@/components/ui'

/** اسلایدر افقی محصولات ویژه — با اسکرول لمسی روی موبایل */
export function ProductSlider({ products, loading, title, subtitle, viewAllHref = '/shop' }) {
  const ref = useRef(null)

  const scrollBy = (dir) => {
    const el = ref.current
    if (!el) return
    // در RTL جهت اسکرول معکوس است
    el.scrollBy({ left: dir * (el.clientWidth * 0.8), behavior: 'smooth' })
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-100 sm:text-[28px]">{title}</h2>
          {subtitle && <p className="mt-2 text-sm text-slate-400">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={viewAllHref}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold text-neon-400 transition hover:bg-neon-500/10"
          >
            مشاهده همه
            <ArrowLeft className="size-4" />
          </Link>
          <div className="hidden gap-1.5 sm:flex">
            <button
              onClick={() => scrollBy(1)}
              aria-label="قبلی"
              className="grid size-9 place-items-center rounded-lg border border-ink-600 text-slate-400 transition hover:border-neon-500/50 hover:text-neon-400"
            >
              <ChevronRight className="size-4" />
            </button>
            <button
              onClick={() => scrollBy(-1)}
              aria-label="بعدی"
              className="grid size-9 place-items-center rounded-lg border border-ink-600 text-slate-400 transition hover:border-neon-500/50 hover:text-neon-400"
            >
              <ChevronLeft className="size-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={ref}
        className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-2"
      >
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-80 w-[15.5rem] shrink-0 snap-start sm:w-[17rem]" />
            ))
          : products?.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                className="w-[15.5rem] shrink-0 snap-start sm:w-[17rem]"
              />
            ))}
      </div>
    </section>
  )
}

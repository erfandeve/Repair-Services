import { useState } from 'react'
import { PackageSearch, SlidersHorizontal, X } from 'lucide-react'
import { Button, EmptyState, Pagination, SearchInput, Select, Skeleton, Switch } from '@/components/ui'
import { DomainIcon } from '@/components/ui/Icon'
import { PageHero } from '@/components/layout/PageHero'
import { Seo } from '@/components/Seo'
import { ROUTE_SEO } from '@/content/routeSeo'
import { ProductCard } from '@/components/home/ProductCard'
import { useApi } from '@/hooks/useApi'
import * as catalog from '@/services/catalogService'
import { cn, formatInputNumber, toEnglishDigits } from '@/lib/utils'

const SORTS = [
  { value: 'newest', label: 'جدیدترین' },
  { value: 'cheapest', label: 'ارزان‌ترین' },
  { value: 'expensive', label: 'گران‌ترین' },
  { value: 'popular', label: 'پرفروش‌ترین' },
  { value: 'rating', label: 'بیشترین امتیاز' },
]

export default function Shop() {
  const [filters, setFilters] = useState({
    q: '',
    category_id: '',
    sort: 'newest',
    min: '',
    max: '',
    in_stock: false,
    page: 1,
  })
  const [showFilters, setShowFilters] = useState(false)

  const { data: cats } = useApi(() => catalog.listProductCategories(), [])
  const { data: res, loading } = useApi(
    () => catalog.listProducts({ ...filters, per_page: 9 }),
    [filters.q, filters.category_id, filters.sort, filters.min, filters.max, filters.in_stock, filters.page],
  )

  // هر تغییر فیلتر، صفحه را به ۱ برمی‌گرداند
  const set = (patch) => setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }))
  const reset = () =>
    setFilters({ q: '', category_id: '', sort: 'newest', min: '', max: '', in_stock: false, page: 1 })

  const activeFilters =
    Number(Boolean(filters.q)) +
    Number(Boolean(filters.category_id)) +
    Number(Boolean(filters.min)) +
    Number(Boolean(filters.max)) +
    Number(filters.in_stock)

  return (
    <>
      <Seo {...ROUTE_SEO['/shop']}
      />

      <PageHero
        badge="فروشگاه"
        title="ابزار و قطعات تاسیساتی اصل"
        description="هرچه برای تعمیر و نگهداری لازم داری، با قیمت مستقیم از تامین‌کننده."
      />

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
          {/* ── فیلترها ── */}
          <aside
            className={cn(
              'panel h-fit p-5 lg:sticky lg:top-24 lg:block',
              showFilters ? 'block' : 'hidden',
            )}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                <SlidersHorizontal className="size-4 text-neon-400" />
                فیلترها
              </h2>
              {activeFilters > 0 && (
                <button
                  onClick={reset}
                  className="flex items-center gap-1 text-[11px] text-rose-glow hover:underline"
                >
                  <X className="size-3" />
                  حذف همه
                </button>
              )}
            </div>

            <div className="space-y-5">
              <div>
                <p className="mb-2.5 text-[12px] font-semibold text-slate-400">دسته‌بندی</p>
                <div className="space-y-1">
                  <button
                    onClick={() => set({ category_id: '' })}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition',
                      !filters.category_id
                        ? 'bg-neon-500/10 font-bold text-neon-400'
                        : 'text-slate-400 hover:bg-ink-700/60',
                    )}
                  >
                    همه محصولات
                  </button>
                  {cats?.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => set({ category_id: c.id })}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition',
                        Number(filters.category_id) === c.id
                          ? 'bg-neon-500/10 font-bold text-neon-400'
                          : 'text-slate-400 hover:bg-ink-700/60',
                      )}
                    >
                      <DomainIcon name={c.icon} className="size-4" />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-ink-700/70 pt-5">
                <p className="mb-2.5 text-[12px] font-semibold text-slate-400">بازه قیمت (تومان)</p>
                <div className="flex items-center gap-2">
                  <input
                    inputMode="numeric"
                    placeholder="از"
                    value={formatInputNumber(filters.min)}
                    onChange={(e) =>
                      set({ min: toEnglishDigits(e.target.value).replace(/\D/g, '') })
                    }
                    className="h-10 w-full rounded-lg border border-ink-600 bg-ink-850 px-3 text-[13px] text-slate-100 outline-none focus:border-neon-500/60"
                  />
                  <span className="text-slate-600">—</span>
                  <input
                    inputMode="numeric"
                    placeholder="تا"
                    value={formatInputNumber(filters.max)}
                    onChange={(e) =>
                      set({ max: toEnglishDigits(e.target.value).replace(/\D/g, '') })
                    }
                    className="h-10 w-full rounded-lg border border-ink-600 bg-ink-850 px-3 text-[13px] text-slate-100 outline-none focus:border-neon-500/60"
                  />
                </div>
              </div>

              <div className="border-t border-ink-700/70 pt-5">
                <Switch
                  checked={filters.in_stock}
                  onChange={(v) => set({ in_stock: v })}
                  label="فقط کالاهای موجود"
                />
              </div>
            </div>
          </aside>

          {/* ── لیست ── */}
          <div>
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <SearchInput
                value={filters.q}
                onChange={(q) => set({ q })}
                placeholder="نام محصول یا برند…"
                className="min-w-[12rem] flex-1"
              />
              <Select
                value={filters.sort}
                onChange={(e) => set({ sort: e.target.value })}
                options={SORTS}
                className="w-44"
              />
              <Button
                variant="secondary"
                className="lg:hidden"
                onClick={() => setShowFilters((v) => !v)}
              >
                <SlidersHorizontal className="size-4" />
                فیلتر
                {activeFilters > 0 && (
                  <span className="grid size-5 place-items-center rounded-full bg-neon-500 text-[10px] font-black text-ink-950">
                    {activeFilters}
                  </span>
                )}
              </Button>
            </div>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-80" />
                ))}
              </div>
            ) : res?.data?.length ? (
              <>
                <p className="mb-4 text-[12px] text-slate-500">
                  {res.meta.total.toLocaleString('fa-IR')} محصول یافت شد
                </p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {res.data.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
                <Pagination meta={res.meta} onPage={(page) => setFilters((f) => ({ ...f, page }))} />
              </>
            ) : (
              <EmptyState
                icon={PackageSearch}
                title="محصولی پیدا نشد"
                description="فیلترها را تغییر بده یا عبارت دیگری جستجو کن."
                action={
                  <Button variant="outline" onClick={reset}>
                    حذف فیلترها
                  </Button>
                }
              />
            )}
          </div>
        </div>
      </section>
    </>
  )
}

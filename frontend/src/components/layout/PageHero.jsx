import { Badge } from '@/components/ui'

/** هدر یکسان صفحات داخلی سایت عمومی */
export function PageHero({ badge, title, description, children }) {
  return (
    <section className="relative overflow-hidden border-b border-ink-800/80">
      <div className="pointer-events-none absolute -top-32 left-1/3 size-[28rem] rounded-full bg-electric-500/10 blur-[120px]" />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
        {badge && (
          <Badge tone="neon" className="mb-4">
            {badge}
          </Badge>
        )}
        <h1 className="max-w-2xl text-3xl font-black leading-tight text-slate-50 sm:text-[2.25rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-2xl text-[14px] leading-8 text-slate-400">{description}</p>
        )}
        {children}
      </div>
    </section>
  )
}

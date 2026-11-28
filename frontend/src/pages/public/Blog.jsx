import { Link } from 'react-router-dom'
import { ArrowLeft, BookOpen, Clock } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { PageHero } from '@/components/layout/PageHero'
import { Seo, breadcrumbJsonLd } from '@/components/Seo'
import { ROUTE_SEO } from '@/content/routeSeo'
import { ARTICLES } from '@/content/articles'
import { coverSrc } from '@/content/articles'
import { formatDate, formatNumber } from '@/lib/utils'

/** مجله‌ی اوستاپ — فهرست مقالات آموزشی و سئوشده */
export default function Blog() {
  return (
    <>
      <Seo {...ROUTE_SEO['/blog']}
        jsonLd={[
          breadcrumbJsonLd([
            { name: 'خانه', url: '/' },
            { name: 'مجله', url: '/blog' },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            itemListElement: ARTICLES.map((a, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: `${window.location.origin}/blog/${a.slug}`,
              name: a.title,
            })),
          },
        ]}
      />

      <PageHero
        badge="مجله اوستاپ"
        title="آموزش و راهنمای تعمیرات آنلاین"
        description="هرچه لازم است درباره‌ی تعمیر آنلاین تاسیسات ساختمان بدانید — از رفع گرفتگی لوله تا نصب و نگهداری آبگرمکن، به زبان ساده و کاربردی."
      />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {ARTICLES.map((a) => (
            <article key={a.slug}>
              <Link to={`/blog/${a.slug}`}>
                <Card hover className="flex h-full flex-col overflow-hidden p-0">
                  <img
                    src={coverSrc(a, { w: 800, h: 450 })}
                    alt={a.title}
                    loading="lazy"
                    className="aspect-[16/9] w-full object-cover"
                  />
                  <div className="flex flex-1 flex-col p-5">
                    <Badge tone="neon" className="w-fit">
                      {a.category}
                    </Badge>
                    <h2 className="mt-3 text-[15px] font-bold leading-7 text-slate-100">{a.title}</h2>
                    <p className="mt-2.5 line-clamp-3 text-[12.5px] leading-6 text-slate-400">
                      {a.excerpt}
                    </p>
                    <div className="mt-auto flex items-center justify-between border-t border-ink-700/70 pt-4 text-[11px] text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <Clock className="size-3.5" />
                        {formatNumber(a.read_minutes)} دقیقه مطالعه
                      </span>
                      <span>{formatDate(a.published_at)}</span>
                    </div>
                    <span className="mt-3 flex items-center gap-1 text-[12px] font-bold text-neon-400">
                      خواندن مقاله
                      <ArrowLeft className="size-3.5" />
                    </span>
                  </div>
                </Card>
              </Link>
            </article>
          ))}
        </div>

        <Card className="mt-10 flex flex-wrap items-center gap-4">
          <span className="grid size-11 place-items-center rounded-xl border border-neon-500/25 bg-neon-500/10 text-neon-400">
            <BookOpen className="size-5" />
          </span>
          <p className="min-w-[14rem] flex-1 text-[13px] leading-7 text-slate-400">
            مشکلی دارید که در مقالات نیست؟ درخواست خود را ثبت کنید تا نزدیک‌ترین استادکار تاییدشده
            آن را بپذیرد. ثبت درخواست رایگان است.
          </p>
          <Link
            to="/panel/requests/new"
            className="rounded-xl bg-gradient-to-l from-electric-500 to-neon-500 px-5 py-2.5 text-[13px] font-bold text-ink-950"
          >
            ثبت درخواست تعمیر
          </Link>
        </Card>
      </section>
    </>
  )
}

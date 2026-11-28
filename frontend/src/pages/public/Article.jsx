import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, Clock, Lightbulb, Quote } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { Seo, articleJsonLd, breadcrumbJsonLd, faqJsonLd } from '@/components/Seo'
import { getArticle, relatedArticles } from '@/content/articles'
import { coverSrc } from '@/content/articles'
import { formatDate, formatNumber } from '@/lib/utils'
import NotFound from './NotFound'

/** رندر یک بلوک محتوا از ساختار مقاله */
function Block({ block }) {
  switch (block.type) {
    case 'h2':
      return (
        <h2 className="mt-10 scroll-mt-24 text-xl font-black text-slate-50" id={slugify(block.text)}>
          {block.text}
        </h2>
      )
    case 'h3':
      return <h3 className="mt-7 text-[16px] font-bold text-neon-400">{block.text}</h3>
    case 'p':
      return <p className="mt-4 text-[14.5px] leading-9 text-slate-300">{block.text}</p>
    case 'list':
      return (
        <ul className="mt-4 space-y-2.5">
          {block.items.map((it, i) => (
            <li key={i} className="flex gap-3 text-[14px] leading-8 text-slate-300">
              <span className="mt-3 size-1.5 shrink-0 rounded-full bg-neon-500" />
              {it}
            </li>
          ))}
        </ul>
      )
    case 'tip':
      return (
        <div className="mt-6 rounded-2xl border border-amber-glow/30 bg-amber-glow/[.07] p-5">
          <p className="flex items-center gap-2 text-[13.5px] font-bold text-amber-glow">
            <Lightbulb className="size-4.5" />
            {block.title}
          </p>
          <p className="mt-2.5 text-[13.5px] leading-8 text-slate-300">{block.text}</p>
        </div>
      )
    case 'quote':
      return (
        <blockquote className="mt-6 flex gap-3 rounded-2xl border-r-4 border-neon-500/60 bg-ink-850/60 p-5">
          <Quote className="size-6 shrink-0 text-ink-600" />
          <p className="text-[14px] font-semibold leading-8 text-slate-200">{block.text}</p>
        </blockquote>
      )
    case 'table':
      return (
        <figure className="mt-6">
          <div className="overflow-x-auto rounded-xl border border-ink-700">
            <table className="w-full min-w-[34rem] text-right">
              <thead>
                <tr className="border-b border-ink-700 bg-ink-850/80">
                  {block.head.map((h) => (
                    <th key={h} className="px-4 py-3 text-[12.5px] font-bold text-slate-300">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, i) => (
                  <tr key={i} className="border-b border-ink-800/80 last:border-0">
                    {row.map((cell, j) => (
                      <td
                        key={j}
                        className={`px-4 py-3 text-[13px] leading-7 ${j === 0 ? 'font-semibold text-slate-200' : 'text-slate-400'}`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption && (
            <figcaption className="mt-2 text-center text-[11.5px] text-slate-500">
              {block.caption}
            </figcaption>
          )}
        </figure>
      )
    default:
      return null
  }
}

const slugify = (t) => t.replace(/\s+/g, '-').slice(0, 40)

export default function Article() {
  const { slug } = useParams()
  const article = getArticle(slug)
  if (!article) return <NotFound />

  const related = relatedArticles(slug)
  const headings = article.body.filter((b) => b.type === 'h2')

  return (
    <>
      <Seo
        title={article.title}
        description={article.excerpt}
        keywords={article.keywords}
        type="article"
        jsonLd={[
          articleJsonLd(article),
          faqJsonLd(article.faqs),
          breadcrumbJsonLd([
            { name: 'خانه', url: '/' },
            { name: 'مجله', url: '/blog' },
            { name: article.title, url: `/blog/${article.slug}` },
          ]),
        ]}
      />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <nav className="mb-6 flex items-center gap-1.5 text-[12px] text-slate-500">
          <Link to="/" className="transition hover:text-neon-400">
            خانه
          </Link>
          <ChevronLeft className="size-3.5" />
          <Link to="/blog" className="transition hover:text-neon-400">
            مجله
          </Link>
          <ChevronLeft className="size-3.5" />
          <span className="truncate text-slate-400">{article.category}</span>
        </nav>

        <article>
          <header>
            <Badge tone="neon">{article.category}</Badge>
            <h1 className="mt-4 text-2xl font-black leading-[1.6] text-slate-50 sm:text-[28px]">
              {article.title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <Clock className="size-3.5" />
                {formatNumber(article.read_minutes)} دقیقه مطالعه
              </span>
              <time dateTime={article.published_at}>{formatDate(article.published_at)}</time>
              <span>نویسنده: تیم اوستاپ</span>
            </div>
            <p className="mt-5 rounded-2xl border border-ink-700 bg-ink-850/50 p-5 text-[14px] leading-8 text-slate-300">
              {article.excerpt}
            </p>
            <img
              src={coverSrc(article)}
              alt={article.title}
              width={1200}
              height={600}
              className="mt-6 aspect-[2/1] w-full rounded-2xl border border-ink-700 object-cover"
            />
          </header>

          {/* فهرست مطالب — هم برای کاربر مفید است هم برای سئو */}
          <nav className="mt-8 rounded-2xl border border-ink-700 bg-ink-850/40 p-5">
            <p className="mb-3 text-[13px] font-bold text-slate-200">فهرست مطالب</p>
            <ol className="space-y-2">
              {headings.map((h, i) => (
                <li key={i}>
                  <a
                    href={`#${slugify(h.text)}`}
                    className="flex gap-2 text-[13px] leading-7 text-slate-400 transition hover:text-neon-400"
                  >
                    <span className="text-slate-600">{formatNumber(i + 1)}.</span>
                    {h.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="mt-2">
            {article.body.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </div>

          {/* پرسش‌های متداول — با FAQ schema در نتایج گوگل نمایش داده می‌شود */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-slate-50">پرسش‌های متداول</h2>
            <div className="mt-5 space-y-3">
              {article.faqs.map((f) => (
                <details key={f.q} className="panel group cursor-pointer p-5">
                  <summary className="list-none text-[14px] font-bold text-slate-200 marker:hidden">
                    {f.q}
                  </summary>
                  <p className="mt-4 border-t border-ink-700/70 pt-4 text-[13.5px] leading-8 text-slate-400">
                    {f.a}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </article>

        {/* فراخوان */}
        <Card className="mt-12 text-center">
          <h2 className="text-lg font-black text-slate-50">
            همین مشکل را دارید؟ استادکار آنلاین بگیرید
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[13.5px] leading-8 text-slate-400">
            درخواستت را در اوستاپ ثبت کن؛ نزدیک‌ترین استادکار تاییدشده آن را می‌پذیرد، قیمت پیش از
            شروع کار مشخص است و پرداخت تا تحویل کار نزد ما امانت می‌ماند.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button to="/panel/requests/new" size="lg">
              ثبت درخواست تعمیر
              <ArrowLeft className="size-4.5" />
            </Button>
            <Button to="/services" variant="secondary" size="lg">
              مشاهده خدمات
            </Button>
          </div>
        </Card>

        {/* مقالات مرتبط — لینک داخلی برای سئو */}
        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-5 text-lg font-black text-slate-100">مقالات مرتبط</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {related.map((a) => (
                <Link key={a.slug} to={`/blog/${a.slug}`}>
                  <Card hover className="h-full">
                    <Badge tone="slate">{a.category}</Badge>
                    <h3 className="mt-3 text-[14px] font-bold leading-7 text-slate-100">{a.title}</h3>
                    <p className="mt-2 line-clamp-2 text-[12.5px] leading-6 text-slate-400">
                      {a.excerpt}
                    </p>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}

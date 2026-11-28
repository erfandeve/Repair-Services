import { Home, Unplug } from 'lucide-react'
import { Button } from '@/components/ui'

export default function NotFound() {
  return (
    <section className="mx-auto grid min-h-[60vh] max-w-lg place-items-center px-4 text-center">
      <div>
        <span className="mx-auto grid size-20 place-items-center rounded-3xl border border-rose-glow/25 bg-rose-glow/8 text-rose-glow">
          <Unplug className="size-9" />
        </span>
        <h1 className="mt-8 text-5xl font-black text-gradient">۴۰۴</h1>
        <h2 className="mt-4 text-lg font-bold text-slate-200">این صفحه قطع است!</h2>
        <p className="mt-3 text-[13.5px] leading-7 text-slate-400">
          صفحه‌ای که دنبالش بودی وجود ندارد یا جابه‌جا شده. بیا برگردیم سر خط اصلی.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button to="/">
            <Home className="size-4" />
            صفحه اصلی
          </Button>
          <Button to="/services" variant="secondary">
            مشاهده خدمات
          </Button>
        </div>
      </div>
    </section>
  )
}

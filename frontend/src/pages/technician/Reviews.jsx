import { Quote, Star } from 'lucide-react'
import { Card, EmptyState, PageLoader, Rating } from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { useAuth } from '@/store/authStore'
import { useApi } from '@/hooks/useApi'
import * as technicianService from '@/services/technicianService'
import * as reviewService from '@/services/reviewService'
import { formatDate } from '@/lib/utils'

export default function TechnicianReviews() {
  const { user } = useAuth()
  const techId = user.technician?.id
  const { data: profile } = useApi(() => technicianService.getProfile(user.id), [user.id])
  const { data: reviews, loading } = useApi(
    () => reviewService.listTechnicianReviews(techId),
    [techId],
    { enabled: Boolean(techId) },
  )

  if (loading) return <PageLoader />

  return (
    <>
      <PanelHeader title="نظرات مشتریان" description="بازخورد مشتریان روی رتبه‌ی تو اثر مستقیم دارد." />

      <Card className="mb-6 flex flex-wrap items-center gap-6">
        <div className="text-center">
          <p className="text-4xl font-black text-gradient">
            {(profile?.rating || 0).toLocaleString('fa-IR')}
          </p>
          <div className="mt-2">
            <Rating value={profile?.rating || 0} showValue={false} size="md" />
          </div>
          <p className="mt-1.5 text-[11.5px] text-slate-500">
            از {(profile?.reviews_count || 0).toLocaleString('fa-IR')} نظر
          </p>
        </div>
        <div className="h-16 w-px bg-ink-700" />
        <div>
          <p className="text-[13px] text-slate-400">
            {profile?.jobs_done?.toLocaleString('fa-IR')} کار موفق انجام داده‌ای.
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            برای حفظ رتبه، کیفیت و نظم را حفظ کن.
          </p>
        </div>
      </Card>

      {reviews?.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((rv) => (
            <Card key={rv.id} className="relative">
              <Quote className="absolute left-5 top-5 size-7 text-ink-700" />
              <div className="flex items-center gap-3">
                <img
                  src={rv.customer?.avatar}
                  alt=""
                  className="size-10 rounded-xl border border-ink-600"
                />
                <div>
                  <p className="text-[13px] font-bold text-slate-200">{rv.customer?.name}</p>
                  <p className="text-[10.5px] text-slate-500">{formatDate(rv.created_at)}</p>
                </div>
              </div>
              <div className="mt-3 flex gap-0.5">
                {Array.from({ length: rv.rating }).map((_, i) => (
                  <Star key={i} className="size-4 fill-amber-glow text-amber-glow" />
                ))}
              </div>
              <p className="mt-3 text-[13px] leading-7 text-slate-300">«{rv.comment}»</p>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState icon={Star} title="هنوز نظری ثبت نشده" description="پس از تکمیل و تسویه‌ی کارها، نظرات مشتریان اینجا نمایش داده می‌شود." />
      )}
    </>
  )
}

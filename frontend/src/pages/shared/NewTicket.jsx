import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Send } from 'lucide-react'
import { Button, Card, Input, Select, Textarea } from '@/components/ui'
import { PanelHeader } from '@/components/layout/PanelLayout'
import { useAuth } from '@/store/authStore'
import { useAction } from '@/hooks/useApi'
import * as ticketService from '@/services/ticketService'
import { toast } from '@/store/toastStore'

const schema = z.object({
  subject: z.string().min(5, 'موضوع حداقل ۵ کاراکتر باشد.'),
  department: z.string().min(1, 'دپارتمان را انتخاب کن.'),
  priority: z.string().min(1, 'اولویت را انتخاب کن.'),
  body: z.string().min(15, 'شرح مشکل حداقل ۱۵ کاراکتر باشد.'),
})

const DEPARTMENTS = [
  { value: 'فنی', label: 'پشتیبانی فنی' },
  { value: 'مالی', label: 'مالی و پرداخت' },
  { value: 'درخواست‌ها', label: 'درخواست‌های تعمیر' },
  { value: 'عمومی', label: 'عمومی' },
]

const PRIORITIES = [
  { value: 'low', label: 'کم' },
  { value: 'normal', label: 'عادی' },
  { value: 'high', label: 'زیاد' },
  { value: 'urgent', label: 'فوری' },
]

export default function NewTicket({ basePath = '/panel' }) {
  const [params] = useSearchParams()
  const requestId = params.get('request')
  const navigate = useNavigate()
  const { user } = useAuth()
  const { run, loading } = useAction(ticketService.createTicket)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      department: requestId ? 'درخواست‌ها' : 'فنی',
      priority: 'normal',
      subject: requestId ? `مشکل در درخواست #${requestId}` : '',
    },
  })

  const onSubmit = async (values) => {
    try {
      const ticket = await run(user.id, { ...values, request_id: requestId })
      toast.success('تیکت ثبت شد. پشتیبانی به‌زودی پاسخ می‌دهد.')
      navigate(`${basePath}/tickets/${ticket.id}`, { replace: true })
    } catch (err) {
      toast.error(err.message ?? 'ثبت تیکت ناموفق بود.')
    }
  }

  return (
    <>
      <PanelHeader
        title="تیکت جدید"
        description="مشکلت را دقیق توضیح بده تا سریع‌تر رسیدگی شود."
      />

      <Card className="max-w-2xl p-6 sm:p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Input
            label="موضوع"
            required
            placeholder="مثلاً: مبلغ پرداختی با فاکتور مطابقت ندارد"
            error={errors.subject?.message}
            {...register('subject')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="دپارتمان"
              required
              options={DEPARTMENTS}
              error={errors.department?.message}
              {...register('department')}
            />
            <Select
              label="اولویت"
              required
              options={PRIORITIES}
              error={errors.priority?.message}
              {...register('priority')}
            />
          </div>

          <Textarea
            label="شرح مشکل"
            required
            rows={7}
            placeholder="جزئیات مشکل، شماره درخواست، کد پیگیری پرداخت و هر چیزی که کمک می‌کند…"
            error={errors.body?.message}
            {...register('body')}
          />

          {requestId && (
            <p className="rounded-xl border border-ink-700 bg-ink-850/50 p-3.5 text-[12px] text-slate-400">
              این تیکت به درخواست #{Number(requestId).toLocaleString('fa-IR')} متصل می‌شود.
            </p>
          )}

          <Button type="submit" size="lg" loading={loading} className="w-full">
            <Send className="size-4.5" />
            ارسال تیکت
          </Button>
        </form>
      </Card>
    </>
  )
}

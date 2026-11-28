import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/store/authStore'
import { connectRealtime, disconnectRealtime, onLive } from '@/services/realtime'
import { syncPushSubscription } from '@/services/push'
import { useToast } from '@/store/toastStore'

/**
 * پلِ ریل‌تایم بین سرور و اپ:
 *   • با ورود کاربر به WebSocket وصل می‌شود و با خروج قطع
 *   • اعلانِ رسیده را به‌صورت toast قابل‌کلیک نشان می‌دهد
 *   • اگر وضعیت حساب خودِ کاربر عوض شد (مثلاً ادمین متخصص را تایید کرد)،
 *     کاربر را تازه می‌کند تا گاردِ مسیر او را همان لحظه به پنل ببرد
 *   • اگر اجازه‌ی نوتیف قبلاً داده شده، این دستگاه را به حساب فعلی وصل می‌کند
 */
export function LiveBridge() {
  const user = useAuth((s) => s.user)
  const refresh = useAuth((s) => s.refresh)
  const navigate = useNavigate()

  useEffect(() => {
    if (!user) {
      disconnectRealtime()
      return
    }
    connectRealtime(user)
    syncPushSubscription()
  }, [user?.id, user?.role]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!user) return
    return onLive((event) => {
      if (['technician', 'users'].includes(event.topic) || event.reconnect) {
        refresh()
      }

      const n = event.notification
      // وقتی تب در پس‌زمینه است، نوتیفِ سیستم‌عامل (Web Push) نمایش داده می‌شود
      if (!n || document.visibilityState !== 'visible') return
      useToast.getState().push({
        type: 'info',
        title: n.title,
        message: n.body,
        duration: 7000,
        onClick: n.link ? () => navigate(n.link) : undefined,
      })
    })
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}

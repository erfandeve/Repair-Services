import { useEffect, useRef, useState } from 'react'
import { Crosshair, MapPin } from 'lucide-react'
import { Button } from '@/components/ui'
import { DEFAULT_MAP_CENTER } from '@/lib/constants'
import { toast } from '@/store/toastStore'

/**
 * انتخاب موقعیت روی نقشه با Leaflet + کاشی‌های OpenStreetMap.
 *
 * Leaflet به‌صورت داینامیک import می‌شود تا وارد باندل اصلی نشود و اگر
 * کاربر آفلاین بود، بقیه‌ی فرم بدون خطا کار کند (فقط نقشه نمایش داده نمی‌شود).
 */
export function MapPicker({ value, onChange, height = 300 }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      try {
        const L = (await import('leaflet')).default
        await import('leaflet/dist/leaflet.css')
        if (cancelled || !containerRef.current || mapRef.current) return

        const start = value?.lat ? [value.lat, value.lng] : DEFAULT_MAP_CENTER

        const map = L.map(containerRef.current, {
          center: start,
          zoom: value?.lat ? 15 : 11,
          zoomControl: true,
          attributionControl: true,
        })

        /*
         * تایل‌ها از دامنه‌ی خودمان گرفته می‌شوند، نه مستقیم از OpenStreetMap.
         * tile.openstreetmap.org برای بسیاری از کاربران ایرانی در دسترس نیست و
         * نقشه خالی می‌ماند؛ nginx آن را پراکسی و کش می‌کند.
         * (بدون {s} چون پراکسی یک مسیر دارد.)
         */
        L.tileLayer('/tiles/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '© OpenStreetMap',
        }).addTo(map)

        // نشانگر نئونی سفارشی
        const icon = L.divIcon({
          className: '',
          html: `<div style="position:relative">
            <div style="width:18px;height:18px;border-radius:50%;background:#22e1ff;box-shadow:0 0 0 4px rgba(34,225,255,.25),0 0 18px rgba(34,225,255,.9)"></div>
          </div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        })

        const marker = L.marker(start, { draggable: true, icon }).addTo(map)
        marker.on('dragend', () => {
          const { lat, lng } = marker.getLatLng()
          onChange({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) })
        })

        map.on('click', (e) => {
          marker.setLatLng(e.latlng)
          onChange({
            lat: Number(e.latlng.lat.toFixed(6)),
            lng: Number(e.latlng.lng.toFixed(6)),
          })
        })

        mapRef.current = map
        markerRef.current = marker
        setReady(true)
        // نقشه در ابتدا داخل کانتینر مخفی است؛ بعد از mount اندازه را اصلاح می‌کنیم
        setTimeout(() => map.invalidateSize(), 200)
      } catch {
        if (!cancelled) setFailed(true)
      }
    })()

    return () => {
      cancelled = true
      mapRef.current?.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const locateMe = () => {
    if (!navigator.geolocation) return toast.error('مرورگر شما موقعیت‌یابی را پشتیبانی نمی‌کند.')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latlng = [pos.coords.latitude, pos.coords.longitude]
        mapRef.current?.setView(latlng, 16)
        markerRef.current?.setLatLng(latlng)
        onChange({ lat: Number(latlng[0].toFixed(6)), lng: Number(latlng[1].toFixed(6)) })
      },
      () => toast.error('دسترسی به موقعیت مکانی داده نشد.'),
    )
  }

  if (failed) {
    return (
      <div className="rounded-xl border border-dashed border-ink-600 bg-ink-850/50 p-6 text-center">
        <MapPin className="mx-auto size-6 text-slate-600" />
        <p className="mt-2 text-[12.5px] text-slate-500">
          نقشه بارگذاری نشد. آدرس متنی کافی است.
        </p>
      </div>
    )
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-ink-600">
      <div ref={containerRef} style={{ height }} className="w-full" />

      {ready && (
        <>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={locateMe}
            className="absolute bottom-3 right-3 z-[400]"
          >
            <Crosshair className="size-3.5" />
            موقعیت من
          </Button>

          {value?.lat && (
            <span
              dir="ltr"
              className="absolute left-3 top-3 z-[400] rounded-lg bg-ink-950/85 px-2.5 py-1.5 font-mono text-[10.5px] text-neon-400 backdrop-blur-sm"
            >
              {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
            </span>
          )}
        </>
      )}
    </div>
  )
}

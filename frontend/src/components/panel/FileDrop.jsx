import { useRef, useState } from 'react'
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from '@/store/toastStore'

/**
 * آپلود تصویر با پیش‌نمایش.
 *
 * در فاز mock فایل به base64 تبدیل و در localStorage ذخیره می‌شود.
 * در فاز بک‌اند فقط بدنه‌ی `readFile` جای خود را به یک `FormData` + POST
 * به `/api/uploads` می‌دهد و همان شکل `{name, data}` را با URL برمی‌گرداند.
 */

const MAX_SIZE = 2 * 1024 * 1024 // ۲ مگابایت

const readFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve({ name: file.name, size: file.size, data: reader.result })
    reader.onerror = reject
    reader.readAsDataURL(file)
  })

export function FileDrop({ files = [], onChange, max = 5, label }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const handleFiles = async (fileList) => {
    const incoming = Array.from(fileList)
    if (files.length + incoming.length > max) {
      toast.error(
        max === 1
          ? 'فقط یک تصویر می‌توانی آپلود کنی.'
          : `حداکثر ${max.toLocaleString('fa-IR')} فایل می‌توانی آپلود کنی.`,
      )
      return
    }

    const valid = []
    for (const f of incoming) {
      if (!f.type.startsWith('image/')) {
        toast.error(`«${f.name}» تصویر نیست.`)
        continue
      }
      if (f.size > MAX_SIZE) {
        toast.error(`«${f.name}» بزرگ‌تر از ۲ مگابایت است.`)
        continue
      }
      valid.push(f)
    }

    const read = await Promise.all(valid.map(readFile))
    onChange([...files, ...read])
  }

  return (
    <div>
      {label && <p className="mb-2.5 text-[13px] font-medium text-slate-300">{label}</p>}

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition',
          dragging
            ? 'border-neon-500 bg-neon-500/8'
            : 'border-ink-600 bg-ink-850/50 hover:border-neon-500/40 hover:bg-ink-800/50',
        )}
      >
        <UploadCloud
          className={cn('size-7 transition', dragging ? 'text-neon-400' : 'text-slate-600')}
        />
        <p className="mt-3 text-[13px] font-semibold text-slate-300">
          تصویر را بکش و رها کن، یا کلیک کن
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          {max === 1
            ? 'یک تصویر تا ۲ مگابایت'
            : `حداکثر ${max.toLocaleString('fa-IR')} تصویر — هرکدام تا ۲ مگابایت`}
        </p>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple={max > 1}
          hidden
          onChange={(e) => {
            handleFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {files.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {files.map((f, i) => (
            <div
              key={i}
              className="group relative aspect-square overflow-hidden rounded-xl border border-ink-600"
            >
              <img src={f.data ?? f.file} alt={f.name} className="size-full object-cover" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onChange(files.filter((_, idx) => idx !== i))
                }}
                className="absolute inset-0 grid place-items-center bg-ink-950/80 opacity-0 transition group-hover:opacity-100"
              >
                <Trash2 className="size-5 text-rose-glow" />
              </button>
            </div>
          ))}

          {files.length < max && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="grid aspect-square place-items-center rounded-xl border border-dashed border-ink-600 text-slate-600 transition hover:border-neon-500/50 hover:text-neon-400"
            >
              <ImagePlus className="size-5" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}

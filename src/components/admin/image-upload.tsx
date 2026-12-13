'use client'

import type { ReactNode } from 'react'
import { useRef, useState } from 'react'
import { ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react'
import { cn, isSafeImageUrl } from '@/lib/utils'

type Props = {
  label: string
  hint?: string
  value: string
  onChange: (url: string) => void
  className?: string
  previewClassName?: string
  compact?: boolean
  action?: ReactNode
}

export function ImageUpload({
  label,
  hint,
  value,
  onChange,
  className,
  previewClassName,
  compact = false,
  action
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)

  const upload = async (file: File) => {
    setError(null)
    if (!file.type.startsWith('image/')) {
      setError('Выберите изображение')
      return
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Максимальный размер — 6 МБ')
      return
    }
    setLoading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const response = await fetch('/api/admin/upload', { method: 'POST', body: form })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Не удалось загрузить файл')
        return
      }
      onChange(data.url)
    } catch {
      setError('Ошибка загрузки. Проверьте соединение.')
    } finally {
      setLoading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-slate-400">
            {label}
          </span>
          {action}
        </div>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400 transition hover:text-rose-300"
          >
            <Trash2 className="h-3 w-3" />
            удалить
          </button>
        )}
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click()
        }}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          const file = event.dataTransfer.files?.[0]
          if (file) void upload(file)
        }}
        className={cn(
          'group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden border border-dashed transition',
          compact ? 'h-24' : 'h-32',
          dragging
            ? 'border-cyan/60 bg-cyan/[0.06]'
            : 'border-white/15 bg-abyss hover:border-cyan/40 hover:bg-cyan/[0.03]'
        )}
      >
        {isSafeImageUrl(value) ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt=""
              className={cn('h-full w-full object-cover', previewClassName)}
            />
            <div className="absolute inset-0 flex items-center justify-center bg-void/60 opacity-0 transition group-hover:opacity-100">
              <span className="inline-flex items-center gap-2 border border-white/20 bg-void/80 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-white">
                <UploadCloud className="h-3.5 w-3.5" />
                заменить
              </span>
            </div>
          </>
        ) : (
          <div className="px-3 text-center">
            {loading ? (
              <Loader2 className="mx-auto h-5 w-5 animate-spin text-cyan" />
            ) : (
              <ImagePlus className="mx-auto h-5 w-5 text-slate-400 transition group-hover:text-cyan" />
            )}
            <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
              {loading ? 'загрузка…' : 'нажмите или перетащите'}
            </div>
            <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400">
              png · jpg · webp · до 6 мб
            </div>
          </div>
        )}
        {isSafeImageUrl(value) && loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-void/70">
            <Loader2 className="h-5 w-5 animate-spin text-cyan" />
          </div>
        )}
      </div>
      {hint && (
        <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
          {hint}
        </p>
      )}
      {error && (
        <p className="mt-1.5 text-xs text-rose-300" role="alert">
          {error}
        </p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void upload(file)
        }}
      />
    </div>
  )
}

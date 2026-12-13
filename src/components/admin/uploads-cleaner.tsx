'use client'

import { useState } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { AdminCard } from '@/components/admin/page-header'
import { fmtNumber } from '@/lib/utils'

type CleanupResult = {
  scanned: number
  referenced: number
  removed: number
  freedBytes: number
  skippedRecent: number
  failed: number
}

function fmtBytes(bytes: number) {
  if (bytes < 1024) return `${fmtNumber(bytes)} Б`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} КБ`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} МБ`
}

export function UploadsCleaner() {
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<CleanupResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const run = async () => {
    setRunning(true)
    setError(null)
    try {
      const response = await fetch('/api/admin/uploads/cleanup', { method: 'POST' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || !data.result) {
        setError(data.error || 'Не удалось очистить файлы')
        return
      }
      setResult(data.result as CleanupResult)
    } catch {
      setError('Сервер недоступен')
    } finally {
      setRunning(false)
    }
  }

  return (
    <AdminCard
      title="Обслуживание"
      description="Свободное место в папке загрузок"
      className="mt-5"
    >
      <div className="space-y-3 p-4 sm:p-5">
        <p className="max-w-3xl text-sm text-slate-400">
          Удаляет файлы из папки загрузок, на которые больше не ссылается ни одна команда,
          игрок, игра или настройка. Файлы, загруженные меньше часа назад, не трогает — чтобы
          не удалить картинку, которую только что прикрепили к форме.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void run()}
            disabled={running}
            className="btn-ghost"
          >
            {running ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            {running ? 'Очистка…' : 'Очистить неиспользуемые файлы'}
          </button>
          {result && (
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400">
              проверено {fmtNumber(result.scanned)} · занято ссылками {fmtNumber(result.referenced)}
            </span>
          )}
        </div>
        {result && (
          <div className="border border-cyan/20 bg-cyan/[0.05] px-3 py-2 text-sm text-cyan">
            {result.removed > 0
              ? `Удалено ${fmtNumber(result.removed)} файлов, освобождено ${fmtBytes(result.freedBytes)}.`
              : 'Неиспользуемых файлов не найдено.'}
            {result.skippedRecent > 0 &&
              ` Свежих файлов пропущено: ${fmtNumber(result.skippedRecent)}.`}
            {result.failed > 0 &&
              ` Не удалось удалить: ${fmtNumber(result.failed)}.`}
          </div>
        )}
        {error && (
          <p className="text-xs text-rose-300" role="alert">
            {error}
          </p>
        )}
      </div>
    </AdminCard>
  )
}

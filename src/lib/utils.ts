import { clsx, type ClassValue } from 'clsx'

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export function initials(name: string, max = 2) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, max)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export function fmtNumber(value: number) {
  return new Intl.NumberFormat('ru-RU').format(value)
}

export function fmtSigned(value: number) {
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${fmtNumber(Math.abs(value))}`
}

export function fmtDate(value: string | Date, withTime = false) {
  const date = typeof value === 'string' ? new Date(value) : value
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'short',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {})
  }).format(date)
}

export function fmtTime(value: string | Date) {
  const date = typeof value === 'string' ? new Date(value) : value
  return new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(date)
}

export function relativeTime(value: string | Date) {
  const date = typeof value === 'string' ? new Date(value) : value
  const diff = Date.now() - date.getTime()
  const sec = Math.round(diff / 1000)
  if (sec < 10) return 'только что'
  if (sec < 60) return `${sec} сек назад`
  const min = Math.round(sec / 60)
  if (min < 60) return `${min} мин назад`
  const hours = Math.round(min / 60)
  if (hours < 24) return `${hours} ч назад`
  return fmtDate(date, true)
}

export function plural(n: number, one: string, few: string, many: string) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few
  return many
}

export function isSafeImageUrl(url: string | null | undefined) {
  if (!url) return false
  return url.startsWith('/') || /^https?:\/\//i.test(url)
}

export function hexToRgba(hex: string, alpha: number) {
  const clean = hex.replace('#', '')
  const value = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const fallback = '22d3ee'
  const safe = /^[0-9a-f]{6}$/i.test(value) ? value : fallback
  const r = parseInt(safe.slice(0, 2), 16)
  const g = parseInt(safe.slice(2, 4), 16)
  const b = parseInt(safe.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function ordinal(n: number) {
  return String(n).padStart(2, '0')
}

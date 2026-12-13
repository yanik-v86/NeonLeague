import { cn } from '@/lib/utils'

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'relative inline-flex h-10 w-10 shrink-0 items-center justify-center',
        className
      )}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="brand-line" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#22d3ee" />
            <stop offset="1" stopColor="#e879f9" />
          </linearGradient>
        </defs>
        <path
          d="M24 3 42 13.5v21L24 45 6 34.5v-21Z"
          fill="rgba(34,211,238,0.06)"
          stroke="url(#brand-line)"
          strokeWidth="1.6"
        />
        <path
          d="M24 10 36 17v14l-12 7-12-7V17Z"
          fill="none"
          stroke="rgba(34,211,238,0.28)"
          strokeWidth="1"
        />
        <path d="M17 31V17l14 14V17" fill="none" stroke="#22d3ee" strokeWidth="2.4" />
      </svg>
    </span>
  )
}

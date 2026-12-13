import { cn, hexToRgba, initials, isSafeImageUrl } from '@/lib/utils'

type Props = {
  name: string
  tag?: string | null
  logoUrl?: string | null
  accentColor?: string | null
  className?: string
  imgClassName?: string
}

export function TeamLogo({
  name,
  tag,
  logoUrl,
  accentColor,
  className,
  imgClassName
}: Props) {
  const accent = accentColor || '#22d3ee'
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden border',
        className || 'h-11 w-11 rounded-sm'
      )}
      style={{
        borderColor: hexToRgba(accent, 0.4),
        backgroundColor: hexToRgba(accent, 0.08),
        boxShadow: `inset 0 0 18px ${hexToRgba(accent, 0.1)}`
      }}
    >
      {isSafeImageUrl(logoUrl) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl as string}
          alt={`${name} logo`}
          className={cn('h-full w-full object-contain p-1', imgClassName)}
          loading="lazy"
        />
      ) : (
        <span
          className="font-display text-xs font-bold tracking-wider"
          style={{ color: accent }}
        >
          {tag || initials(name)}
        </span>
      )}
    </span>
  )
}

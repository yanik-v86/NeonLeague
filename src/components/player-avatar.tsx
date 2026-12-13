import { cn, hexToRgba, initials, isSafeImageUrl } from '@/lib/utils'

type Props = {
  name: string
  photoUrl?: string | null
  accentColor?: string | null
  className?: string
}

export function PlayerAvatar({ name, photoUrl, accentColor, className }: Props) {
  const accent = accentColor || '#22d3ee'
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border bg-[#070b16]',
        className || 'h-11 w-11'
      )}
      style={{
        borderColor: hexToRgba(accent, 0.4),
        boxShadow: `inset 0 0 18px ${hexToRgba(accent, 0.12)}`
      }}
    >
      {isSafeImageUrl(photoUrl) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl as string}
          alt={name}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <span
          className="font-display text-[10px] font-bold tracking-wider"
          style={{ color: accent }}
        >
          {initials(name)}
        </span>
      )}
    </span>
  )
}

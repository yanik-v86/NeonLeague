'use client'

import { useEffect, useRef, useState } from 'react'
import { fmtNumber, fmtSigned } from '@/lib/utils'

type Props = {
  value: number
  signed?: boolean
  duration?: number
  className?: string
}

export function AnimatedNumber({ value, signed = false, duration = 720, className }: Props) {
  const [display, setDisplay] = useState(value)
  const previous = useRef(value)

  useEffect(() => {
    const from = previous.current
    const to = value
    previous.current = value
    if (from === to) {
      setDisplay(to)
      return
    }

    let frame = 0
    const started = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(from + (to - from) * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, duration])

  return (
    <span className={className} suppressHydrationWarning>
      {signed ? fmtSigned(display) : fmtNumber(display)}
    </span>
  )
}

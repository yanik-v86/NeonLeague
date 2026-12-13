export function CyberBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-60 [background-size:72px_72px] [mask-image:radial-gradient(ellipse_90%_70%_at_50%_20%,black,transparent_85%)]" />
      <div className="absolute inset-0 bg-radial-glow" />
      <div className="absolute -left-40 top-1/4 h-[520px] w-[520px] rounded-full bg-cyan/[0.05] blur-[130px]" />
      <div className="absolute -right-32 top-10 h-[420px] w-[420px] rounded-full bg-magenta/[0.06] blur-[120px]" />
      <div className="absolute inset-0 scanlines opacity-60" />
      <div className="absolute inset-0 noise opacity-[0.035] mix-blend-soft-light" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/50 to-transparent" />
      <div className="absolute left-0 top-0 h-full w-px bg-gradient-to-b from-transparent via-cyan/20 to-transparent" />
      <div className="absolute right-0 top-0 h-full w-px bg-gradient-to-b from-transparent via-magenta/20 to-transparent" />
      <div className="absolute left-1/2 top-0 h-[38vh] w-[70vw] -translate-x-1/2 animate-scan bg-gradient-to-b from-transparent via-cyan/[0.035] to-transparent" />
      <div className="absolute inset-x-6 bottom-6 hidden h-3 border-x border-b border-cyan/10 lg:block" />
      <div className="absolute inset-x-6 top-6 hidden h-3 border-x border-t border-cyan/10 lg:block" />
    </div>
  )
}

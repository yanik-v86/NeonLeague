import type { ReactNode } from 'react'

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions
}: {
  eyebrow: string
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-white/[0.06] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="font-mono text-[11px] uppercase tracking-[0.26em] text-cyan/80">
          {eyebrow}
        </div>
        <h1 className="mt-1.5 font-display text-2xl font-bold uppercase tracking-[0.06em] text-white sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function AdminCard({
  title,
  description,
  action,
  children,
  className
}: {
  title?: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={
        'border border-white/[0.07] bg-[#070c17]/80 backdrop-blur-sm ' +
        (className || '')
      }
    >
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3 sm:px-5">
          <div>
            {title && (
              <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.16em] text-slate-200">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-0.5 text-xs text-slate-400">{description}</p>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Page frame for prototype tool screens (no product shell, violet chrome). */
export function ToolkitPage({
  children,
  width = 'max-w-6xl',
  className,
}: {
  children: ReactNode
  width?: string
  className?: string
}) {
  return (
    <div className="min-h-[calc(100vh-var(--proto-offset,0px))] bg-[#F6F4FA]">
      <div className={cn('mx-auto w-full px-4 py-8 sm:px-6 lg:py-10', width, className)}>{children}</div>
    </div>
  )
}

export function ToolkitHeader({
  title,
  description,
  icon,
  actions,
  back = { to: '/', label: 'Launcher' },
}: {
  title: ReactNode
  description?: ReactNode
  icon?: ReactNode
  actions?: ReactNode
  back?: { to: string; label: string } | null
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0 space-y-2">
        {back && (
          <Link
            to={back.to}
            className="inline-flex items-center gap-1 rounded-md text-xs font-medium text-violet-700 hover:text-violet-900 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none"
          >
            <ArrowLeft className="size-3.5" />
            {back.label}
          </Link>
        )}
        <div className="flex items-start gap-3">
          {icon && (
            <span
              aria-hidden="true"
              className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-card [&_svg]:size-5"
            >
              {icon}
            </span>
          )}
          <div className="min-w-0 space-y-1">
            <div className="text-[0.75rem] font-semibold tracking-wide text-violet-700 uppercase">
              Prototype tools
            </div>
            <h1 className="text-[1.625rem] leading-tight font-semibold text-violet-950">{title}</h1>
            {description && (
              <p className="max-w-2xl text-[0.9375rem] leading-relaxed text-slate-600">{description}</p>
            )}
          </div>
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

/** White surface used by all toolkit pages. */
export function ToolkitCard({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn('overflow-hidden rounded-xl border border-violet-100 bg-white shadow-card', className)}
    >
      {children}
    </section>
  )
}

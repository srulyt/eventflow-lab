import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { getTrackColor } from '@/lib/tracks'
import { initialsFromName } from '@/lib/format'

/**
 * EventFlow layout primitives. Every product screen follows the same grammar:
 * PageHeader (eyebrow, title, description, actions) → optional Toolbar → Panels.
 */

export function PageHeader({
  eyebrow,
  title,
  titleAdornment,
  description,
  actions,
  children,
  className,
}: {
  eyebrow?: ReactNode
  title: ReactNode
  titleAdornment?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <header className={cn('mb-6 flex flex-col gap-4', className)}>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0 space-y-1.5">
          {eyebrow && (
            <div className="text-[0.75rem] font-semibold tracking-wide text-muted-foreground uppercase">
              {eyebrow}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[1.625rem] leading-tight font-semibold text-foreground">{title}</h1>
            {titleAdornment}
          </div>
          {description && (
            <div className="max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
              {description}
            </div>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  )
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  footer,
  id,
}: {
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
  footer?: ReactNode
  id?: string
}) {
  return (
    <section
      id={id}
      className={cn('overflow-hidden rounded-xl border border-border bg-card shadow-card', className)}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/80 px-5 py-4">
          <div className="min-w-0 space-y-0.5">
            {title && <h2 className="text-[0.9375rem] font-semibold text-foreground">{title}</h2>}
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn('p-5', bodyClassName)}>{children}</div>
      {footer && (
        <div className="border-t border-border/80 bg-muted/40 px-5 py-3 text-xs text-muted-foreground">
          {footer}
        </div>
      )}
    </section>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  progress,
  tone = 'default',
  className,
}: {
  label: ReactNode
  value: ReactNode
  hint?: ReactNode
  icon?: ReactNode
  /** 0–100; renders a slim meter under the value */
  progress?: number
  tone?: 'default' | 'success' | 'warning'
  className?: string
}) {
  return (
    <div className={cn('rounded-xl border border-border bg-card p-5 shadow-card', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm font-medium text-muted-foreground">{label}</div>
        {icon && (
          <div className="flex size-8 items-center justify-center rounded-lg bg-accent text-primary [&_svg]:size-4">
            {icon}
          </div>
        )}
      </div>
      <div className="tabular mt-2 text-[1.75rem] leading-none font-semibold tracking-tight text-foreground">
        {value}
      </div>
      {typeof progress === 'number' && (
        <MeterBar
          className="mt-4"
          value={progress}
          max={100}
          tone={tone === 'default' ? 'primary' : tone}
          label={typeof label === 'string' ? label : undefined}
        />
      )}
      {hint && <div className="mt-3 text-[0.8125rem] text-muted-foreground">{hint}</div>}
    </div>
  )
}

const METER_TONES = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-[#D97706]',
  danger: 'bg-destructive',
  muted: 'bg-[#94A3B8]',
} as const

export function MeterBar({
  value,
  max,
  tone = 'primary',
  className,
  label,
}: {
  value: number
  max: number
  tone?: keyof typeof METER_TONES
  className?: string
  label?: string
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  return (
    <div
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-[#E9ECF1]', className)}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
    >
      <div className={cn('h-full rounded-full transition-[width]', METER_TONES[tone])} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function TrackDot({ track, tracks, className }: { track: string; tracks?: readonly string[]; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block size-2 shrink-0 rounded-full', className)}
      style={{ backgroundColor: getTrackColor(track, tracks) }}
    />
  )
}

/** Gray track chip with a colored identity dot (brief: "gray track chips"). */
export function TrackBadge({
  track,
  tracks,
  className,
}: {
  track: string
  tracks?: readonly string[]
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#EEF0F4] px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-[#374151]',
        className,
      )}
    >
      <TrackDot track={track} tracks={tracks} />
      <span className="truncate">{track}</span>
    </span>
  )
}

const PILL_TONES = {
  neutral: 'bg-[#EEF0F4] text-[#374151] [--dot:#8A94A6]',
  info: 'bg-info-soft text-[#1D4ED8] [--dot:#2563EB]',
  success: 'bg-success-soft text-success [--dot:#12A16D]',
  warning: 'bg-warning-soft text-warning [--dot:#E08A0B]',
  danger: 'bg-danger-soft text-[#B42318] [--dot:#DC2626]',
} as const

export type PillTone = keyof typeof PILL_TONES

export function StatusPill({
  tone = 'neutral',
  children,
  dot = true,
  className,
}: {
  tone?: PillTone
  children: ReactNode
  dot?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        PILL_TONES[tone],
        className,
      )}
    >
      {dot && <span aria-hidden="true" className="size-1.5 rounded-full bg-(--dot)" />}
      {children}
    </span>
  )
}

/** Toolbar row that sits between the PageHeader and the data (search, filters, counts). */
export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mb-4 flex flex-wrap items-center gap-2.5', className)}>{children}</div>
}

export function InitialsAvatar({
  name,
  size = 'md',
  className,
}: {
  name: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const sizes = { sm: 'size-7 text-[0.6875rem]', md: 'size-9 text-xs', lg: 'size-12 text-sm' }
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-[#E4ECFD] font-semibold text-[#1D4ED8]',
        sizes[size],
        className,
      )}
    >
      {initialsFromName(name)}
    </span>
  )
}

export function DescriptionList({
  items,
  className,
}: {
  items: { label: ReactNode; value: ReactNode }[]
  className?: string
}) {
  return (
    <dl className={cn('divide-y divide-border/80', className)}>
      {items.map((item, index) => (
        <div key={index} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 py-2.5 text-sm">
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="min-w-0 text-right font-medium break-words text-foreground">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

import type { ReactNode } from 'react'
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function LoadingState({
  rows = 5,
  label = 'Loading...',
  className,
}: {
  rows?: number
  label?: string
  className?: string
}) {
  return (
    <div className={cn('space-y-4 py-2', className)} role="status" aria-label={label}>
      <div className="space-y-2">
        <Skeleton className="h-3 w-28 bg-[#E9ECF1]" />
        <Skeleton className="h-7 w-64 bg-[#E9ECF1]" />
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-border/70 px-5 py-3.5 last:border-0">
            <Skeleton className="h-4 w-16 bg-[#EEF0F4]" />
            <Skeleton className="h-4 flex-1 bg-[#EEF0F4]" style={{ maxWidth: `${70 - (i % 3) * 12}%` }} />
            <Skeleton className="ml-auto h-4 w-12 bg-[#EEF0F4]" />
          </div>
        ))}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  )
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
  className,
}: {
  title?: string
  message?: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-[#F5C2C0] bg-card px-6 py-12 text-center shadow-card',
        className,
      )}
    >
      <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-danger-soft text-destructive">
        <AlertTriangle className="size-5" />
      </div>
      <h3 className="text-[0.9375rem] font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {message || 'Something went wrong while contacting the API.'}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-5" onClick={onRetry}>
          <RefreshCw />
          Try again
        </Button>
      )}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  description: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-card/60 px-6 py-14 text-center',
        className,
      )}
    >
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-[#EEF0F4] text-[#64748B] [&_svg]:size-5">
        {icon ?? <Inbox />}
      </div>
      <h3 className="text-[0.9375rem] font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

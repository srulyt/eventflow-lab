import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, CloudOff, Wifi, WifiOff, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ScanResultTone = 'success' | 'queued' | 'duplicate' | 'error'

export interface ScanResult {
  tone: ScanResultTone
  title: string
  detail: string
}

/** Neutral canvas on desktop with a phone frame; full screen on a real phone. */
export function DeviceCanvas({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-var(--proto-offset,0px))] flex-col items-center justify-center bg-slate-200 sm:gap-4 sm:p-6">
      <p className="hidden items-center gap-2 text-xs text-slate-600 sm:flex">
        <span>EventFlow Staff App v6.4 (web simulation of native door-staff app)</span>
        <span aria-hidden="true">·</span>
        <Link
          to="/"
          className="rounded font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          Launcher
        </Link>
      </p>
      <div className="flex h-[calc(100vh-var(--proto-offset,0px))] w-full flex-col overflow-hidden bg-card sm:h-[min(844px,calc(100vh-var(--proto-offset,0px)-5rem))] sm:min-h-[620px] sm:max-w-[390px] sm:rounded-[44px] sm:border-[10px] sm:border-neutral-900 sm:shadow-pop">
        {children}
      </div>
    </div>
  )
}

export function StatusBar({ offline, onBlue }: { offline: boolean; onBlue?: boolean }) {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-between px-5 py-2 text-[11px] font-medium',
        onBlue ? 'bg-primary text-white' : 'bg-card text-muted-foreground',
      )}
    >
      <span>EventFlow Staff v6.4</span>
      <span className="inline-flex items-center gap-1">
        {offline ? (
          <>
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Offline</span>
          </>
        ) : (
          <>
            <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Online</span>
          </>
        )}
      </span>
    </div>
  )
}

const RESULT_STYLES: Record<ScanResultTone, { box: string; icon: ReactNode; label: string }> = {
  success: {
    box: 'border-success/30 bg-success-soft text-success',
    icon: <CheckCircle2 className="h-9 w-9" aria-hidden="true" />,
    label: 'Success',
  },
  queued: {
    box: 'border-success/30 bg-success-soft text-success',
    icon: <CloudOff className="h-9 w-9" aria-hidden="true" />,
    label: 'Saved offline',
  },
  duplicate: {
    box: 'border-warning/40 bg-warning-soft text-warning',
    icon: <AlertTriangle className="h-9 w-9" aria-hidden="true" />,
    label: 'Duplicate',
  },
  error: {
    box: 'border-destructive/30 bg-danger-soft text-destructive',
    icon: <XCircle className="h-9 w-9" aria-hidden="true" />,
    label: 'Problem',
  },
}

export function ResultCard({ result }: { result: ScanResult }) {
  const style = RESULT_STYLES[result.tone]
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('flex items-center gap-4 rounded-2xl border-2 p-4 animate-in fade-in zoom-in-95 duration-200', style.box)}
    >
      {style.icon}
      <div className="min-w-0">
        <p className="text-[0.6875rem] font-bold uppercase tracking-wider">{style.label}</p>
        <p className="truncate text-lg font-semibold leading-tight text-foreground">{result.title}</p>
        <p className="text-xs text-foreground/80">{result.detail}</p>
      </div>
    </div>
  )
}

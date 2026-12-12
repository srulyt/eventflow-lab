import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, Check, Lock, MapPin } from 'lucide-react'
import { EventFlowWordmark } from '@/components/shared/EventFlowWordmark'
import { cn } from '@/lib/utils'
import { formatDateRange } from '@/lib/time'
import { Button } from '@/components/ui/button'
import type { EventRecord } from '@/api/types'
import { STEPS, readableOn, type Step } from './checkout-model'

/** Picks readable text for an arbitrary brand color. */

function logoInitials(text: string): string {
  const words = text.trim().split(/\s+/).filter((w) => /^[a-z]/i.test(w))
  return (words.slice(0, 2).map((w) => w[0]).join('') || text.slice(0, 2)).toUpperCase()
}

export function OrganizerLogoTile({ event, size = 'md' }: { event: EventRecord; size?: 'md' | 'lg' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg font-bold tracking-tight shadow-card',
        size === 'lg' ? 'h-14 w-14 rounded-xl text-lg' : 'h-8 w-8 text-xs',
      )}
      style={{ backgroundColor: event.brandingAccentColor, color: readableOn(event.brandingAccentColor) }}
    >
      {logoInitials(event.brandingLogoText)}
    </span>
  )
}

export function CheckoutHeader({ event }: { event: EventRecord }) {
  return (
    <header className="sticky top-[var(--proto-offset,0px)] z-30 border-b border-border bg-card/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <EventFlowWordmark />
          <span aria-hidden="true" className="h-5 w-px bg-border-strong" />
          <div className="flex min-w-0 items-center gap-2">
            <OrganizerLogoTile event={event} />
            <span className="hidden truncate text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:inline">
              {event.brandingLogoText}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden items-center gap-1.5 text-xs font-medium text-muted-foreground sm:inline-flex">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Secure test checkout
          </span>
          <Link
            to="/"
            className="rounded-md text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            Prototype launcher
          </Link>
        </div>
      </div>
    </header>
  )
}

export function EventHero({ event, onStart }: { event: EventRecord; onStart: () => void }) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-slate-950 text-white shadow-raised">
      <div
        aria-hidden="true"
        className="absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-40 blur-3xl"
        style={{ backgroundColor: event.brandingAccentColor }}
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-primary opacity-30 blur-3xl"
      />
      <div className="relative space-y-6 p-6 sm:p-10">
        <div className="flex items-center gap-3">
          <OrganizerLogoTile event={event} size="lg" />
          <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
            {event.brandingLogoText}
          </p>
        </div>
        <div className="space-y-3">
          <h1 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">{event.name}</h1>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/90 sm:text-base">
            <span className="inline-flex items-center gap-2">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              {formatDateRange(event.startDate, event.endDate)}
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {event.venueName}, {event.city}
            </span>
          </div>
        </div>
        <div className="rounded-xl bg-white p-5 text-foreground shadow-pop sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold tracking-tight">Register for {event.name}</h2>
            <p className="text-sm text-muted-foreground">
              Choose a ticket and complete a simulated checkout. Use fictional details only.
            </p>
          </div>
          <Button size="lg" onClick={onStart} className="mt-4 h-11 w-full shrink-0 px-6 sm:mt-0 sm:w-auto">
            View tickets
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  )
}

export function JourneySteps({
  step,
  onNavigate,
}: {
  step: Step
  onNavigate: (step: Step) => void
}) {
  const current = STEPS.findIndex(([id]) => id === step)
  return (
    <nav aria-label="Registration progress">
      <ol aria-label="Registration steps" className="flex items-center">
        {STEPS.map(([id, label], i) => {
          const done = i < current
          const active = i === current
          const canGoBack = done && step !== 'confirmation'
          const dot = (
            <span
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                done && 'border-primary bg-primary text-primary-foreground',
                active && 'border-primary bg-accent text-accent-foreground ring-4 ring-primary/15',
                !done && !active && 'border-border-strong bg-card text-muted-foreground',
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
            </span>
          )
          const text = (
            <span
              className={cn(
                'whitespace-nowrap text-xs font-medium',
                active ? 'ml-2 inline font-semibold text-foreground' : 'ml-2 hidden text-muted-foreground lg:inline',
              )}
            >
              <span className="sr-only">{i + 1}. </span>
              {label}
            </span>
          )
          return (
            <li
              key={id}
              aria-current={active ? 'step' : undefined}
              className={cn('flex items-center', i < STEPS.length - 1 && 'flex-1')}
            >
              {canGoBack ? (
                <button
                  type="button"
                  onClick={() => onNavigate(id)}
                  className="flex items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`Back to ${label}`}
                >
                  {dot}
                  {text}
                </button>
              ) : (
                <span className="flex items-center">
                  {dot}
                  {text}
                </span>
              )}
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn('mx-2 h-0.5 flex-1 rounded-full', done ? 'bg-primary' : 'bg-border')}
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

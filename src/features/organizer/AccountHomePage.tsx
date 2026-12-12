import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CalendarPlus,
  CalendarRange,
  CircleCheck,
  FileEdit,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  MeterBar,
  PageHeader,
  StatCard,
  StatusPill,
  Toolbar,
} from '@/components/shared/Page'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { useAccountDetail, type AccountDetailResponse } from '@/api/hooks'
import { usePrototypeStore } from '@/prototype/store'
import { formatDateRange } from '@/lib/time'
import { formatNumber } from '@/lib/format'
import { getEventPhase } from '@/lib/event-phase'

type AccountEvent = AccountDetailResponse['events'][number]
type EventFilter = 'all' | 'upcoming' | 'drafts' | 'past'
type OpenTab = 'overview' | 'sessions' | 'reports'

const PLAN_LABEL = { starter: 'Starter', pro: 'Pro', enterprise: 'Enterprise' } as const
const SEGMENT_LABEL = {
  small: 'Small business',
  'mid-market': 'Mid-market',
  enterprise: 'Enterprise',
} as const

function EventCard({
  event,
  clockIso,
  onOpen,
}: {
  event: AccountEvent
  clockIso: string
  onOpen: (eventId: string, tab: OpenTab) => void
}) {
  const phase = getEventPhase(event, clockIso)
  const isPast = phase.phase === 'completed'
  const isDraft = phase.phase === 'draft'
  const fillPct =
    event.expectedAttendees > 0
      ? Math.round((event.registrationCount / event.expectedAttendees) * 100)
      : 0

  return (
    <article
      aria-label={event.name}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card transition-shadow hover:shadow-raised"
    >
      <div
        aria-hidden="true"
        className="h-1.5 w-full"
        style={{ backgroundColor: event.brandingAccentColor }}
      />
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={phase.tone}>{phase.label}</StatusPill>
            <span className="text-xs text-muted-foreground">{phase.detail}</span>
          </div>
          <h3 className="text-base leading-snug font-semibold text-foreground">{event.name}</h3>
        </div>

        <ul className="space-y-1.5 text-sm text-muted-foreground">
          <li className="flex items-center gap-2">
            <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
            <span>{formatDateRange(event.startDate, event.endDate)}</span>
          </li>
          <li className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              {event.venueName} · {event.city}
            </span>
          </li>
        </ul>

        <div className="mt-auto space-y-2 pt-1">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="text-muted-foreground">{isPast ? 'Registered' : 'Registrations'}</span>
            <span className="tabular">
              <span className="font-semibold text-foreground">
                {formatNumber(event.registrationCount)}
              </span>
              <span className="text-muted-foreground">
                {' '}
                / {formatNumber(event.expectedAttendees)} expected
              </span>
            </span>
          </div>
          <MeterBar
            value={event.registrationCount}
            max={event.expectedAttendees}
            tone={isPast ? 'muted' : fillPct >= 100 ? 'success' : 'primary'}
            label={`${event.name} registrations vs expected`}
          />
          <p className="text-xs text-muted-foreground">
            {event.trackCount} {event.trackCount === 1 ? 'track' : 'tracks'}
            {event.lazyCatalog && !event.catalogGenerated ? ' · Catalog generates on open' : ''}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-border/80 bg-muted/40 px-5 py-3">
        <Button
          size="sm"
          variant={isPast || isDraft ? 'outline' : 'default'}
          onClick={() => onOpen(event.id, 'overview')}
          aria-label={`Open event ${event.name}`}
        >
          Open event
          <ArrowRight data-icon="inline-end" />
        </Button>
        {isPast ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onOpen(event.id, 'reports')}
            aria-label={`View reports for ${event.name}`}
          >
            <BarChart3 data-icon="inline-start" />
            View reports
          </Button>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onOpen(event.id, 'sessions')}
            aria-label={`Open sessions for ${event.name}`}
          >
            <CalendarRange data-icon="inline-start" />
            Sessions
          </Button>
        )}
      </div>
    </article>
  )
}

function EventGroup({
  title,
  description,
  events,
  clockIso,
  onOpen,
}: {
  title: string
  description: string
  events: AccountEvent[]
  clockIso: string
  onOpen: (eventId: string, tab: OpenTab) => void
}) {
  if (events.length === 0) return null
  return (
    <section className="space-y-3" aria-label={title}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <h2 className="text-[0.9375rem] font-semibold text-foreground">
          {title} <span className="tabular font-normal text-muted-foreground">({events.length})</span>
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((ev) => (
          <EventCard key={ev.id} event={ev} clockIso={clockIso} onOpen={onOpen} />
        ))}
      </div>
    </section>
  )
}

export function AccountHomePage() {
  const { accountId: paramAccountId } = useParams<{ accountId: string }>()
  const navigate = useNavigate()
  const storeAccountId = usePrototypeStore((s) => s.accountId)
  const setAccountAndEvent = usePrototypeStore((s) => s.setAccountAndEvent)
  const clockIso = usePrototypeStore((s) => s.clockIso)
  const resolvedAccountId = paramAccountId ?? storeAccountId
  const [filter, setFilter] = useState<EventFilter>('all')

  const { data, isLoading, isError, error, refetch } = useAccountDetail(resolvedAccountId)

  const groups = useMemo(() => {
    const events = data?.events ?? []
    const withPhase = events.map((e) => ({ e, phase: getEventPhase(e, clockIso).phase }))
    const byStart = (a: AccountEvent, b: AccountEvent) => a.startDate.localeCompare(b.startDate)
    return {
      upcoming: withPhase
        .filter((x) => x.phase === 'upcoming' || x.phase === 'live')
        .map((x) => x.e)
        .sort(byStart),
      drafts: withPhase
        .filter((x) => x.phase === 'draft')
        .map((x) => x.e)
        .sort(byStart),
      past: withPhase
        .filter((x) => x.phase === 'completed')
        .map((x) => x.e)
        .sort((a, b) => byStart(b, a)),
    }
  }, [data?.events, clockIso])

  if (isLoading) return <LoadingState rows={6} label="Loading account events" />
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  const { account } = data
  const openEvent = (eventId: string, tab: OpenTab = 'overview') => {
    setAccountAndEvent(account.id, eventId)
    navigate(`/organizer/${eventId}/${tab}`)
  }

  const upcomingRegistrations = groups.upcoming.reduce((sum, e) => sum + e.registrationCount, 0)
  const upcomingExpected = groups.upcoming.reduce((sum, e) => sum + e.expectedAttendees, 0)
  const upcomingFill =
    upcomingExpected > 0 ? Math.round((upcomingRegistrations / upcomingExpected) * 100) : 0
  const pastRegistrations = groups.past.reduce((sum, e) => sum + e.registrationCount, 0)
  const nextEvent = groups.upcoming[0]

  const counts: Record<EventFilter, number> = {
    all: data.events.length,
    upcoming: groups.upcoming.length,
    drafts: groups.drafts.length,
    past: groups.past.length,
  }
  const show = (key: Exclude<EventFilter, 'all'>) => filter === 'all' || filter === key

  const visibleCount =
    (show('upcoming') ? groups.upcoming.length : 0) +
    (show('drafts') ? groups.drafts.length : 0) +
    (show('past') ? groups.past.length : 0)

  return (
    <div>
      <PageHeader
        eyebrow={`Welcome back · ${account.city}`}
        title={account.name}
        titleAdornment={
          <>
            <StatusPill tone="info" dot={false}>
              {PLAN_LABEL[account.plan]} plan
            </StatusPill>
            <StatusPill tone="neutral" dot={false}>
              {SEGMENT_LABEL[account.segment]}
            </StatusPill>
            {account.hasReservationsAddon && (
              <StatusPill tone="success" dot={false}>
                Session Reservations
              </StatusPill>
            )}
          </>
        }
        description={`Customer since ${account.customerSince}. Pick an event to manage registrations, sessions, check-in and reports.`}
        actions={
          nextEvent ? (
            <Button onClick={() => openEvent(nextEvent.id, 'overview')}>
              Open next event
              <ArrowRight data-icon="inline-end" />
            </Button>
          ) : undefined
        }
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Upcoming events"
          value={formatNumber(groups.upcoming.length)}
          icon={<CalendarDays />}
          hint={
            nextEvent
              ? `Next: ${nextEvent.name} (${getEventPhase(nextEvent, clockIso).detail.toLowerCase()})`
              : 'Nothing scheduled yet'
          }
        />
        <StatCard
          label="Registrations (upcoming)"
          value={formatNumber(upcomingRegistrations)}
          icon={<Users />}
          hint={`Across ${groups.upcoming.length} ${groups.upcoming.length === 1 ? 'event' : 'events'}`}
        />
        <StatCard
          label="Expected attendance filled"
          value={`${upcomingFill}%`}
          icon={<Sparkles />}
          progress={upcomingFill}
          hint={`${formatNumber(upcomingRegistrations)} of ${formatNumber(upcomingExpected)} expected`}
        />
        <StatCard
          label="Past events"
          value={formatNumber(groups.past.length)}
          icon={<CircleCheck />}
          hint={`${formatNumber(pastRegistrations)} total registrations`}
        />
      </div>

      <Toolbar className="mb-5">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={0}
          value={filter}
          onValueChange={(v) => v && setFilter(v as EventFilter)}
          aria-label="Filter events"
        >
          <ToggleGroupItem value="all">All ({counts.all})</ToggleGroupItem>
          <ToggleGroupItem value="upcoming">Upcoming ({counts.upcoming})</ToggleGroupItem>
          <ToggleGroupItem value="drafts">Drafts ({counts.drafts})</ToggleGroupItem>
          <ToggleGroupItem value="past">Past ({counts.past})</ToggleGroupItem>
        </ToggleGroup>
        <span className="ml-auto text-sm text-muted-foreground" aria-live="polite">
          {visibleCount} {visibleCount === 1 ? 'event' : 'events'} shown
        </span>
      </Toolbar>

      {data.events.length === 0 ? (
        <EmptyState
          icon={<CalendarPlus />}
          title="No events yet"
          description="Events created for this account will appear here."
        />
      ) : visibleCount === 0 ? (
        <EmptyState
          icon={filter === 'drafts' ? <FileEdit /> : <CalendarDays />}
          title={
            filter === 'drafts'
              ? 'No draft events'
              : filter === 'upcoming'
                ? 'No upcoming events'
                : 'No past events'
          }
          description="Nothing matches this filter. Try another view to see the rest of this account's events."
          action={
            <Button variant="outline" size="sm" onClick={() => setFilter('all')}>
              Show all events
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          {show('upcoming') && (
            <EventGroup
              title="Upcoming"
              description="Live and scheduled events, soonest first."
              events={groups.upcoming}
              clockIso={clockIso}
              onOpen={openEvent}
            />
          )}
          {show('drafts') && (
            <EventGroup
              title="Drafts"
              description="Not yet on sale."
              events={groups.drafts}
              clockIso={clockIso}
              onOpen={openEvent}
            />
          )}
          {show('past') && (
            <EventGroup
              title="Past"
              description="Completed events, most recent first."
              events={groups.past}
              clockIso={clockIso}
              onOpen={openEvent}
            />
          )}
        </div>
      )}
    </div>
  )
}

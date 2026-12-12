import { Link, useParams } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { format, parseISO } from 'date-fns'
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  FilePenLine,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { InitialsAvatar, MeterBar, PageHeader, Panel, StatCard, StatusPill } from '@/components/shared/Page'
import { useEventOverview } from '@/api/hooks'
import type { EventRecord } from '@/api/types'
import { usePrototypeStore } from '@/prototype/store'
import { formatCurrency, formatNumber } from '@/lib/format'
import { formatDateRange, formatEventDateTimeFull, formatEventDayShort, localToUtcIso } from '@/lib/time'
import { getEventPhase } from '@/lib/event-phase'
import { cn } from '@/lib/utils'

function CatalogBanner({ event }: { event: EventRecord }) {
  const sessionsLink = `/organizer/${event.id}/sessions`
  const config =
    event.catalogStatus === 'published'
      ? {
          icon: <BookOpenCheck />,
          tone: 'border-[#BFE5D2] bg-success-soft/60',
          iconTone: 'bg-success-soft text-success',
          title: 'Session catalog: Published',
          body: 'Attendees can browse sessions, star them and build My Agenda in the Attendee Portal.',
          action: (
            <Button variant="outline" size="sm" asChild>
              <Link to={`/portal/${event.id}/sessions`}>
                View in portal
                <ArrowRight />
              </Link>
            </Button>
          ),
        }
      : event.catalogStatus === 'scheduled' && event.catalogPublishedAt
        ? {
            icon: <CalendarClock />,
            tone: 'border-[#C9D9FB] bg-info-soft/70',
            iconTone: 'bg-accent text-primary',
            title: 'Session catalog: Scheduled to publish',
            body: `Agenda planning opens to attendees ${formatEventDateTimeFull(event.catalogPublishedAt, event.timeZone)}`,
            action: (
              <Button variant="outline" size="sm" asChild>
                <Link to={sessionsLink}>
                  Review sessions
                  <ArrowRight />
                </Link>
              </Button>
            ),
          }
        : {
            icon: <FilePenLine />,
            tone: 'border-[#F3D9A8] bg-warning-soft/70',
            iconTone: 'bg-warning-soft text-warning',
            title: 'Session catalog: Draft',
            body: 'Draft (not yet visible to attendees). Publish the catalog from Sessions when it is ready.',
            action: (
              <Button size="sm" asChild>
                <Link to={sessionsLink}>
                  Go to Sessions
                  <ArrowRight />
                </Link>
              </Button>
            ),
          }

  return (
    <div className={cn('flex flex-col gap-4 rounded-xl border px-5 py-4 sm:flex-row sm:items-center', config.tone)}>
      <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg [&_svg]:size-5', config.iconTone)}>
        {config.icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-foreground">{config.title}</div>
        <p className="mt-0.5 text-sm text-muted-foreground">{config.body}</p>
      </div>
      <div className="shrink-0">{config.action}</div>
    </div>
  )
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: { payload: { date: string; cumulative: number; daily: number } }[]
}) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-pop">
      <div className="font-semibold text-foreground">{format(parseISO(point.date), 'EEE d MMM yyyy')}</div>
      <div className="tabular mt-1 text-muted-foreground">
        <span className="font-semibold text-foreground">{formatNumber(point.cumulative)}</span> registered
      </div>
      <div className="tabular text-muted-foreground">+{formatNumber(point.daily)} that day</div>
    </div>
  )
}

export function OrganizerOverviewPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const clockIso = usePrototypeStore((s) => s.clockIso)
  const { data, isLoading, isError, error, refetch } = useEventOverview(eventId)

  if (isLoading) return <LoadingState rows={6} label="Loading event overview" />
  if (isError || !data) {
    return <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => void refetch()} />
  }

  const { event } = data
  const phase = getEventPhase(event, clockIso)
  const regPct =
    data.expectedAttendees > 0 ? Math.round((data.totalRegistrations / data.expectedAttendees) * 100) : 0
  const remaining = Math.max(0, data.expectedAttendees - data.totalRegistrations)
  const last7 = data.registrationsOverTime.slice(-7).reduce((sum, p) => sum + p.daily, 0)
  const startIso = localToUtcIso(event.startDate, '09:00', event.timeZone)
  const checkInPct =
    data.totalRegistrations > 0 ? Math.round((data.checkedInCount / data.totalRegistrations) * 100) : 0

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={event.name}
        title="Overview"
        titleAdornment={<StatusPill tone={phase.tone}>{phase.label}</StatusPill>}
        description={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <CalendarDays className="size-4" />
            {formatDateRange(event.startDate, event.endDate)} {event.startDate.slice(0, 4)}
            <span aria-hidden="true">·</span>
            {event.venueName}, {event.city}
          </span>
        }
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to={`/organizer/${event.id}/registrations`}>
                <Users />
                Registrations
              </Link>
            </Button>
            <Button asChild>
              <Link to={`/organizer/${event.id}/sessions`}>
                <CalendarDays />
                Manage sessions
              </Link>
            </Button>
          </>
        }
      />

      <CatalogBanner event={event} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registrations vs expected"
          icon={<Users />}
          value={
            <>
              {formatNumber(data.totalRegistrations)}
              <span className="ml-1.5 text-base font-medium text-muted-foreground">
                / {formatNumber(data.expectedAttendees)}
              </span>
            </>
          }
          progress={Math.min(100, regPct)}
          hint={
            remaining > 0
              ? `${regPct}% of expected · ${formatNumber(remaining)} to go`
              : `${regPct}% of expected attendance`
          }
        />
        <StatCard
          label="Gross revenue"
          icon={<CircleDollarSign />}
          value={formatCurrency(data.grossRevenueCents)}
          hint={`Ticket & add-on sales across ${data.ticketBreakdown.length} ticket types`}
        />
        <StatCard
          label="Check-ins on event days"
          icon={<CheckCircle2 />}
          value={formatNumber(data.checkedInCount)}
          hint={
            data.checkedInCount > 0
              ? `${checkInPct}% of registered attendees`
              : phase.phase === 'upcoming'
                ? 'Check-in opens on the first event day'
                : 'Tracked on event days'
          }
        />
        <StatCard
          label="Days to event"
          icon={<CalendarClock />}
          value={phase.phase === 'upcoming' ? formatNumber(data.daysToEvent) : phase.label}
          hint={
            phase.phase === 'upcoming'
              ? `Starts ${formatEventDayShort(startIso, event.timeZone)} ${event.startDate.slice(0, 4)}`
              : phase.detail
          }
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Registrations over time"
          description="Cumulative registrations as of the current date"
          actions={
            data.registrationsOverTime.length > 0 ? (
              <div className="text-right">
                <div className="tabular text-sm font-semibold text-foreground">+{formatNumber(last7)}</div>
                <div className="text-xs text-muted-foreground">last 7 days</div>
              </div>
            ) : undefined
          }
        >
          {data.registrationsOverTime.length === 0 ? (
            <EmptyState
              title="No registrations yet"
              description="Registration volume will chart here as attendees sign up."
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 288 }}>
                <AreaChart data={data.registrationsOverTime} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="regFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563EB" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#2563EB" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#EDF0F4" />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12, fill: '#6B7486' }}
                    tickFormatter={(d: string) => format(parseISO(d), 'd MMM')}
                    minTickGap={40}
                    dy={6}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12, fill: '#6B7486' }}
                    width={48}
                    tickFormatter={(v: number) => formatNumber(v)}
                  />
                  <RechartsTooltip content={<ChartTooltip />} cursor={{ stroke: '#CDD3DC' }} />
                  <Area
                    type="monotone"
                    dataKey="cumulative"
                    name="Cumulative registrations"
                    stroke="#2563EB"
                    strokeWidth={2.25}
                    fill="url(#regFill)"
                    activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel title="Ticket breakdown" description="Sold vs quantity per ticket type">
          {data.ticketBreakdown.length === 0 ? (
            <EmptyState title="No ticket types" description="Add ticket types in Registrations to start selling." />
          ) : (
            <ul className="space-y-5">
              {data.ticketBreakdown.map((t) => {
                const soldOut = t.quantity > 0 && t.sold >= t.quantity
                return (
                  <li key={t.ticketTypeId} className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-sm font-medium text-foreground">{t.name}</span>
                        {soldOut && <StatusPill tone="warning">Sold out</StatusPill>}
                      </span>
                      <span className="tabular shrink-0 text-sm text-muted-foreground">
                        <span className="font-semibold text-foreground">{formatNumber(t.sold)}</span> /{' '}
                        {formatNumber(t.quantity)}
                      </span>
                    </div>
                    <MeterBar value={t.sold} max={t.quantity} tone={soldOut ? 'warning' : 'primary'} label={`${t.name} sold`} />
                    <div className="tabular text-xs text-muted-foreground">{formatCurrency(t.revenueCents)} revenue</div>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        title="Recent registrations"
        description="Latest confirmed attendees"
        bodyClassName="p-0"
        actions={
          <Button variant="ghost" size="sm" asChild className="text-primary hover:text-primary-hover">
            <Link to={`/organizer/${event.id}/registrations`}>
              View all registrations
              <ArrowRight />
            </Link>
          </Button>
        }
      >
        {data.recentRegistrations.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No registrations yet"
              description="Share the public registration link to begin accepting attendees."
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/80">
            {data.recentRegistrations.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-5 py-3">
                <InitialsAvatar name={`${r.firstName} ${r.lastName}`} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-foreground">
                    {r.firstName} {r.lastName}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {r.jobTitle} · {r.company}
                  </div>
                </div>
                <div className="hidden min-w-0 text-sm text-[#3B4455] md:block md:w-48 md:truncate">{r.ticketTypeName}</div>
                <div className="tabular w-24 text-right text-sm font-medium text-foreground">
                  {formatCurrency(r.amountPaidCents)}
                </div>
                <div className="tabular hidden w-44 text-right text-xs text-muted-foreground sm:block">
                  {formatEventDateTimeFull(r.registeredAt, event.timeZone)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}

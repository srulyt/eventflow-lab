import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import {
  ArrowRight,
  Bell,
  Calendar,
  CalendarCheck,
  ChevronRight,
  Clock,
  Map as MapIcon,
  MapPin,
  Megaphone,
  QrCode,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { StatusPill, TrackBadge } from '@/components/shared/Page'
import {
  useAnnouncements,
  useEventDetail,
  useMyAgenda,
  usePortalSessions,
} from '@/api/hooks'
import type { PortalSessionDto } from '@/api/types'
import { usePrototypeStore } from '@/prototype/store'
import { PRIYANKA_ATTENDEE_ID } from '@/prototype/personas'
import {
  formatDateRange,
  formatEventDateTimeFull,
  formatEventDayShort,
  formatEventDayKey,
  formatEventTime,
  formatEventTimeRange,
  tzShortLabel,
} from '@/lib/time'
import { cn } from '@/lib/utils'
import { LivePulse } from './portal-ui'

function monogram(text: string) {
  const letters = text
    .split(/\s+/)
    .filter((w) => /[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
  return letters || text.slice(0, 2)
}

function minutesLabel(minutes: number) {
  if (minutes <= 1) return 'Starts in 1 min'
  return `Starts in ${minutes} min`
}

export function PortalHomePage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { clockIso } = usePrototypeStore()
  const [qrOpen, setQrOpen] = useState(false)

  const { data: eventData, isLoading, isError, error, refetch } = useEventDetail(eventId)
  const { data: sessionsData } = usePortalSessions(eventId, PRIYANKA_ATTENDEE_ID)
  const { data: agendaData } = useMyAgenda(eventId, PRIYANKA_ATTENDEE_ID)
  const { data: announcements } = useAnnouncements(eventId, PRIYANKA_ATTENDEE_ID)

  const event = eventData?.event
  const timeZone = event?.timeZone ?? 'America/Chicago'
  const nowMs = new Date(clockIso).getTime()

  // Determine if we are during event hours (within event date range & has happening/upcoming sessions within 60 min)
  const { isEventDay, happeningNow, startingNext } = useMemo(() => {
    const sessions = sessionsData?.sessions ?? []
    if (!event) return { isEventDay: false, happeningNow: [], startingNext: [] }

    const todayKey = formatEventDayKey(clockIso, timeZone)
    const onEventDay = todayKey >= event.startDate && todayKey <= event.endDate

    const nowList = sessions.filter((s) => {
      const start = new Date(s.startTime).getTime()
      const end = new Date(s.endTime).getTime()
      return nowMs >= start && nowMs < end
    })
    const nextList = sessions.filter((s) => {
      const start = new Date(s.startTime).getTime()
      return start > nowMs && start <= nowMs + 60 * 60 * 1000
    })

    return {
      isEventDay: onEventDay && (nowList.length > 0 || nextList.length > 0),
      happeningNow: nowList,
      startingNext: nextList,
    }
  }, [sessionsData, event, clockIso, timeZone, nowMs])

  const nextStarred = useMemo(() => {
    const upcoming = (agendaData?.sessions ?? [])
      .filter((s) => new Date(s.endTime).getTime() > nowMs)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
    return upcoming[0]
  }, [agendaData, nowMs])

  if (isLoading) return <LoadingState rows={5} label="Loading event home" />
  if (isError || !event) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  const attendee = agendaData?.attendee
  const agendaCount = agendaData?.sessions.length ?? 0
  const sentAnnouncements = (announcements ?? []).filter((a) => a.status === 'sent')
  const latestAnnouncements = sentAnnouncements.slice(0, 3)
  const accent = event.brandingAccentColor

  const heroTitleClass = 'text-[1.625rem] leading-tight font-semibold tracking-tight text-foreground sm:text-3xl'

  const renderSessionRow = (s: PortalSessionDto, live: boolean) => {
    const minutesToStart = Math.max(1, Math.ceil((new Date(s.startTime).getTime() - nowMs) / 60000))
    return (
      <li key={s.id}>
        <Link
          to={`/portal/${event.id}/sessions/${s.id}`}
          className="group flex min-h-16 items-stretch gap-3 px-4 py-3.5 transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
        >
          <div className="w-14 shrink-0 pt-0.5">
            <div className="tabular text-[0.9375rem] font-semibold text-foreground">
              {formatEventTime(s.startTime, timeZone)}
            </div>
            <div className="tabular text-xs text-muted-foreground">
              to {formatEventTime(s.endTime, timeZone)}
            </div>
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="text-[0.9375rem] leading-snug font-semibold text-foreground group-hover:text-primary">
              {s.title}
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[0.8125rem] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden="true" />
                {s.roomName}
              </span>
              <TrackBadge track={s.track} tracks={event.tracks} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {live ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                  <LivePulse />
                  Happening now
                </span>
              ) : (
                <span className="text-xs font-medium text-muted-foreground">
                  {minutesLabel(minutesToStart)}
                </span>
              )}
              {s.isStarred && <StatusPill tone="info">In My Agenda</StatusPill>}
            </div>
          </div>
          <ChevronRight
            className="mt-1 size-4 shrink-0 self-center text-muted-foreground/70"
            aria-hidden="true"
          />
        </Link>
      </li>
    )
  }

  const quickTiles = [
    {
      to: `/portal/${event.id}/agenda`,
      icon: CalendarCheck,
      label: 'My Agenda',
      value: String(agendaCount),
      hint: agendaCount === 1 ? 'starred session' : 'starred sessions',
    },
    {
      to: `/portal/${event.id}/map`,
      icon: MapIcon,
      label: 'Venue map',
      value: null,
      hint: 'Find your room',
    },
    {
      to: `/portal/${event.id}/announcements`,
      icon: Bell,
      label: 'Updates',
      value: sentAnnouncements.length > 0 ? String(sentAnnouncements.length) : null,
      hint: 'From the organizer',
    },
  ]

  return (
    <div className="space-y-6">
      {/* During event hours, page opens on Now and Next */}
      {isEventDay && (
        <section aria-labelledby="now-and-next-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h1
              id="now-and-next-heading"
              className="flex items-center gap-2 text-[1.375rem] font-semibold tracking-tight text-foreground"
            >
              <Clock className="size-5 text-primary" aria-hidden="true" />
              Now and Next
            </h1>
            {attendee && (
              <Button variant="outline" className="h-11 sm:h-9" onClick={() => setQrOpen(true)}>
                <QrCode />
                My QR code
              </Button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
              <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-success-soft/60 px-4 py-3">
                <h2 className="text-[0.9375rem] font-semibold text-foreground">Happening now</h2>
                <StatusPill tone="success">Live</StatusPill>
              </div>
              {happeningNow.length === 0 ? (
                <p className="px-4 py-5 text-sm text-muted-foreground">
                  No sessions currently in progress.
                </p>
              ) : (
                <ul className="divide-y divide-border/80">
                  {happeningNow.map((s) => renderSessionRow(s, true))}
                </ul>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
              <div className="flex items-center justify-between gap-2 border-b border-border/80 px-4 py-3">
                <h2 className="text-[0.9375rem] font-semibold text-foreground">
                  Starting in the next 60 minutes
                </h2>
                <span className="text-xs text-muted-foreground">{tzShortLabel(timeZone)}</span>
              </div>
              {startingNext.length === 0 ? (
                <p className="px-4 py-5 text-sm text-muted-foreground">
                  No sessions starting within the next hour.
                </p>
              ) : (
                <ul className="divide-y divide-border/80">
                  {startingNext.map((s) => renderSessionRow(s, false))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Organizer-branded hero */}
      <section
        aria-label={isEventDay ? event.name : undefined}
        className="rounded-2xl border p-5 sm:p-8"
        style={{
          backgroundColor: `color-mix(in srgb, ${accent} 7%, white)`,
          borderColor: `color-mix(in srgb, ${accent} 22%, white)`,
        }}
      >
        <div className="flex flex-col gap-5">
          <div
            className="inline-flex w-fit max-w-full items-center gap-2.5 rounded-xl py-1.5 pr-3.5 pl-1.5 text-white shadow-card"
            style={{ backgroundColor: accent }}
          >
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/20 text-xs font-bold tracking-wide"
            >
              {monogram(event.brandingLogoText)}
            </span>
            <span className="truncate text-[0.6875rem] font-bold tracking-widest uppercase">
              {event.brandingLogoText}
            </span>
          </div>

          <div className="space-y-2.5">
            {isEventDay ? (
              <p className={heroTitleClass}>{event.name}</p>
            ) : (
              <h1 className={heroTitleClass}>{event.name}</h1>
            )}
            <div className="flex flex-col gap-1.5 text-[0.9375rem] text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-5">
              <span className="inline-flex items-center gap-2">
                <Calendar className="size-4 shrink-0" aria-hidden="true" />
                {formatDateRange(event.startDate, event.endDate)}
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                {event.venueName}, {event.city}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            {attendee && (
              <Button size="lg" className="h-12 px-5 sm:h-11" onClick={() => setQrOpen(true)}>
                <QrCode />
                My QR code
              </Button>
            )}
            <Button size="lg" variant="outline" asChild className="h-12 px-5 sm:h-11">
              <Link to={`/portal/${event.id}/sessions`}>
                Browse sessions
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Quick actions */}
      <nav aria-label="Quick actions" className="grid grid-cols-3 gap-3">
        {quickTiles.map((tile) => {
          const Icon = tile.icon
          return (
            <Link
              key={tile.label}
              to={tile.to}
              className="group flex min-h-28 flex-col justify-between rounded-xl border border-border bg-card p-3.5 shadow-card transition-shadow hover:shadow-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
                  <Icon className="size-[1.125rem]" aria-hidden="true" />
                </span>
                {tile.value !== null && (
                  <span className="tabular text-2xl leading-none font-semibold text-foreground">
                    {tile.value}
                  </span>
                )}
              </div>
              <div className="mt-3">
                <div className="text-sm font-semibold text-foreground group-hover:text-primary">
                  {tile.label}
                </div>
                <div className="text-xs leading-snug text-muted-foreground">{tile.hint}</div>
              </div>
            </Link>
          )
        })}
      </nav>

      <div className="grid gap-6 lg:grid-cols-3">
        {nextStarred && (
          <section aria-labelledby="next-starred-heading" className="space-y-3 lg:order-2">
            <h2
              id="next-starred-heading"
              className="flex min-h-11 items-center text-[0.9375rem] font-semibold text-foreground"
            >
              Your next starred session
            </h2>
            <Link
              to={`/portal/${event.id}/sessions/${nextStarred.id}`}
              className="block space-y-3 rounded-xl border border-border border-l-4 border-l-primary bg-card p-4 shadow-card transition-shadow hover:shadow-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <div className="text-xs font-semibold tracking-wide text-primary uppercase">
                {formatEventDayShort(nextStarred.startTime, timeZone)} ·{' '}
                {formatEventTimeRange(nextStarred.startTime, nextStarred.endTime, timeZone)}
              </div>
              <div className="text-[0.9375rem] leading-snug font-semibold text-foreground">
                {nextStarred.title}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {nextStarred.roomName}
                </span>
                <TrackBadge track={nextStarred.track} tracks={event.tracks} />
              </div>
            </Link>
          </section>
        )}

        <section
          aria-labelledby="latest-announcements-heading"
          className={cn('space-y-3 lg:order-1', nextStarred ? 'lg:col-span-2' : 'lg:col-span-3')}
        >
          <div className="flex items-center justify-between">
            <h2
              id="latest-announcements-heading"
              className="text-[0.9375rem] font-semibold text-foreground"
            >
              Latest announcements
            </h2>
            <Link
              to={`/portal/${event.id}/announcements`}
              className="inline-flex min-h-11 items-center rounded-md px-1 text-sm font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              View all
            </Link>
          </div>
          {latestAnnouncements.length === 0 ? (
            <EmptyState
              icon={<Megaphone />}
              title="No announcements yet"
              description="Organizer updates and schedule notices will appear here."
            />
          ) : (
            <ul className="space-y-3">
              {latestAnnouncements.map((a) => (
                <li
                  key={a.id}
                  className="rounded-xl border border-border bg-card p-4 shadow-card"
                >
                  <div className="text-xs text-muted-foreground">
                    {formatEventDateTimeFull(a.sentAt ?? a.createdAt, timeZone)}
                  </div>
                  <h3 className="mt-1 text-[0.9375rem] font-semibold text-foreground">
                    {a.subject}
                  </h3>
                  <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {a.body}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* One-tap My QR Code Dialog */}
      {attendee && (
        <Dialog open={qrOpen} onOpenChange={setQrOpen}>
          <DialogContent className="max-w-sm text-center">
            <DialogHeader>
              <DialogTitle className="text-center">Check-in QR code</DialogTitle>
              <DialogDescription className="text-center">
                Show this code at registration on Level 1 to print your badge.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center gap-4 py-2">
              <div className="rounded-2xl border border-border bg-white p-4 shadow-card">
                <QRCodeSVG value={`EVENTFLOW:${event.id}:${attendee.badgeCode}`} size={200} />
              </div>
              <div>
                <div className="text-[0.9375rem] font-semibold text-foreground">
                  {attendee.firstName} {attendee.lastName}
                </div>
                <div className="text-sm text-muted-foreground">
                  {attendee.company} · {attendee.ticketTypeName}
                </div>
                <div className="tabular mt-1.5 font-mono text-xs text-muted-foreground">
                  Badge ID: {attendee.badgeCode}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { ArrowRight, Bell, Calendar, Clock, MapPin, QrCode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import {
  useAnnouncements,
  useEventDetail,
  useMyAgenda,
  usePortalSessions,
} from '@/api/hooks'
import { usePrototypeStore } from '@/prototype/store'
import { PRIYANKA_ATTENDEE_ID } from '@/mocks/seed/dataops2027'
import {
  formatDateRange,
  formatEventDateTimeFull,
  formatEventDayKey,
  formatEventTimeRange,
  tzShortLabel,
} from '@/lib/time'

export function PortalHomePage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { clockIso } = usePrototypeStore()
  const [qrOpen, setQrOpen] = useState(false)

  const { data: eventData, isLoading, isError, error, refetch } = useEventDetail(eventId)
  const { data: sessionsData } = usePortalSessions(eventId, PRIYANKA_ATTENDEE_ID)
  const { data: agendaData } = useMyAgenda(eventId, PRIYANKA_ATTENDEE_ID)
  const { data: announcements } = useAnnouncements(eventId)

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
  const latestAnnouncements = (announcements ?? []).filter((a) => a.status === 'sent').slice(0, 3)

  return (
    <div className="space-y-6">
      {/* During event hours, page opens on Now and Next */}
      {isEventDay && (
        <section aria-labelledby="now-and-next-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h1 id="now-and-next-heading" className="text-xl font-semibold text-neutral-950 flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#2563EB]" />
              Now and Next
            </h1>
            <Button variant="outline" size="sm" onClick={() => setQrOpen(true)}>
              <QrCode className="h-4 w-4 mr-1.5" />
              My QR code
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-neutral-900 flex items-center justify-between">
                  <span>Happening now</span>
                  <Badge className="bg-emerald-600 text-white border-0 text-[11px]">Live</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {happeningNow.length === 0 ? (
                  <p className="text-sm text-neutral-500">No sessions currently in progress.</p>
                ) : (
                  happeningNow.map((s) => (
                    <Link
                      key={s.id}
                      to={`/portal/${event.id}/sessions/${s.id}`}
                      className="block rounded-md border border-neutral-200 p-3 hover:border-[#2563EB]/60 hover:bg-blue-50/30 transition"
                    >
                      <div className="text-sm font-medium text-neutral-900">{s.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                        <span>
                          {formatEventTimeRange(s.startTime, s.endTime, timeZone)} ({tzShortLabel(timeZone)})
                        </span>
                        <span>·</span>
                        <span className="font-medium text-neutral-800">{s.roomName}</span>
                        {s.isStarred && (
                          <Badge variant="secondary" className="bg-blue-50 text-[#1D4ED8] text-[10px]">
                            In My Agenda
                          </Badge>
                        )}
                      </div>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-neutral-900">
                  Starting in the next 60 minutes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {startingNext.length === 0 ? (
                  <p className="text-sm text-neutral-500">No sessions starting within the next hour.</p>
                ) : (
                  startingNext.map((s) => (
                    <Link
                      key={s.id}
                      to={`/portal/${event.id}/sessions/${s.id}`}
                      className="block rounded-md border border-neutral-200 p-3 hover:border-[#2563EB]/60 hover:bg-blue-50/30 transition"
                    >
                      <div className="text-sm font-medium text-neutral-900">{s.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                        <span>
                          {formatEventTimeRange(s.startTime, s.endTime, timeZone)} ({tzShortLabel(timeZone)})
                        </span>
                        <span>·</span>
                        <span className="font-medium text-neutral-800">{s.roomName}</span>
                        {s.isStarred && (
                          <Badge variant="secondary" className="bg-blue-50 text-[#1D4ED8] text-[10px]">
                            In My Agenda
                          </Badge>
                        )}
                      </div>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </section>
      )}

      {/* Organizer-branded hero (accent color + logo text + subtle SVG art) */}
      <section
        className="relative overflow-hidden rounded-xl p-6 sm:p-8 text-white shadow-sm"
        style={{
          background: `linear-gradient(135deg, ${event.brandingAccentColor} 0%, #0F172A 100%)`,
        }}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 h-full w-64 opacity-15"
          viewBox="0 0 200 200"
          fill="none"
        >
          <circle cx="150" cy="40" r="80" stroke="white" strokeWidth="1.5" />
          <circle cx="170" cy="140" r="60" stroke="white" strokeWidth="1.5" />
          <path d="M20 180 L180 20" stroke="white" strokeWidth="1" />
        </svg>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-block rounded bg-white/15 px-2.5 py-1 text-[11px] font-bold tracking-widest uppercase">
              {event.brandingLogoText}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{event.name}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/90">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                {formatDateRange(event.startDate, event.endDate)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {event.venueName}, {event.city}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="default"
              className="bg-white text-neutral-950 hover:bg-neutral-100 font-semibold min-h-[44px]"
              onClick={() => setQrOpen(true)}
            >
              <QrCode className="h-4 w-4 mr-2" />
              My QR code
            </Button>
            <Button
              size="default"
              variant="outline"
              asChild
              className="border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white min-h-[44px]"
            >
              <Link to={`/portal/${event.id}/sessions`}>
                Browse sessions
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Quick agenda summary + latest announcements */}
      <div className="grid gap-5 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#2563EB]" />
              Latest announcements
            </CardTitle>
            <Link
              to={`/portal/${event.id}/announcements`}
              className="text-xs font-medium text-[#2563EB] hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {latestAnnouncements.length === 0 ? (
              <EmptyState
                title="No announcements yet"
                description="Organizer updates and schedule notices will appear here."
              />
            ) : (
              latestAnnouncements.map((a) => (
                <div key={a.id} className="rounded-lg border border-neutral-200 bg-white p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-neutral-900">{a.subject}</h3>
                    <span className="shrink-0 text-[11px] text-neutral-500">
                      {formatEventDateTimeFull(a.sentAt ?? a.createdAt, timeZone)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-neutral-600 leading-relaxed">{a.body}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">My Agenda</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-3xl font-bold text-neutral-950 tabular-nums">
              {agendaData?.sessions.length ?? 0}
            </div>
            <p className="text-sm text-neutral-600">
              starred sessions saved for {event.name}. Export to your calendar anytime.
            </p>
            <Button variant="outline" size="sm" asChild className="w-full min-h-[40px]">
              <Link to={`/portal/${event.id}/agenda`}>
                Open My Agenda
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* One-tap My QR Code Dialog */}
      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="max-w-sm text-center">
          <DialogHeader>
            <DialogTitle className="text-center">Check-in QR code</DialogTitle>
            <DialogDescription className="text-center">
              Show this code at registration on Level 1 to print your badge.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-3 py-3">
            <div className="rounded-xl border border-neutral-200 bg-white p-4">
              <QRCodeSVG
                value={`EVENTFLOW:${event.id}:${attendee?.badgeCode ?? 'DO27-1001'}`}
                size={180}
              />
            </div>
            <div>
              <div className="font-semibold text-neutral-950">
                {attendee ? `${attendee.firstName} ${attendee.lastName}` : 'Priyanka Shah'}
              </div>
              <div className="text-xs text-neutral-600">
                {attendee?.company ?? 'Halvorsen Freight'} · {attendee?.ticketTypeName ?? 'Full Conference Pass'}
              </div>
              <div className="mt-1 font-mono text-xs text-neutral-500">
                Badge ID: {attendee?.badgeCode ?? 'DO27-1001'}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

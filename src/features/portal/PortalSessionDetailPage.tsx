import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  CalendarPlus,
  Check,
  ChevronRight,
  Clock,
  MapPin,
  Star,
  Ticket,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ErrorState, LoadingState } from '@/components/shared/StateViews'
import { InitialsAvatar, StatusPill, TrackBadge } from '@/components/shared/Page'
import {
  useCancelReservation,
  useCreateReservation,
  useEventDetail,
  usePortalSessionDetail,
  useToggleSessionReminder,
  useToggleStar,
} from '@/api/hooks'
import { PRIYANKA_ATTENDEE_ID } from '@/prototype/personas'
import { formatEventDayLong, formatEventTimeRange, tzShortLabel } from '@/lib/time'
import { downloadIcs } from '@/lib/ics'
import { usePrototypeStore } from '@/prototype/store'
import { cn } from '@/lib/utils'
import { levelLabel } from './levelLabel'

export function PortalSessionDetailPage() {
  const { eventId, sessionId } = useParams<{ eventId: string; sessionId: string }>()
  const { clockIso } = usePrototypeStore()

  const { data: eventData } = useEventDetail(eventId)
  const {
    data: session,
    isLoading,
    isError,
    error,
    refetch,
  } = usePortalSessionDetail(sessionId, PRIYANKA_ATTENDEE_ID)

  const toggleStar = useToggleStar(eventId ?? '', PRIYANKA_ATTENDEE_ID)
  const toggleReminder = useToggleSessionReminder(eventId ?? '', PRIYANKA_ATTENDEE_ID)
  const createReservation = useCreateReservation(eventId ?? '', PRIYANKA_ATTENDEE_ID)
  const cancelReservation = useCancelReservation(eventId ?? '', PRIYANKA_ATTENDEE_ID)

  const event = eventData?.event
  const timeZone = event?.timeZone ?? 'America/Chicago'

  if (isLoading) return <LoadingState rows={5} label="Loading session details" />
  if (isError || !session) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Session not found'}
        onRetry={() => void refetch()}
      />
    )
  }

  const handleToggleStar = async () => {
    try {
      await toggleStar.mutateAsync({ sessionId: session.id, star: !session.isStarred })
      toast.success(session.isStarred ? 'Removed from My Agenda' : 'Added to My Agenda')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update My Agenda')
    }
  }

  const handleDownloadIcs = () => {
    downloadIcs(
      event?.name ?? 'EventFlow Session',
      [
        {
          uid: session.id,
          title: session.title,
          description: session.abstract,
          location: `${session.roomName} (${session.roomLevel}), ${event?.venueName ?? ''}`,
          startUtcIso: session.startTime,
          endUtcIso: session.endTime,
          reminderMinutesBefore: session.reminderEnabled ? 15 : undefined,
        },
      ],
      `${session.id.toLowerCase()}.ics`,
      clockIso,
    )
    toast.success('Downloaded calendar file (.ics)')
  }

  const handleReserve = async () => {
    try {
      await createReservation.mutateAsync(session.id)
      toast.success('Seat reserved and added to My Agenda')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not reserve a seat')
    }
  }

  const handleCancelReservation = async () => {
    const resId = session.reservationStatus?.myReservationId
    if (!resId) return
    try {
      await cancelReservation.mutateAsync({ reservationId: resId, sessionId: session.id })
      toast.success('Reservation cancelled')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not cancel reservation')
    }
  }

  const resStatus = session.reservationStatus

  const agendaButtonClass = cn(
    'font-semibold',
    session.isStarred &&
      'border-primary/30 bg-accent text-accent-foreground shadow-none hover:bg-[#E0EBFF]',
  )
  const agendaButtonContent = (
    <>
      <Star className={session.isStarred ? 'fill-primary text-primary' : undefined} />
      {session.isStarred ? 'Added to My Agenda' : 'Add to My Agenda'}
    </>
  )

  return (
    <div className="max-md:pb-20">
      <Link
        to={`/portal/${eventId}/sessions`}
        className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-primary hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Sessions
      </Link>

      <div className="grid gap-x-8 gap-y-6 md:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Title block */}
        <header className="space-y-4 md:col-start-1">
          <div className="flex flex-wrap items-center gap-2">
            <TrackBadge track={session.track} tracks={event?.tracks} />
            <StatusPill tone="neutral" dot={false}>
              {session.format}
            </StatusPill>
            <StatusPill tone="neutral" dot={false}>
              {session.level}
            </StatusPill>
          </div>

          <h1 className="text-[1.625rem] leading-tight font-semibold tracking-tight text-foreground sm:text-3xl">
            {session.title}
          </h1>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 shadow-card">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                <Clock className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  When
                </div>
                <div className="text-sm font-semibold text-foreground">
                  {formatEventDayLong(session.startTime, timeZone)}
                </div>
                <div className="tabular text-sm text-muted-foreground">
                  {formatEventTimeRange(session.startTime, session.endTime, timeZone)} (
                  {tzShortLabel(timeZone)})
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 shadow-card">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                <MapPin className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Where
                </div>
                <div className="text-sm font-semibold text-foreground">{session.roomName}</div>
                <div className="text-sm text-muted-foreground">{levelLabel(session.roomLevel)}</div>
                <Link
                  to={`/portal/${eventId}/map?room=${encodeURIComponent(session.roomName)}`}
                  className="mt-0.5 inline-flex min-h-8 items-center gap-0.5 rounded text-sm font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  View on venue map
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* Action card: sticky on desktop, inline on phones (primary action lives in the bottom bar) */}
        <aside
          aria-label="Session actions"
          className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-card md:col-start-2 md:row-span-3 md:row-start-1 md:self-start md:p-5 md:sticky md:top-[calc(var(--proto-offset,0px)+7.5rem)]"
        >
          <Button
            size="lg"
            className={cn('hidden h-11 w-full md:inline-flex', agendaButtonClass)}
            variant={session.isStarred ? 'outline' : 'default'}
            aria-pressed={session.isStarred}
            disabled={toggleStar.isPending}
            onClick={() => void handleToggleStar()}
          >
            {agendaButtonContent}
          </Button>

          <Button variant="outline" className="h-11 w-full" onClick={handleDownloadIcs}>
            <CalendarPlus />
            Add to calendar
          </Button>

          <div className="flex min-h-12 items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3">
            <div className="flex items-center gap-2">
              <Bell className="size-4 text-muted-foreground" aria-hidden="true" />
              <Label htmlFor="session-rem" className="cursor-pointer text-sm font-medium">
                Reminder 15 min before
              </Label>
            </div>
            <Switch
              id="session-rem"
              disabled={!session.isStarred || toggleReminder.isPending}
              checked={session.isStarred && session.reminderEnabled}
              onCheckedChange={(enabled) => {
                toggleReminder.mutate(
                  { sessionId: session.id, enabled },
                  { onError: (err) => toast.error(err.message) },
                )
              }}
            />
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Session changes are sent to attendees who added this session to My Agenda.
          </p>

          {/* Session Reservation controls (only when reservationRequired) */}
          {resStatus?.required && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Ticket className="size-4 text-primary" aria-hidden="true" />
                  Seat reservation
                </div>

                {resStatus.isReservedByMe ? (
                  <div className="space-y-2.5">
                    <StatusPill tone="success">
                      <Check className="size-3" aria-hidden="true" />
                      Seat reserved
                    </StatusPill>
                    <Button
                      variant="outline"
                      className="h-11 w-full border-[#F5C2C0] text-[#B42318] hover:bg-danger-soft hover:text-[#B42318]"
                      disabled={resStatus.isClosed || cancelReservation.isPending}
                      onClick={() => void handleCancelReservation()}
                    >
                      Cancel reservation
                    </Button>
                  </div>
                ) : resStatus.isClosed ? (
                  <Button variant="secondary" disabled className="h-11 w-full">
                    Reservations closed
                  </Button>
                ) : resStatus.isFull ? (
                  <Button variant="secondary" disabled className="h-11 w-full">
                    Fully reserved
                  </Button>
                ) : (
                  <Button
                    className="h-11 w-full"
                    disabled={createReservation.isPending}
                    onClick={() => void handleReserve()}
                  >
                    Reserve a seat
                  </Button>
                )}

                <p className="text-xs text-muted-foreground">
                  Reservations close 1 hour before the session.
                </p>
              </div>
            </>
          )}
        </aside>

        <section className="space-y-3 md:col-start-1">
          <h2 className="text-lg font-semibold text-foreground">About this session</h2>
          <p className="text-[0.9375rem] leading-relaxed text-foreground/90">{session.abstract}</p>
          {session.tags.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 pt-1" aria-label="Tags">
              {session.tags.map((tg) => (
                <li key={tg}>
                  <StatusPill tone="info" dot={false}>
                    #{tg}
                  </StatusPill>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3 md:col-start-1">
          <h2 className="text-lg font-semibold text-foreground">Speakers</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {session.speakers.map((sp, i) => (
              <li
                key={`${sp.name}-${i}`}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5 shadow-card"
              >
                <InitialsAvatar name={sp.name} size="lg" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-foreground">{sp.name}</div>
                  <div className="truncate text-[0.8125rem] text-muted-foreground">
                    {sp.role}
                    {sp.company ? ` · ${sp.company}` : ''}
                  </div>
                  {sp.isModerator && (
                    <StatusPill tone="neutral" dot={false} className="mt-1">
                      Moderator
                    </StatusPill>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Phone bottom action bar, sitting above the tab bar */}
      <div className="fixed inset-x-0 bottom-[calc(3.8125rem+env(safe-area-inset-bottom))] z-30 border-t border-border bg-card/95 px-4 py-2.5 shadow-raised backdrop-blur md:hidden">
        <Button
          size="lg"
          className={cn('h-12 w-full text-[0.9375rem]', agendaButtonClass)}
          variant={session.isStarred ? 'outline' : 'default'}
          aria-pressed={session.isStarred}
          disabled={toggleStar.isPending}
          onClick={() => void handleToggleStar()}
        >
          {agendaButtonContent}
        </Button>
      </div>
    </div>
  )
}

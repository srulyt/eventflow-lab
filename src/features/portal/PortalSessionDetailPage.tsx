import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  CalendarPlus,
  Clock,
  MapPin,
  Star,
  Ticket,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ErrorState, LoadingState } from '@/components/shared/StateViews'
import {
  useCancelReservation,
  useCreateReservation,
  useEventDetail,
  usePortalSessionDetail,
  useToggleSessionReminder,
  useToggleStar,
} from '@/api/hooks'
import { PRIYANKA_ATTENDEE_ID } from '@/prototype/personas'
import { formatSessionWhen } from '@/lib/time'
import { initialsFromName } from '@/lib/format'
import { downloadIcs } from '@/lib/ics'
import { usePrototypeStore } from '@/prototype/store'
import { cn } from '@/lib/utils'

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

  return (
    <div className="space-y-5">
      <Link
        to={`/portal/${eventId}/sessions`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Sessions
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Left column */}
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="bg-neutral-100 text-neutral-700 font-normal">
                {session.track}
              </Badge>
              <Badge variant="outline" className="font-normal">
                {session.format}
              </Badge>
              <Badge variant="outline" className="font-normal text-neutral-600">
                {session.level}
              </Badge>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
              {session.title}
            </h1>

            <div className="space-y-1.5 pt-1 text-sm text-neutral-700">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-neutral-400 shrink-0" />
                <span>{formatSessionWhen(session.startTime, session.endTime, timeZone)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <MapPin className="h-4 w-4 text-neutral-400 shrink-0" />
                <span>
                  {session.roomName}, Level {session.roomLevel}
                </span>
                <Link
                  to={`/portal/${eventId}/map?room=${encodeURIComponent(session.roomName)}`}
                  className="text-[#2563EB] font-medium hover:underline"
                >
                  View on venue map
                </Link>
              </div>
            </div>
          </div>

          <Separator />

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-neutral-900">About this session</h2>
            <p className="text-sm leading-relaxed text-neutral-700">{session.abstract}</p>
            {session.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {session.tags.map((tg) => (
                  <Badge key={tg} variant="secondary" className="text-xs font-normal">
                    #{tg}
                  </Badge>
                ))}
              </div>
            )}
          </section>

          <Separator />

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-neutral-900">Speakers</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {session.speakers.map((sp, i) => (
                <div
                  key={`${sp.name}-${i}`}
                  className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-white p-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-[#1D4ED8]">
                    {initialsFromName(sp.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-neutral-900 truncate">
                      {sp.name}
                      {sp.isModerator && (
                        <span className="ml-1.5 text-xs font-normal text-neutral-500">
                          (Moderator)
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-neutral-600 truncate">
                      {sp.role}
                      {sp.company ? ` · ${sp.company}` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right side card */}
        <div className="space-y-4">
          <Card className="sticky top-24">
            <CardContent className="space-y-4 p-5">
              <Button
                className={cn(
                  'w-full min-h-[44px] font-medium',
                  session.isStarred
                    ? 'bg-blue-50 text-[#1D4ED8] border border-blue-200 hover:bg-blue-100'
                    : '',
                )}
                variant={session.isStarred ? 'outline' : 'default'}
                disabled={toggleStar.isPending}
                onClick={() => void handleToggleStar()}
              >
                <Star
                  className={cn(
                    'h-4 w-4 mr-2',
                    session.isStarred ? 'fill-[#2563EB] text-[#2563EB]' : '',
                  )}
                />
                {session.isStarred ? 'Added to My Agenda' : 'Add to My Agenda'}
              </Button>

              <Button
                variant="outline"
                className="w-full min-h-[42px]"
                onClick={handleDownloadIcs}
              >
                <CalendarPlus className="h-4 w-4 mr-2" />
                Add to calendar
              </Button>

              <div className="flex items-center justify-between rounded-md border border-neutral-200 px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-neutral-500" />
                  <Label htmlFor="session-rem" className="text-sm font-normal cursor-pointer">
                    Reminder 15 min before
                  </Label>
                </div>
                <Switch
                  id="session-rem"
                  disabled={!session.isStarred || toggleReminder.isPending}
                  checked={session.isStarred && session.reminderEnabled}
                  onCheckedChange={(enabled) => {
                    toggleReminder.mutate({ sessionId: session.id, enabled }, {
                      onError: (error) => toast.error(error.message),
                    })
                  }}
                />
              </div>

              <p className="text-xs text-neutral-500 leading-relaxed">
                Session changes are sent to attendees who added this session to My Agenda.
              </p>

              {/* Session Reservation controls (only when reservationRequired) */}
              {resStatus?.required && (
                <>
                  <Separator />
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-neutral-900">
                      <Ticket className="h-4 w-4 text-[#2563EB]" />
                      Seat reservation
                    </div>

                    {resStatus.isReservedByMe ? (
                      <div className="space-y-2">
                        <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-50">
                          Seat reserved
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-red-700 border-red-200 hover:bg-red-50"
                          disabled={resStatus.isClosed || cancelReservation.isPending}
                          onClick={() => void handleCancelReservation()}
                        >
                          Cancel reservation
                        </Button>
                      </div>
                    ) : resStatus.isClosed ? (
                      <Button variant="secondary" disabled className="w-full">
                        Reservations closed
                      </Button>
                    ) : resStatus.isFull ? (
                      <Button variant="secondary" disabled className="w-full">
                        Fully reserved
                      </Button>
                    ) : (
                      <Button
                        className="w-full min-h-[42px]"
                        disabled={createReservation.isPending}
                        onClick={() => void handleReserve()}
                      >
                        Reserve a seat
                      </Button>
                    )}

                    <p className="text-xs text-neutral-500">
                      Reservations close 1 hour before the session.
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

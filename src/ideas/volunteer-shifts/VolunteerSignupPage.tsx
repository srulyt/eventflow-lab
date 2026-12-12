import { useParams } from 'react-router-dom'
import { Check, Clock, HandHeart, MapPin } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { PageHeader, StatusPill } from '@/components/shared/Page'
import { useEventDetail } from '@/api/hooks'
import { usePrototypeStore } from '@/prototype/store'
import { PERSONAS } from '@/prototype/personas'
import { formatEventDayKey, formatEventDayLong, formatEventTimeRange } from '@/lib/time'
import { useShiftSignup, useVolunteerShifts } from './api'
import type { ShiftVolunteer, VolunteerShift } from './types'

const me: ShiftVolunteer = {
  id: PERSONAS.attendee.attendeeId ?? 'reg-priyanka-shah',
  name: PERSONAS.attendee.name,
  email: PERSONAS.attendee.email,
  source: 'attendee',
}

/** Attendee Portal › Volunteer. Mobile-first card list with large tap targets. */
export default function VolunteerSignupPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const clockIso = usePrototypeStore((s) => s.clockIso)
  const { data: eventData } = useEventDetail(eventId)
  const { data: shifts, isLoading, isError, error, refetch } = useVolunteerShifts(eventId)
  const signup = useShiftSignup(eventId)
  const timeZone = eventData?.event.timeZone ?? 'America/Chicago'

  const upcoming = (shifts ?? []).filter((s) => s.endTime > clockIso)
  const mine = upcoming.filter((s) => s.volunteers.some((v) => v.id === me.id))
  const days = [...new Set(upcoming.map((s) => formatEventDayKey(s.startTime, timeZone)))]

  const toggle = async (shift: VolunteerShift, leave: boolean) => {
    try {
      await signup.mutateAsync({ shiftId: shift.id, volunteer: me, leave })
      toast.success(leave ? `You left the ${shift.role} shift` : `You’re volunteering: ${shift.role}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={eventData?.event.name}
        title="Volunteer"
        description={
          mine.length > 0
            ? `You’re signed up for ${mine.length} ${mine.length === 1 ? 'shift' : 'shifts'}. Thank you!`
            : 'Help the organizers run a great event. Pick a shift that fits around your sessions.'
        }
      />

      {isLoading ? (
        <LoadingState rows={4} label="Loading volunteer shifts" />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => void refetch()} />
      ) : upcoming.length === 0 ? (
        <EmptyState
          icon={<HandHeart />}
          title="No volunteer shifts open"
          description="The organizers haven’t posted any upcoming volunteer shifts for this event."
        />
      ) : (
        <div className="space-y-8">
          {days.map((day) => (
            <section key={day} aria-label={day}>
              <h2 className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {formatEventDayLong(upcoming.find((s) => formatEventDayKey(s.startTime, timeZone) === day)!.startTime, timeZone)}
              </h2>
              <ul className="space-y-3">
                {upcoming
                  .filter((s) => formatEventDayKey(s.startTime, timeZone) === day)
                  .map((shift) => {
                    const joined = shift.volunteers.some((v) => v.id === me.id)
                    const open = shift.needed - shift.volunteers.length
                    return (
                      <li
                        key={shift.id}
                        className={`rounded-xl border bg-card p-4 shadow-card ${joined ? 'border-primary/40 ring-1 ring-primary/20' : 'border-border'}`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1.5">
                            <h3 className="font-semibold text-foreground">{shift.role}</h3>
                            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                              <Clock className="size-4" />
                              <span className="tabular">{formatEventTimeRange(shift.startTime, shift.endTime, timeZone)}</span>
                            </p>
                            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                              <MapPin className="size-4" />
                              {shift.location}
                            </p>
                          </div>
                          {joined ? (
                            <StatusPill tone="success">You’re signed up</StatusPill>
                          ) : open > 0 ? (
                            <StatusPill tone="info">
                              {open} {open === 1 ? 'spot' : 'spots'} open
                            </StatusPill>
                          ) : (
                            <StatusPill tone="neutral">Fully staffed</StatusPill>
                          )}
                        </div>
                        <div className="mt-4">
                          {joined ? (
                            <Button
                              variant="outline"
                              className="h-11 w-full sm:w-auto"
                              disabled={signup.isPending}
                              onClick={() => void toggle(shift, true)}
                            >
                              Leave shift
                            </Button>
                          ) : (
                            <Button
                              className="h-11 w-full sm:w-auto"
                              disabled={open <= 0 || signup.isPending}
                              onClick={() => void toggle(shift, false)}
                            >
                              <Check />
                              Sign up
                            </Button>
                          )}
                        </div>
                      </li>
                    )
                  })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Bell, Calendar, Download, MapPin, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { PageHeader, StatusPill, TrackBadge } from '@/components/shared/Page'
import {
  useEventDetail,
  useMyAgenda,
  useToggleSessionReminder,
  useToggleStar,
  useUpdateAttendeePreferences,
} from '@/api/hooks'
import { PRIYANKA_ATTENDEE_ID } from '@/prototype/personas'
import {
  formatEventDayKey,
  formatEventDayLong,
  formatEventTime,
  localToUtcIso,
  tzShortLabel,
} from '@/lib/time'
import { downloadIcs } from '@/lib/ics'
import { usePrototypeStore } from '@/prototype/store'
import {
  AgendaOverlapBanner,
  AgendaOverlapCardBadge,
} from '@/ideas/agenda-overlap-warning/AgendaOverlapWarning'
import { findOverlappingSessionIds } from '@/ideas/agenda-overlap-warning/overlapUtils'
import { DayChips } from './portal-ui'

export function PortalAgendaPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { clockIso, flags } = usePrototypeStore()
  const [selectedDay, setSelectedDay] = useState<string>('all')

  const { data: eventData } = useEventDetail(eventId)
  const {
    data: agenda,
    isLoading,
    isError,
    error,
    refetch,
  } = useMyAgenda(eventId, PRIYANKA_ATTENDEE_ID)

  const toggleStar = useToggleStar(eventId ?? '', PRIYANKA_ATTENDEE_ID)
  const toggleReminder = useToggleSessionReminder(eventId ?? '', PRIYANKA_ATTENDEE_ID)
  const updatePrefs = useUpdateAttendeePreferences(eventId ?? '', PRIYANKA_ATTENDEE_ID)

  const event = eventData?.event
  const timeZone = event?.timeZone ?? 'America/Chicago'
  const overlapVariant = String(flags['agenda-overlap-warning'] ?? 'off')

  const sessions = useMemo(() => agenda?.sessions ?? [], [agenda?.sessions])
  const days = useMemo(() => {
    const set = new Set<string>()
    for (const s of sessions) {
      set.add(formatEventDayKey(s.startTime, timeZone))
    }
    return Array.from(set).sort()
  }, [sessions, timeZone])

  const visibleSessions = useMemo(() => {
    if (selectedDay === 'all') return sessions
    return sessions.filter((s) => formatEventDayKey(s.startTime, timeZone) === selectedDay)
  }, [sessions, selectedDay, timeZone])

  const groupedByDay = useMemo(() => {
    const map = new Map<string, typeof visibleSessions>()
    for (const s of visibleSessions) {
      const k = formatEventDayKey(s.startTime, timeZone)
      const list = map.get(k) ?? []
      list.push(s)
      map.set(k, list)
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [visibleSessions, timeZone])

  const handleExportCalendar = () => {
    if (sessions.length === 0) return
    downloadIcs(
      `${event?.name ?? 'EventFlow'} — My Agenda`,
      sessions.map((s) => ({
        uid: s.id,
        title: s.title,
        description: s.abstract,
        location: `${s.roomName} (${s.roomLevel}), ${event?.venueName ?? ''}`,
        startUtcIso: s.startTime,
        endUtcIso: s.endTime,
        reminderMinutesBefore: s.reminderEnabled && agenda?.attendee?.remindersEnabled ? 15 : undefined,
      })),
      `${event?.slug ?? 'my-agenda'}.ics`,
      clockIso,
    )
    toast.success(`Exported ${sessions.length} starred sessions to .ics`)
  }

  if (isLoading) return <LoadingState rows={5} label="Loading My Agenda" />
  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  const headerDayLabel =
    selectedDay === 'all'
      ? 'All days'
      : formatEventDayLong(localToUtcIso(selectedDay, '12:00', timeZone), timeZone)

  return (
    <div>
      <PageHeader
        eyebrow={event?.name}
        title="My Agenda"
        description={`${sessions.length} starred ${sessions.length === 1 ? 'session' : 'sessions'} | ${headerDayLabel}`}
        className="mb-4"
        actions={
          <>
            <div className="flex min-h-11 items-center gap-2.5 rounded-lg border border-border bg-card px-3 shadow-card">
              <Bell className="size-4 text-muted-foreground" aria-hidden="true" />
              <Label htmlFor="global-reminders" className="cursor-pointer text-sm font-medium">
                Reminders
              </Label>
              <Switch
                id="global-reminders"
                checked={agenda?.attendee?.remindersEnabled ?? true}
                disabled={!agenda?.attendee || updatePrefs.isPending}
                onCheckedChange={(checked) => {
                  updatePrefs.mutate(
                    { remindersEnabled: checked },
                    {
                      onSuccess: () =>
                        toast.success(
                          checked ? 'Session reminders turned on' : 'Session reminders turned off',
                        ),
                      onError: (err) => toast.error(err.message),
                    },
                  )
                }}
              />
            </div>

            <Button
              className="h-11 sm:h-9"
              disabled={sessions.length === 0}
              onClick={handleExportCalendar}
            >
              <Download />
              Export to calendar
            </Button>
          </>
        }
      />

      {days.length > 0 && (
        <DayChips
          className="mb-5"
          days={days}
          value={selectedDay}
          onChange={setSelectedDay}
          timeZone={timeZone}
          label="Filter agenda by day"
        />
      )}

      {sessions.length === 0 ? (
        <EmptyState
          icon={<Calendar />}
          title="Your agenda is empty"
          description="Star sessions in the catalog to build your personal agenda, then export it to your calendar."
          action={
            <Button asChild className="h-11 sm:h-9">
              <Link to={`/portal/${eventId}/sessions`}>Browse sessions</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          {groupedByDay.map(([dayKey, daySessions]) => {
            const dayTitle = formatEventDayLong(localToUtcIso(dayKey, '12:00', timeZone), timeZone)
            const overlapMap =
              overlapVariant === 'variant-b' ? findOverlappingSessionIds(daySessions) : null

            return (
              <section key={dayKey} className="space-y-3">
                <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {dayTitle}
                </h2>

                {/* Example Idea Flag — Variant A (OFF by default in Dec 2026 baseline) */}
                {overlapVariant === 'variant-a' && (
                  <AgendaOverlapBanner sessions={daySessions} dayLabel={dayTitle} />
                )}

                <ol>
                  {daySessions.map((s) => (
                    <li key={s.id} className="group/item flex gap-2.5 sm:gap-4">
                      <div className="w-12 shrink-0 pt-4 text-right sm:w-14">
                        <div className="tabular text-[0.9375rem] leading-none font-semibold text-foreground">
                          {formatEventTime(s.startTime, timeZone)}
                        </div>
                        <div className="tabular mt-1 text-xs text-muted-foreground">
                          {formatEventTime(s.endTime, timeZone)}
                        </div>
                      </div>

                      <div aria-hidden="true" className="relative w-3 shrink-0">
                        <span className="absolute top-0 -bottom-3 left-1/2 w-px -translate-x-1/2 bg-border-strong group-first/item:top-5 group-last/item:bottom-auto group-last/item:h-5" />
                        <span className="relative mt-4 block size-3 rounded-full border-2 border-primary bg-card" />
                      </div>

                      <div className="mb-3 min-w-0 flex-1 rounded-xl border border-border border-l-4 border-l-primary bg-card p-4 shadow-card">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/portal/${eventId}/sessions/${s.id}`}
                            className="rounded text-[0.9375rem] leading-snug font-semibold text-foreground hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            {s.title}
                          </Link>
                          <Button
                            type="button"
                            variant="ghost"
                            className="-mt-2 -mr-2.5 -mb-2 size-11 shrink-0 rounded-full"
                            aria-label="Remove from My Agenda"
                            disabled={toggleStar.isPending}
                            onClick={() => {
                              toggleStar.mutate(
                                { sessionId: s.id, star: false },
                                {
                                  onSuccess: () =>
                                    toast.success(`Removed "${s.title}" from My Agenda`),
                                  onError: (err) => toast.error(err.message),
                                },
                              )
                            }}
                          >
                            <Star className="size-6 fill-primary text-primary" />
                          </Button>
                        </div>

                        <div className="mt-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.8125rem] text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3.5" aria-hidden="true" />
                              {s.roomName} ({s.roomLevel})
                            </span>
                            <TrackBadge track={s.track} tracks={event?.tracks} />
                          </div>

                          <div className="mt-2 flex min-h-11 items-center gap-2.5 border-t border-border/80 pt-2 sm:mt-0 sm:border-t-0 sm:pt-0">
                            <Switch
                              id={`rem-${s.id}`}
                              checked={s.reminderEnabled}
                              onCheckedChange={(enabled) => {
                                toggleReminder.mutate(
                                  { sessionId: s.id, enabled },
                                  { onError: (err) => toast.error(err.message) },
                                )
                              }}
                            />
                            <Label
                              htmlFor={`rem-${s.id}`}
                              className="cursor-pointer text-[0.8125rem] whitespace-nowrap text-muted-foreground"
                            >
                              Reminder 15 min before
                            </Label>
                          </div>
                        </div>

                        {(s.reservationStatus?.isReservedByMe || overlapVariant === 'variant-b') && (
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            {s.reservationStatus?.isReservedByMe && (
                              <StatusPill tone="success">Seat reserved</StatusPill>
                            )}
                            {/* Example Idea Flag — Variant B (OFF by default in Dec 2026 baseline) */}
                            {overlapVariant === 'variant-b' && (
                              <AgendaOverlapCardBadge conflictingTitles={overlapMap?.get(s.id)} />
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )
          })}
        </div>
      )}

      {/* Required footnote */}
      <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
        Times shown in event time ({tzShortLabel(timeZone)}). Starred sessions sync to your calendar
        when you export.
      </p>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Bell, Calendar, Download, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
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
  formatEventDayShort,
  formatEventTimeRange,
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
import { cn } from '@/lib/utils'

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
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-950">My Agenda</h1>
          <p className="mt-1 text-sm text-neutral-600">
            {sessions.length} starred {sessions.length === 1 ? 'session' : 'sessions'} |{' '}
            {headerDayLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-1.5">
            <Bell className="h-4 w-4 text-neutral-500" />
            <Label htmlFor="global-reminders" className="text-xs font-medium cursor-pointer">
              Reminders
            </Label>
            <Switch
              id="global-reminders"
              checked={agenda?.attendee?.remindersEnabled ?? true}
              disabled={!agenda?.attendee || updatePrefs.isPending}
              onCheckedChange={(checked) => {
                updatePrefs.mutate({ remindersEnabled: checked }, {
                  onSuccess: () => toast.success(checked ? 'Session reminders turned on' : 'Session reminders turned off'),
                  onError: (error) => toast.error(error.message),
                })
              }}
            />
          </div>

          <Button
            size="sm"
            disabled={sessions.length === 0}
            onClick={handleExportCalendar}
          >
            <Download className="h-4 w-4 mr-1.5" />
            Export to calendar
          </Button>
        </div>
      </div>

      {/* Day chips */}
      {days.length > 0 && (
        <div role="group" aria-label="Filter agenda by day" className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={selectedDay === 'all'}
            onClick={() => setSelectedDay('all')}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-medium transition min-h-[34px]',
              selectedDay === 'all'
                ? 'bg-[#2563EB] text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200',
            )}
          >
            All days
          </button>
          {days.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={selectedDay === d}
              onClick={() => setSelectedDay(d)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-medium transition min-h-[34px]',
                selectedDay === d
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200',
              )}
            >
              {formatEventDayShort(localToUtcIso(d, '12:00', timeZone), timeZone)}
            </button>
          ))}
        </div>
      )}

      {/* Starred session cards */}
      {sessions.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-9 w-9 text-neutral-400" />}
          title="No starred sessions yet"
          description="Star sessions from the catalog to build your personal agenda and export it to your calendar."
          action={
            <Button size="sm" asChild>
              <Link to={`/portal/${eventId}/sessions`}>Browse sessions</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {groupedByDay.map(([dayKey, daySessions]) => {
            const dayTitle = formatEventDayLong(localToUtcIso(dayKey, '12:00', timeZone), timeZone)
            const overlapMap =
              overlapVariant === 'variant-b' ? findOverlappingSessionIds(daySessions) : null

            return (
              <section key={dayKey} className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
                  {dayTitle}
                </h2>

                {/* Example Idea Flag — Variant A (OFF by default in Dec 2026 baseline) */}
                {overlapVariant === 'variant-a' && (
                  <AgendaOverlapBanner sessions={daySessions} dayLabel={dayTitle} />
                )}

                <div className="space-y-2.5">
                  {daySessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-neutral-200 border-l-4 border-l-[#2563EB] bg-white p-4 shadow-2xs"
                    >
                      <div className="w-32 shrink-0 text-sm font-semibold text-neutral-900 tabular-nums">
                        {formatEventTimeRange(s.startTime, s.endTime, timeZone)}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <Link
                          to={`/portal/${eventId}/sessions/${s.id}`}
                          className="text-base font-semibold text-neutral-950 hover:text-[#2563EB] hover:underline"
                        >
                          {s.title}
                        </Link>
                        <div className="text-xs text-neutral-600">
                          {s.roomName} ({s.roomLevel}) | {s.track}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {s.reservationStatus?.isReservedByMe && (
                            <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-50 text-[11px]">
                              Seat reserved
                            </Badge>
                          )}
                          {/* Example Idea Flag — Variant B (OFF by default in Dec 2026 baseline) */}
                          {overlapVariant === 'variant-b' && (
                            <AgendaOverlapCardBadge conflictingTitles={overlapMap?.get(s.id)} />
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100">
                        <div className="flex items-center gap-1.5">
                          <Switch
                            id={`rem-${s.id}`}
                            checked={s.reminderEnabled}
                            onCheckedChange={(enabled) => {
                              toggleReminder.mutate({ sessionId: s.id, enabled }, {
                                onError: (error) => toast.error(error.message),
                              })
                            }}
                          />
                          <Label
                            htmlFor={`rem-${s.id}`}
                            className="text-xs text-neutral-600 cursor-pointer whitespace-nowrap"
                          >
                            Reminder 15 min before
                          </Label>
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-10 w-10 rounded-full"
                          aria-label="Remove from My Agenda"
                          onClick={() => {
                            toggleStar.mutate({ sessionId: s.id, star: false }, {
                              onSuccess: () => toast.success(`Removed "${s.title}" from My Agenda`),
                              onError: (error) => toast.error(error.message),
                            })
                          }}
                        >
                          <Star className="h-5 w-5 fill-[#2563EB] text-[#2563EB]" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      )}

      {/* Required footnote */}
      <p className="text-xs text-neutral-500">
        Times shown in event time ({tzShortLabel(timeZone)}). Starred sessions sync to your calendar
        when you export.
      </p>
    </div>
  )
}

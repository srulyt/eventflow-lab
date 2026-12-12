import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarClock, Search, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import {
  useEventDetail,
  usePortalSessions,
  useToggleStar,
} from '@/api/hooks'
import { PRIYANKA_ATTENDEE_ID } from '@/mocks/seed/dataops2027'
import {
  formatEventDateTimeFull,
  formatEventDayKey,
  formatEventDayShort,
  formatEventTimeRange,
  localToUtcIso,
} from '@/lib/time'
import { cn } from '@/lib/utils'

export function PortalSessionsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [searchQuery, setSearchQuery] = useState('')
  const [trackFilter, setTrackFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState('all')
  const [dayFilter, setDayFilter] = useState('all')

  const { data: eventData } = useEventDetail(eventId)
  const { data: allData } = usePortalSessions(eventId, PRIYANKA_ATTENDEE_ID)
  const {
    data: filteredData,
    isLoading,
    isError,
    error,
    refetch,
  } = usePortalSessions(eventId, PRIYANKA_ATTENDEE_ID, {
    q: searchQuery,
    track: trackFilter,
    tag: tagFilter,
    day: dayFilter,
  })

  const toggleStar = useToggleStar(eventId ?? '', PRIYANKA_ATTENDEE_ID)

  const event = eventData?.event
  const timeZone = event?.timeZone ?? 'America/Chicago'

  const { days, allTags, totalCount } = useMemo(() => {
    const list = allData?.sessions ?? []
    const dSet = new Set<string>()
    const tSet = new Set<string>()
    for (const s of list) {
      dSet.add(formatEventDayKey(s.startTime, timeZone))
      for (const tg of s.tags) tSet.add(tg)
    }
    return {
      days: Array.from(dSet).sort(),
      allTags: Array.from(tSet).sort(),
      totalCount: list.length,
    }
  }, [allData, timeZone])

  const handleToggleStar = async (sessionId: string, currentlyStarred: boolean, title: string) => {
    try {
      await toggleStar.mutateAsync({ sessionId, star: !currentlyStarred })
      toast.success(
        currentlyStarred ? `Removed "${title}" from My Agenda` : `Added "${title}" to My Agenda`,
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update My Agenda')
    }
  }

  if (isLoading) return <LoadingState rows={8} label="Loading sessions" />
  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  if (filteredData && !filteredData.catalogVisible) {
    return (
      <EmptyState
        icon={<CalendarClock className="h-9 w-9 text-[#2563EB]" />}
        title="Session catalog is not open yet"
        description={
          filteredData.catalogPublishedAt
            ? `Agenda planning opens to attendees ${formatEventDateTimeFull(filteredData.catalogPublishedAt, timeZone)}.`
            : 'The organizer has not published the session schedule yet.'
        }
      />
    )
  }

  const sessions = filteredData?.sessions ?? []
  const trackCount = event?.trackCount ?? event?.tracks.length ?? 0

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-neutral-950">Sessions</h1>
        <p className="mt-1 text-sm text-neutral-600">
          {totalCount} {totalCount === 1 ? 'session' : 'sessions'} | {trackCount}{' '}
          {trackCount === 1 ? 'track' : 'tracks'}
        </p>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search session titles"
              aria-label="Search session titles"
              className="pl-9 h-10"
            />
          </div>

          <Select value={trackFilter} onValueChange={setTrackFilter}>
            <SelectTrigger className="h-10" aria-label="Filter by track">
              <SelectValue placeholder="All tracks" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tracks</SelectItem>
              {(event?.tracks ?? []).map((tr) => (
                <SelectItem key={tr} value={tr}>
                  {tr}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={tagFilter} onValueChange={setTagFilter}>
            <SelectTrigger className="h-10" aria-label="Filter by tag">
              <SelectValue placeholder="All tags" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tags</SelectItem>
              {allTags.map((tg) => (
                <SelectItem key={tg} value={tg}>
                  {tg}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Day chips */}
        <div
          role="group"
          aria-label="Filter by day"
          className="flex flex-wrap items-center gap-2 pt-1"
        >
          <button
            type="button"
            aria-pressed={dayFilter === 'all'}
            onClick={() => setDayFilter('all')}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-medium transition min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]',
              dayFilter === 'all'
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
              aria-pressed={dayFilter === d}
              onClick={() => setDayFilter(d)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-medium transition min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]',
                dayFilter === d
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200',
              )}
            >
              {formatEventDayShort(localToUtcIso(d, '12:00', timeZone), timeZone)}
            </button>
          ))}

          <span
            aria-live="polite"
            className="ml-auto text-xs text-neutral-500"
          >
            Showing {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
          </span>
        </div>
      </div>

      {/* Results */}
      {sessions.length === 0 ? (
        <EmptyState
          title={
            searchQuery.trim()
              ? `No sessions match “${searchQuery.trim()}”`
              : 'No sessions match these filters'
          }
          description="Try a different title keyword or clear your track, tag, or day filters."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('')
                setTrackFilter('all')
                setTagFilter('all')
                setDayFilter('all')
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-200 overflow-hidden">
          <div className="hidden sm:grid sm:grid-cols-[120px_1fr_140px_100px] gap-4 bg-neutral-50 px-4 py-2.5 text-xs font-medium text-neutral-500">
            <div>Time</div>
            <div>Session</div>
            <div>Room</div>
            <div className="text-right">My Agenda</div>
          </div>

          {sessions.map((s) => (
            <div
              key={s.id}
              className="grid grid-cols-1 sm:grid-cols-[120px_1fr_140px_100px] items-start sm:items-center gap-2 sm:gap-4 px-4 py-3.5 hover:bg-neutral-50/80 transition"
            >
              <div className="text-xs text-neutral-600 tabular-nums">
                <div className="font-medium text-neutral-900">
                  {formatEventTimeRange(s.startTime, s.endTime, timeZone)}
                </div>
                <div className="text-[11px] text-neutral-500">
                  {formatEventDayShort(s.startTime, timeZone)}
                </div>
              </div>

              <div className="min-w-0 space-y-1">
                <Link
                  to={`/portal/${eventId}/sessions/${s.id}`}
                  className="text-sm font-semibold text-neutral-950 hover:text-[#2563EB] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded"
                >
                  {s.title}
                </Link>
                <div className="text-xs text-neutral-500">
                  Speakers and abstract on session page
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <Badge
                    variant="secondary"
                    className="bg-neutral-100 text-neutral-700 font-normal text-[11px]"
                  >
                    {s.track}
                  </Badge>
                  {s.reservationStatus?.required && (
                    <Badge
                      variant="outline"
                      className={
                        s.reservationStatus.isReservedByMe
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 text-[11px]'
                          : s.reservationStatus.isFull
                            ? 'border-amber-300 bg-amber-50 text-amber-900 text-[11px]'
                            : 'border-blue-200 bg-blue-50 text-[#1D4ED8] text-[11px]'
                      }
                    >
                      {s.reservationStatus.isReservedByMe
                        ? 'Reserved'
                        : s.reservationStatus.isFull
                          ? 'Fully reserved'
                          : 'Reservation required'}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="text-xs sm:text-sm text-neutral-700">
                {s.roomName}
                <span className="text-xs text-neutral-400"> ({s.roomLevel})</span>
              </div>

              <div className="flex sm:justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-full"
                  aria-label={s.isStarred ? 'Remove from My Agenda' : 'Add to My Agenda'}
                  aria-pressed={s.isStarred}
                  onClick={() => void handleToggleStar(s.id, s.isStarred, s.title)}
                >
                  <Star
                    className={cn(
                      'h-5 w-5 transition',
                      s.isStarred
                        ? 'fill-[#2563EB] text-[#2563EB]'
                        : 'text-neutral-400 hover:text-[#2563EB]',
                    )}
                  />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

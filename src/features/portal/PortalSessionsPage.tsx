import { useMemo, useState, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarClock, Clock, MapPin, Search, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { PageHeader, StatusPill, TrackBadge } from '@/components/shared/Page'
import {
  useEventDetail,
  usePortalSessions,
  useToggleStar,
} from '@/api/hooks'
import type { PortalSessionDto } from '@/api/types'
import { PRIYANKA_ATTENDEE_ID } from '@/prototype/personas'
import {
  formatEventDateTimeFull,
  formatEventDayKey,
  formatEventDayShort,
  formatEventTime,
  formatEventTimeRange,
} from '@/lib/time'
import { cn } from '@/lib/utils'
import { DayChips } from './portal-ui'
import { useElementHeight } from './useElementHeight'

export function PortalSessionsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [searchQuery, setSearchQuery] = useState('')
  const [trackFilter, setTrackFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState('all')
  const [dayFilter, setDayFilter] = useState('all')
  const { ref: filterRef, height: filterHeight } = useElementHeight<HTMLDivElement>()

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

  const sessions = useMemo(() => filteredData?.sessions ?? [], [filteredData?.sessions])

  const slots = useMemo(() => {
    const map = new Map<string, PortalSessionDto[]>()
    for (const s of sessions) {
      const list = map.get(s.startTime) ?? []
      list.push(s)
      map.set(s.startTime, list)
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [sessions])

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
        icon={<CalendarClock />}
        title="Session catalog is not open yet"
        description={
          filteredData.catalogPublishedAt
            ? `Agenda planning opens to attendees ${formatEventDateTimeFull(filteredData.catalogPublishedAt, timeZone)}.`
            : 'The organizer has not published the session schedule yet.'
        }
      />
    )
  }

  const trackCount = event?.trackCount ?? event?.tracks.length ?? 0
  const showDayInSlot = dayFilter === 'all' && days.length > 1
  const hasActiveFilters =
    searchQuery.trim() !== '' || trackFilter !== 'all' || tagFilter !== 'all' || dayFilter !== 'all'

  const resetFilters = () => {
    setSearchQuery('')
    setTrackFilter('all')
    setTagFilter('all')
    setDayFilter('all')
  }

  return (
    <div style={{ '--filter-h': `${filterHeight}px` } as CSSProperties}>
      <PageHeader
        eyebrow={event?.name}
        title="Sessions"
        description={`${totalCount} ${totalCount === 1 ? 'session' : 'sessions'} | ${trackCount} ${trackCount === 1 ? 'track' : 'tracks'}`}
        className="mb-4"
      />

      {/* Sticky filter area */}
      <div
        ref={filterRef}
        className="sticky top-[calc(var(--proto-offset,0px)+3.4rem)] z-20 -mx-4 border-b border-border/70 bg-background px-4 pt-2 pb-3 sm:-mx-6 sm:px-6 md:top-[calc(var(--proto-offset,0px)+6.2rem)]"
      >
        <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search session titles"
              aria-label="Search session titles"
              className="h-11 bg-card pl-9 text-base sm:h-10 sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:col-span-2">
            <Select value={trackFilter} onValueChange={setTrackFilter}>
              <SelectTrigger className="h-11 w-full bg-card sm:h-10" aria-label="Filter by track">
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
              <SelectTrigger className="h-11 w-full bg-card sm:h-10" aria-label="Filter by tag">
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
        </div>

        <div className="mt-2.5 flex items-center gap-3">
          <DayChips
            className="min-w-0 flex-1"
            days={days}
            value={dayFilter}
            onChange={setDayFilter}
            timeZone={timeZone}
            label="Filter by day"
          />
        </div>
        <span aria-live="polite" className="mt-1 block text-xs text-muted-foreground">
          Showing {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
        </span>
      </div>

      {/* Results */}
      {sessions.length === 0 ? (
        <EmptyState
          className="mt-5"
          icon={<Search />}
          title={
            searchQuery.trim()
              ? `No sessions match “${searchQuery.trim()}”`
              : 'No sessions match these filters'
          }
          description="Try a different title keyword or clear your track, tag, or day filters."
          action={
            hasActiveFilters ? (
              <Button variant="outline" className="h-11 sm:h-9" onClick={resetFilters}>
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="mt-2 space-y-1 pb-2">
          {slots.map(([startTime, slotSessions]) => {
            const count = slotSessions.length
            const label = `${formatEventTime(startTime, timeZone)} · ${count} ${count === 1 ? 'session' : 'sessions'}`
            return (
              <section key={startTime} aria-label={`Sessions starting at ${formatEventTime(startTime, timeZone)}`}>
                <h2 className="sticky top-[calc(var(--proto-offset,0px)+3.4rem+var(--filter-h))] z-10 -mx-4 bg-background px-4 py-2.5 text-[0.8125rem] font-semibold text-muted-foreground sm:-mx-6 sm:px-6 md:top-[calc(var(--proto-offset,0px)+6.2rem+var(--filter-h))]">
                  <Clock className="mr-1.5 mb-0.5 inline size-3.5" aria-hidden="true" />
                  {showDayInSlot && (
                    <span className="font-medium">{formatEventDayShort(startTime, timeZone)} · </span>
                  )}
                  <span className="tabular text-foreground">{label}</span>
                </h2>
                <ul className="divide-y divide-border/80 overflow-hidden rounded-xl border border-border bg-card shadow-card">
                  {slotSessions.map((s) => (
                    <li
                      key={s.id}
                      className={cn('flex items-start gap-1 pr-2', s.isStarred && 'bg-accent/40')}
                    >
                      <Link
                        to={`/portal/${eventId}/sessions/${s.id}`}
                        className="group min-h-16 min-w-0 flex-1 space-y-1.5 px-4 py-3.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
                      >
                        <div className="text-[0.9375rem] leading-snug font-semibold text-foreground group-hover:text-primary">
                          {s.title}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Speakers and abstract on session page
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5 text-[0.8125rem] text-muted-foreground">
                          <TrackBadge track={s.track} tracks={event?.tracks} />
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5" aria-hidden="true" />
                            {s.roomName}
                            <span className="text-muted-foreground/80">({s.roomLevel})</span>
                          </span>
                          <span className="tabular">
                            {formatEventTimeRange(s.startTime, s.endTime, timeZone)}
                          </span>
                          {s.reservationStatus?.required && (
                            <StatusPill
                              tone={
                                s.reservationStatus.isReservedByMe
                                  ? 'success'
                                  : s.reservationStatus.isFull
                                    ? 'warning'
                                    : 'info'
                              }
                            >
                              {s.reservationStatus.isReservedByMe
                                ? 'Reserved'
                                : s.reservationStatus.isFull
                                  ? 'Fully reserved'
                                  : 'Reservation required'}
                            </StatusPill>
                          )}
                        </div>
                      </Link>

                      <Button
                        type="button"
                        variant="ghost"
                        className="mt-1.5 size-11 shrink-0 rounded-full"
                        aria-label={s.isStarred ? 'Remove from My Agenda' : 'Add to My Agenda'}
                        aria-pressed={s.isStarred}
                        onClick={() => void handleToggleStar(s.id, s.isStarred, s.title)}
                      >
                        <Star
                          className={cn(
                            'size-6 transition',
                            s.isStarred ? 'fill-primary text-primary' : 'text-muted-foreground',
                          )}
                        />
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

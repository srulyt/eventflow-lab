import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { CalendarClock, ChevronRight, Info, Ticket } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  InitialsAvatar,
  MeterBar,
  PageHeader,
  StatCard,
  StatusPill,
  TrackBadge,
} from '@/components/shared/Page'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { useEventDetail, useEventReservations, type EventReservationRow } from '@/api/hooks'
import { formatNumber } from '@/lib/format'
import { formatEventDayShort, formatEventTimeRange } from '@/lib/time'
import { STICKY_HEAD, TABLE_SCROLL } from './tableStyles'

function ReservationStatus({ row }: { row: EventReservationRow }) {
  if (row.is_closed) return <StatusPill tone="neutral">Closed</StatusPill>
  if (row.is_full) return <StatusPill tone="warning">Fully reserved</StatusPill>
  return <StatusPill tone="success">Open</StatusPill>
}

function AddonLabel() {
  return <StatusPill tone="info" dot={false}>Enterprise add-on</StatusPill>
}

export function OrganizerReservationsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const { data: eventData } = useEventDetail(eventId)
  const hasAddon = eventData?.account.hasReservationsAddon ?? false
  const { data, isLoading, isError, error, refetch } = useEventReservations(eventId, hasAddon)

  const timeZone = eventData?.event.timeZone ?? 'America/Chicago'

  if (!eventData) return <LoadingState rows={5} label="Loading reservations" />

  const header = (
    <PageHeader
      eyebrow={eventData.event.name}
      title="Reservations"
      titleAdornment={<AddonLabel />}
      description="Sessions with seat reservations enabled. Seats are allocated up to room capacity and close 1 hour before each session."
    />
  )

  if (!hasAddon) {
    return (
      <div>
        {header}
        <EmptyState
          icon={<Ticket />}
          title="Session Reservations add-on not enabled"
          description="Session Reservations is an Enterprise add-on ($12,000/yr). Contact your EventFlow account team to enable seat reservations."
        />
      </div>
    )
  }

  const rows = data ?? []
  const selected = rows.find((r) => r.session_id === selectedId) ?? null
  const totalReserved = rows.reduce((sum, r) => sum + r.reserved, 0)
  const totalCapacity = rows.reduce((sum, r) => sum + (r.room_capacity ?? 0), 0)
  const fullCount = rows.filter((r) => r.is_full).length
  const closedCount = rows.filter((r) => r.is_closed).length

  return (
    <div>
      {header}

      <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-[#CFE0FF] bg-accent px-4 py-3 text-sm text-accent-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          <span className="font-semibold">No waitlist.</span> There is no session waitlist, and no-show seats are
          not released.
        </p>
      </div>

      {isLoading ? (
        <LoadingState rows={6} label="Loading reservation sessions" />
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Ticket />}
          title="No sessions require reservations"
          description='Edit any session with a room capacity and turn on "Reservation required", or load Scenario 5 ("Reservations on") from the Demo Panel.'
        />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Reservation sessions" value={formatNumber(rows.length)} icon={<CalendarClock />} />
            <StatCard
              label="Seats reserved"
              value={formatNumber(totalReserved)}
              icon={<Ticket />}
              progress={totalCapacity > 0 ? Math.round((totalReserved / totalCapacity) * 100) : 0}
              hint={`of ${formatNumber(totalCapacity)} total seats`}
            />
            <StatCard label="Fully reserved" value={formatNumber(fullCount)} tone="warning" />
            <StatCard label="Closed" value={formatNumber(closedCount)} hint="Within 1 hour of start" />
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <Table containerClassName={TABLE_SCROLL}>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={STICKY_HEAD}>Session</TableHead>
                  <TableHead className={STICKY_HEAD}>Time</TableHead>
                  <TableHead className={STICKY_HEAD}>Room</TableHead>
                  <TableHead className={`${STICKY_HEAD} min-w-52`}>Reserved / Capacity</TableHead>
                  <TableHead className={`${STICKY_HEAD} text-right`}>Seats remaining</TableHead>
                  <TableHead className={STICKY_HEAD}>Status</TableHead>
                  <TableHead className={`${STICKY_HEAD} w-10`}>
                    <span className="sr-only">View attendees</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const capacity = row.room_capacity ?? 0
                  return (
                    <TableRow
                      key={row.session_id}
                      className="cursor-pointer"
                      data-state={selectedId === row.session_id ? 'selected' : undefined}
                      onClick={() => setSelectedId(row.session_id)}
                    >
                      <TableCell className="max-w-72 py-3 whitespace-normal">
                        <button
                          type="button"
                          className="rounded text-left text-sm font-medium text-foreground hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedId(row.session_id)
                          }}
                        >
                          {row.session.title}
                        </button>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <TrackBadge track={row.session.track} tracks={eventData.event.tracks} />
                          <span>{row.session.format}</span>
                        </div>
                      </TableCell>
                      <TableCell className="tabular text-xs">
                        <div className="text-sm text-foreground">
                          {formatEventTimeRange(row.session.startTime, row.session.endTime, timeZone)}
                        </div>
                        <div className="text-muted-foreground">
                          {formatEventDayShort(row.session.startTime, timeZone)}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{row.session.roomName}</TableCell>
                      <TableCell>
                        <div className="tabular mb-1.5 text-sm">
                          <span className="font-semibold text-foreground">{formatNumber(row.reserved)}</span>
                          <span className="text-muted-foreground"> / {row.room_capacity ?? '—'}</span>
                        </div>
                        <MeterBar
                          value={row.reserved}
                          max={capacity}
                          tone={row.is_closed ? 'muted' : row.is_full ? 'warning' : 'primary'}
                          label={`${row.session.title}: ${row.reserved} of ${capacity} seats reserved`}
                        />
                      </TableCell>
                      <TableCell className="tabular text-right text-sm font-semibold">
                        {formatNumber(row.seats_remaining)}
                      </TableCell>
                      <TableCell>
                        <ReservationStatus row={row} />
                      </TableCell>
                      <TableCell>
                        <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <Sheet open={Boolean(selected)} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
          {selected && (
            <>
              <div className="space-y-2 border-b border-border px-5 pt-5 pr-14 pb-4">
                <ReservationStatus row={selected} />
                <SheetTitle className="text-lg leading-snug font-semibold">{selected.session.title}</SheetTitle>
                <SheetDescription>
                  {formatEventDayShort(selected.session.startTime, timeZone)} ·{' '}
                  {formatEventTimeRange(selected.session.startTime, selected.session.endTime, timeZone)} ·{' '}
                  {selected.session.roomName}
                </SheetDescription>
                <div className="pt-2">
                  <div className="tabular mb-1.5 flex justify-between text-sm">
                    <span>
                      <span className="font-semibold">{formatNumber(selected.reserved)}</span>
                      <span className="text-muted-foreground"> / {selected.room_capacity ?? '—'} reserved</span>
                    </span>
                    <span className="text-muted-foreground">{formatNumber(selected.seats_remaining)} left</span>
                  </div>
                  <MeterBar
                    value={selected.reserved}
                    max={selected.room_capacity ?? 0}
                    tone={selected.is_closed ? 'muted' : selected.is_full ? 'warning' : 'primary'}
                    label="Seats reserved"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4">
                <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Reserved attendees ({selected.attendees.length})
                </h3>
                {selected.attendees.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border-strong px-4 py-8 text-center text-sm text-muted-foreground">
                    No attendees have reserved a seat yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-border/80">
                    {selected.attendees.map((att) => (
                      <li key={att.id} className="flex items-center gap-3 py-2.5">
                        <InitialsAvatar name={att.attendeeName} />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-foreground">{att.attendeeName}</div>
                          <div className="truncate text-xs text-muted-foreground">
                            {att.attendeeCompany} · {att.attendeeEmail}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-t border-border px-5 py-3">
                <Button variant="outline" className="w-full" onClick={() => setSelectedId(null)}>
                  Close
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

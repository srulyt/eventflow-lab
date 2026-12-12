import { Fragment, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ChevronDown, ChevronRight, Ticket } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { useEventDetail, useEventReservations } from '@/api/hooks'
import { formatEventDayShort, formatEventTimeRange } from '@/lib/time'

export function OrganizerReservationsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const { data: eventData } = useEventDetail(eventId)
  const hasAddon = eventData?.account.hasReservationsAddon ?? false
  const { data, isLoading, isError, error, refetch } = useEventReservations(eventId, hasAddon)

  const timeZone = eventData?.event.timeZone ?? 'America/Chicago'

  if (!eventData) return <LoadingState rows={5} label="Loading reservations" />
  if (!hasAddon) {
    return (
      <EmptyState
        icon={<Ticket className="h-9 w-9 text-neutral-400" />}
        title="Session Reservations add-on not enabled"
        description="Session Reservations is an Enterprise add-on ($12,000/yr). Contact your EventFlow account team to enable seat reservations."
      />
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold text-neutral-950">Reservations</h1>
          <Badge variant="outline" className="border-blue-200 bg-blue-50 text-[#1D4ED8]">
            Enterprise add-on
          </Badge>
        </div>
        <p className="mt-1 text-sm text-neutral-600">
          Sessions with seat reservations enabled. Seats are allocated up to room capacity and close 1 hour before each session. There is no session waitlist and no-show seats are not released.
        </p>
      </div>

      {isLoading ? (
        <LoadingState rows={6} label="Loading reservation sessions" />
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : (data ?? []).length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-8 w-8 text-neutral-400" />}
          title="No sessions require reservations"
          description='Edit any session with a room capacity and turn on "Reservation required", or load Scenario 5 ("Reservations on") from the Demo Panel.'
        />
      ) : (
        <div className="rounded-lg border border-neutral-200 overflow-hidden">
          <Table>
            <TableHeader className="bg-neutral-50">
              <TableRow>
                <TableHead className="w-8" />
                <TableHead>Session</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Room</TableHead>
                <TableHead className="text-right">Reserved</TableHead>
                <TableHead className="text-right">Capacity</TableHead>
                <TableHead className="text-right">Seats remaining</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data!.map((row) => {
                const isOpen = expandedId === row.session_id
                return (
                  <Fragment key={row.session_id}>
                    <TableRow
                      className="cursor-pointer hover:bg-neutral-50"
                      onClick={() => setExpandedId(isOpen ? null : row.session_id)}
                    >
                      <TableCell>
                        <Button variant="ghost" size="icon-xs" aria-label="Toggle attendee list">
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </Button>
                      </TableCell>
                      <TableCell className="font-medium text-neutral-900">
                        {row.session.title}
                        <div className="text-xs font-normal text-neutral-500">
                          {row.session.track} · {row.session.format}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap tabular-nums">
                        <div>
                          {formatEventTimeRange(row.session.startTime, row.session.endTime, timeZone)}
                        </div>
                        <div className="text-neutral-500">
                          {formatEventDayShort(row.session.startTime, timeZone)}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{row.session.roomName}</TableCell>
                      <TableCell className="text-right tabular-nums font-semibold">
                        {row.reserved}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {row.room_capacity ?? '—'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-medium">
                        {row.seats_remaining}
                      </TableCell>
                      <TableCell>
                        {row.is_closed ? (
                          <Badge variant="secondary">Closed</Badge>
                        ) : row.is_full ? (
                          <Badge className="bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-100">
                            Fully reserved
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-50">
                            Open
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                    {isOpen && (
                      <TableRow key={`${row.session_id}-list`} className="bg-neutral-50/70">
                        <TableCell colSpan={8} className="p-4">
                          <div className="text-xs font-semibold text-neutral-700 mb-2">
                            Reserved attendees ({row.attendees.length})
                          </div>
                          {row.attendees.length === 0 ? (
                            <p className="text-xs text-neutral-500">No attendees have reserved a seat yet.</p>
                          ) : (
                            <div className="max-h-56 overflow-y-auto rounded border bg-white divide-y text-xs">
                              {row.attendees.map((att) => (
                                <div
                                  key={att.id}
                                  className="flex items-center justify-between px-3 py-1.5"
                                >
                                  <div>
                                    <span className="font-medium text-neutral-900">
                                      {att.attendeeName}
                                    </span>{' '}
                                    <span className="text-neutral-500">({att.attendeeCompany})</span>
                                  </div>
                                  <span className="text-neutral-500">{att.attendeeEmail}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

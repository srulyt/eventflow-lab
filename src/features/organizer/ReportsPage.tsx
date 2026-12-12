import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { BarChart3, Download, Info } from 'lucide-react'
import { toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import {
  useAttendanceReport,
  useEventDetail,
  useEventOverview,
  usePayoutsReport,
} from '@/api/hooks'
import { downloadCsv } from '@/lib/csv'
import { formatCurrencyExact, formatNumber } from '@/lib/format'
import { formatEventDateTimeFull, formatEventDayShort, formatEventTimeRange } from '@/lib/time'

export function OrganizerReportsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [trackFilter, setTrackFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'time' | 'utilization_desc' | 'scanned_desc'>('time')

  const eventQuery = useEventDetail(eventId)
  const eventData = eventQuery.data
  const hasSessionScan = eventData?.account.hasSessionScan ?? false
  const {
    data: attendance,
    isLoading: attLoading,
    isError: attError,
    error: attErrObj,
    refetch: refetchAtt,
  } = useAttendanceReport(eventId, hasSessionScan)
  const overviewQuery = useEventOverview(eventId)
  const overview = overviewQuery.data
  const payoutQuery = usePayoutsReport(eventId)
  const payouts = payoutQuery.data

  const timeZone = eventData?.event.timeZone ?? 'America/Chicago'

  const filteredAttendance = useMemo(() => {
    let rows = [...(attendance ?? [])]
    if (trackFilter !== 'all') {
      rows = rows.filter((r) => r.track === trackFilter)
    }
    if (sortBy === 'utilization_desc') {
      rows.sort((a, b) => (b.utilization_pct ?? -1) - (a.utilization_pct ?? -1))
    } else if (sortBy === 'scanned_desc') {
      rows.sort((a, b) => b.scanned_attendance - a.scanned_attendance)
    } else {
      rows.sort((a, b) => a.start_time.localeCompare(b.start_time))
    }
    return rows
  }, [attendance, trackFilter, sortBy])

  if (eventQuery.isLoading) return <LoadingState rows={6} label="Loading reports" />
  if (eventQuery.isError) return <ErrorState message={eventQuery.error.message} onRetry={() => void eventQuery.refetch()} />

  const handleExportAttendance = () => {
    downloadCsv(
      filteredAttendance.map((r) => ({
        session_id: r.session_id,
        session_title: r.session_title,
        track: r.track,
        room: r.room_name,
        room_capacity: r.room_capacity ?? '',
        scanned_attendance: r.scanned_attendance,
        utilization_pct: r.utilization_pct ?? '',
        data_as_of: r.as_of,
      })),
      `${eventData?.event.slug ?? 'event'}-session-attendance.csv`,
    )
    toast.success(`Exported ${filteredAttendance.length} attendance rows to CSV`)
  }

  // Split payouts at 2026-10-01 per Section 3.1:
  // Fees appear as separate columns for payouts from 1 Oct 2026; earlier payouts show them combined!
  const recentPayouts = (payouts ?? []).filter((p) => p.payoutDate >= '2026-10-01')
  const earlierPayouts = (payouts ?? []).filter((p) => p.payoutDate < '2026-10-01')

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-950">Reports</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Post-session attendance, registration summaries, and Stripe payout statements.
        </p>
      </div>

      <Tabs key={eventId} defaultValue={hasSessionScan ? 'attendance' : 'registrations'}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="attendance" disabled={!hasSessionScan}>
            Session Attendance {!hasSessionScan ? '(Enterprise)' : ''}
          </TabsTrigger>
          <TabsTrigger value="registrations">Registrations</TabsTrigger>
          <TabsTrigger value="payouts">Payouts</TabsTrigger>
        </TabsList>

        {/* SESSION ATTENDANCE */}
        <TabsContent value="attendance" className="space-y-4 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Select value={trackFilter} onValueChange={setTrackFilter}>
                <SelectTrigger className="w-52">
                  <SelectValue placeholder="All tracks" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All tracks</SelectItem>
                  {(eventData?.event.tracks ?? []).map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={sortBy}
                onValueChange={(v) => setSortBy(v as typeof sortBy)}
              >
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="time">Sort by time</SelectItem>
                  <SelectItem value="utilization_desc">Highest utilization %</SelectItem>
                  <SelectItem value="scanned_desc">Highest scanned count</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              variant="outline"
              size="sm"
              disabled={filteredAttendance.length === 0}
              onClick={handleExportAttendance}
            >
              <Download className="h-4 w-4 mr-1.5" />
              Export CSV
            </Button>
          </div>

          {attLoading ? (
            <LoadingState rows={6} label="Loading Session Attendance report" />
          ) : attError ? (
            <ErrorState
              message={attErrObj instanceof Error ? attErrObj.message : undefined}
              onRetry={() => void refetchAtt()}
            />
          ) : filteredAttendance.length === 0 ? (
            <EmptyState
              icon={<BarChart3 className="h-8 w-8 text-neutral-400" />}
              title="No processed session attendance yet"
              description="Scan data appears in reports the next morning after the nightly 02:00 UTC processing run. Advance the demo clock past the event or view HealthTech Forward 2026."
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-neutral-200">
              <Table containerClassName="max-h-[65vh] overflow-auto" aria-label="Session attendance">
                <TableHeader className="sticky top-0 bg-neutral-50 z-10">
                  <TableRow>
                    <TableHead>Session</TableHead>
                    <TableHead>Track</TableHead>
                    <TableHead>Room</TableHead>
                    <TableHead className="text-right">Room capacity</TableHead>
                    <TableHead className="text-right">Scanned attendance</TableHead>
                    <TableHead className="text-right">Utilization %</TableHead>
                    <TableHead className="text-right">Data as of</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAttendance.map((r) => (
                    <TableRow key={r.session_id}>
                      <TableCell>
                        <div className="font-medium text-neutral-900">{r.session_title}</div>
                        <div className="text-xs text-neutral-500">
                          {r.session_id} · {formatEventDayShort(r.start_time, timeZone)}{' '}
                          {formatEventTimeRange(r.start_time, r.end_time, timeZone)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-normal">
                          {r.track}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{r.room_name}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {r.room_capacity ?? '—'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-medium">
                        {formatNumber(r.scanned_attendance)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-semibold">
                        {r.utilization_pct !== null ? (
                          <span
                            className={
                              r.utilization_pct > 100
                                ? 'text-red-700'
                                : r.utilization_pct < 40
                                  ? 'text-neutral-500'
                                  : 'text-neutral-900'
                            }
                          >
                            {r.utilization_pct}%
                          </span>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell className="text-right text-xs text-neutral-500 whitespace-nowrap">
                        {formatEventDateTimeFull(r.as_of, timeZone)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* REGISTRATIONS SUMMARY */}
        <TabsContent value="registrations" className="space-y-4 pt-3">
          {overviewQuery.isLoading ? (
            <LoadingState rows={4} label="Loading registration report" />
          ) : overviewQuery.isError ? (
            <ErrorState message={overviewQuery.error.message} onRetry={() => void overviewQuery.refetch()} />
          ) : !overview?.ticketBreakdown.length ? (
            <EmptyState title="No registration data" description="Ticket totals will appear when tickets are configured." />
          ) : (
            <div className="rounded-lg border border-neutral-200 overflow-hidden">
              <Table>
                <TableHeader className="bg-neutral-50">
                  <TableRow>
                    <TableHead>Ticket type</TableHead>
                    <TableHead className="text-right">Sold</TableHead>
                    <TableHead className="text-right">Capacity</TableHead>
                    <TableHead className="text-right">Sell-through</TableHead>
                    <TableHead className="text-right">Gross revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overview.ticketBreakdown.map((t) => (
                    <TableRow key={t.ticketTypeId}>
                      <TableCell className="font-medium text-neutral-900">{t.name}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(t.sold)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(t.quantity)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {t.quantity > 0 ? `${Math.round((t.sold / t.quantity) * 100)}%` : '—'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-medium">
                        {formatCurrencyExact(t.revenueCents)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* PAYOUTS (separate fees from 1 Oct 2026; combined fees earlier) */}
        <TabsContent value="payouts" className="space-y-6 pt-3">
          <Alert className="border-neutral-200 bg-neutral-50">
            <Info className="h-4 w-4 text-neutral-600" />
            <AlertDescription className="text-xs text-neutral-700">
              Payouts settled on or after <strong>1 October 2026</strong> display Stripe processing fees and EventFlow platform fees in separate columns. Earlier payouts display combined processing & platform fees.
            </AlertDescription>
          </Alert>

          {payoutQuery.isLoading ? (
            <LoadingState rows={4} label="Loading payouts" />
          ) : payoutQuery.isError ? (
            <ErrorState message={payoutQuery.error.message} onRetry={() => void payoutQuery.refetch()} />
          ) : (
            <>
              <section className="space-y-2">
                <h2 className="text-sm font-semibold text-neutral-900">
                  Payouts from 1 Oct 2026 onward (itemized fees)
                </h2>
                {recentPayouts.length === 0 ? (
                  <p className="text-xs text-neutral-500">No payouts in this period.</p>
                ) : (
                  <div className="rounded-lg border border-neutral-200 overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-neutral-50">
                        <TableRow>
                          <TableHead>Payout date</TableHead>
                          <TableHead>Event</TableHead>
                          <TableHead className="text-right">Gross</TableHead>
                          <TableHead className="text-right">Stripe fees</TableHead>
                          <TableHead className="text-right">Refunds</TableHead>
                          <TableHead className="text-right">EventFlow fees</TableHead>
                          <TableHead className="text-right">Net payout</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentPayouts.map((p) => (
                          <TableRow key={p.id}>
                            <TableCell className="tabular-nums text-sm">{p.payoutDate}</TableCell>
                            <TableCell className="font-medium text-neutral-900">
                              {p.eventName}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatCurrencyExact(p.grossCents)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-neutral-600">
                              -{formatCurrencyExact(p.stripeFeesCents)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-neutral-600">
                              -{formatCurrencyExact(p.refundsCents)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-neutral-600">
                              -{formatCurrencyExact(p.eventflowFeesCents)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums font-semibold text-neutral-950">
                              {formatCurrencyExact(p.netCents)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </section>

              {earlierPayouts.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-sm font-semibold text-neutral-900">
                    Payouts prior to 1 Oct 2026 (combined fees)
                  </h2>
                  <div className="rounded-lg border border-neutral-200 overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-neutral-50">
                        <TableRow>
                          <TableHead>Payout date</TableHead>
                          <TableHead>Event</TableHead>
                          <TableHead className="text-right">Gross</TableHead>
                          <TableHead className="text-right">Fees (combined)</TableHead>
                          <TableHead className="text-right">Refunds</TableHead>
                          <TableHead className="text-right">Net payout</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {earlierPayouts.map((p) => (
                          <TableRow key={p.id}>
                            <TableCell className="tabular-nums text-sm">{p.payoutDate}</TableCell>
                            <TableCell className="font-medium text-neutral-900">
                              {p.eventName}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatCurrencyExact(p.grossCents)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-neutral-600">
                              -{formatCurrencyExact(p.stripeFeesCents + p.eventflowFeesCents)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-neutral-600">
                              -{formatCurrencyExact(p.refundsCents)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums font-semibold text-neutral-950">
                              {formatCurrencyExact(p.netCents)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </section>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

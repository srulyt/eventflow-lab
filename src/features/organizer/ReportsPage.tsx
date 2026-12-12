import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  AlertTriangle,
  BarChart3,
  Banknote,
  CalendarClock,
  Download,
  Info,
  Lock,
  Receipt,
  ScanLine,
  Ticket,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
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
import {
  MeterBar,
  PageHeader,
  Panel,
  StatCard,
  StatusPill,
  Toolbar,
  TrackBadge,
} from '@/components/shared/Page'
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
import { cn } from '@/lib/utils'

const FEE_SPLIT_DATE = '2026-10-01'

function TableCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">{children}</div>
  )
}

function UtilizationCell({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-muted-foreground">—</span>
  const over = pct > 100
  const low = pct < 40
  return (
    <div className="ml-auto flex w-24 flex-col items-end gap-1.5">
      <span
        className={cn(
          'tabular inline-flex items-center gap-1 font-semibold',
          over ? 'text-warning' : low ? 'text-muted-foreground' : 'text-foreground',
        )}
      >
        {over && <AlertTriangle className="size-3.5" aria-hidden="true" />}
        {pct}%
        {over && <span className="sr-only"> (over room capacity)</span>}
      </span>
      <MeterBar
        value={pct}
        max={100}
        tone={over ? 'warning' : low ? 'muted' : 'primary'}
        label="Room utilization (bar capped at 100%)"
        className="w-full"
      />
    </div>
  )
}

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
  if (eventQuery.isError || !eventData)
    return (
      <ErrorState
        message={eventQuery.error?.message}
        onRetry={() => void eventQuery.refetch()}
      />
    )

  const eventName = eventData.event.name
  const eventTracks = eventData.event.tracks

  // Attendance summary
  const totalScanned = filteredAttendance.reduce((s, r) => s + r.scanned_attendance, 0)
  const withUtil = filteredAttendance.filter((r) => r.utilization_pct !== null)
  const avgUtil = withUtil.length
    ? Math.round(withUtil.reduce((s, r) => s + (r.utilization_pct ?? 0), 0) / withUtil.length)
    : null
  const overCapacity = withUtil.filter((r) => (r.utilization_pct ?? 0) > 100).length
  const latestAsOf = (attendance ?? []).reduce<string | null>(
    (latest, r) => (latest === null || r.as_of > latest ? r.as_of : latest),
    null,
  )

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
      `${eventData.event.slug ?? 'event'}-session-attendance.csv`,
    )
    toast.success(`Exported ${filteredAttendance.length} attendance rows to CSV`)
  }

  const handleExportTickets = () => {
    const rows = overview?.ticketBreakdown ?? []
    downloadCsv(
      rows.map((t) => ({
        ticket_type: t.name,
        sold: t.sold,
        capacity: t.quantity,
        sell_through_pct: t.quantity > 0 ? Math.round((t.sold / t.quantity) * 100) : '',
        gross_revenue: (t.revenueCents / 100).toFixed(2),
      })),
      `${eventData.event.slug ?? 'event'}-registrations-summary.csv`,
    )
    toast.success(`Exported ${rows.length} ticket rows to CSV`)
  }

  // Fees appear as separate columns for payouts from 1 Oct 2026; earlier payouts show them combined.
  const sortedPayouts = [...(payouts ?? [])].sort((a, b) => b.payoutDate.localeCompare(a.payoutDate))
  const recentPayouts = sortedPayouts.filter((p) => p.payoutDate >= FEE_SPLIT_DATE)
  const earlierPayouts = sortedPayouts.filter((p) => p.payoutDate < FEE_SPLIT_DATE)

  const handleExportPayouts = () => {
    downloadCsv(
      sortedPayouts.map((p) => ({
        payout_date: p.payoutDate,
        event: p.eventName,
        status: p.status,
        gross: (p.grossCents / 100).toFixed(2),
        stripe_fees: p.payoutDate >= FEE_SPLIT_DATE ? (p.stripeFeesCents / 100).toFixed(2) : '',
        eventflow_fees: p.payoutDate >= FEE_SPLIT_DATE ? (p.eventflowFeesCents / 100).toFixed(2) : '',
        fees_combined: ((p.stripeFeesCents + p.eventflowFeesCents) / 100).toFixed(2),
        refunds: (p.refundsCents / 100).toFixed(2),
        net: (p.netCents / 100).toFixed(2),
      })),
      `${eventData.event.slug ?? 'event'}-payouts.csv`,
    )
    toast.success(`Exported ${sortedPayouts.length} payouts to CSV`)
  }

  const totalGross = sortedPayouts.reduce((s, p) => s + p.grossCents, 0)
  const totalNet = sortedPayouts.reduce((s, p) => s + p.netCents, 0)
  const totalFees = sortedPayouts.reduce((s, p) => s + p.stripeFeesCents + p.eventflowFeesCents, 0)
  const totalRefunds = sortedPayouts.reduce((s, p) => s + p.refundsCents, 0)

  const money = 'tabular text-right'

  return (
    <div>
      <PageHeader
        eyebrow={eventName}
        title="Reports"
        description="Post-session attendance, registration summaries, and Stripe payout statements."
      />

      <Tabs key={eventId} defaultValue={hasSessionScan ? 'attendance' : 'registrations'} className="gap-6">
        <TabsList variant="line" className="h-10 w-full justify-start gap-4 overflow-x-auto overflow-y-hidden border-b border-border px-0">
          <TabsTrigger value="attendance" disabled={!hasSessionScan} className="flex-none px-2">
            {hasSessionScan ? <ScanLine /> : <Lock />}
            Session Attendance {!hasSessionScan ? '(Enterprise)' : ''}
          </TabsTrigger>
          <TabsTrigger value="registrations" className="flex-none px-2">
            <Ticket />
            Registrations
          </TabsTrigger>
          <TabsTrigger value="payouts" className="flex-none px-2">
            <Banknote />
            Payouts
          </TabsTrigger>
        </TabsList>

        {/* SESSION ATTENDANCE */}
        <TabsContent value="attendance" className="space-y-5">
          {attLoading ? (
            <LoadingState rows={6} label="Loading Session Attendance report" />
          ) : attError ? (
            <ErrorState
              message={attErrObj instanceof Error ? attErrObj.message : undefined}
              onRetry={() => void refetchAtt()}
            />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Completed sessions"
                  value={formatNumber(filteredAttendance.length)}
                  icon={<CalendarClock />}
                  hint="Only sessions that have ended and been processed"
                />
                <StatCard
                  label="Total scanned"
                  value={formatNumber(totalScanned)}
                  icon={<Users />}
                  hint="Session Scan check-ins across the rows shown"
                />
                <StatCard
                  label="Average utilization"
                  value={avgUtil === null ? '—' : `${avgUtil}%`}
                  icon={<BarChart3 />}
                  progress={avgUtil === null ? undefined : Math.min(100, avgUtil)}
                  hint="Scanned attendance ÷ room capacity"
                />
                <StatCard
                  label="Over room capacity"
                  value={formatNumber(overCapacity)}
                  icon={<AlertTriangle />}
                  tone={overCapacity > 0 ? 'warning' : 'default'}
                  hint={overCapacity > 0 ? 'Utilization above 100% shown as reported' : 'No session exceeded its room'}
                />
              </div>

              <div>
                <Toolbar>
                  <Select value={trackFilter} onValueChange={setTrackFilter}>
                    <SelectTrigger className="w-52" aria-label="Filter by track">
                      <SelectValue placeholder="All tracks" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All tracks</SelectItem>
                      {eventTracks.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
                    <SelectTrigger className="w-52" aria-label="Sort sessions">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="time">Sort by time</SelectItem>
                      <SelectItem value="utilization_desc">Highest utilization %</SelectItem>
                      <SelectItem value="scanned_desc">Highest scanned count</SelectItem>
                    </SelectContent>
                  </Select>

                  <span className="ml-auto flex flex-wrap items-center gap-2.5">
                    {latestAsOf && (
                      <StatusPill tone="info">
                        Data as of {formatEventDateTimeFull(latestAsOf, timeZone)}
                      </StatusPill>
                    )}
                    <Button
                      variant="outline"
                      disabled={filteredAttendance.length === 0}
                      onClick={handleExportAttendance}
                    >
                      <Download data-icon="inline-start" />
                      Export CSV
                    </Button>
                  </span>
                </Toolbar>

                {filteredAttendance.length === 0 ? (
                  <EmptyState
                    icon={<BarChart3 />}
                    title="No processed session attendance yet"
                    description="Scan data appears in reports the next morning after the nightly 02:00 UTC processing run. Advance the demo clock past the event or view HealthTech Forward 2026."
                  />
                ) : (
                  <TableCard>
                    <Table containerClassName="max-h-[65vh] overflow-auto" aria-label="Session attendance">
                      <TableHeader className="sticky top-0 z-10">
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
                            <TableCell className="min-w-64 max-w-sm whitespace-normal">
                              <div className="font-medium text-foreground">{r.session_title}</div>
                              <div className="text-xs text-muted-foreground">
                                {r.session_id} · {formatEventDayShort(r.start_time, timeZone)}{' '}
                                {formatEventTimeRange(r.start_time, r.end_time, timeZone)}
                              </div>
                            </TableCell>
                            <TableCell>
                              <TrackBadge track={r.track} tracks={eventTracks} />
                            </TableCell>
                            <TableCell>{r.room_name}</TableCell>
                            <TableCell className={money}>{r.room_capacity ?? '—'}</TableCell>
                            <TableCell className={cn(money, 'font-medium')}>
                              {formatNumber(r.scanned_attendance)}
                            </TableCell>
                            <TableCell>
                              <UtilizationCell pct={r.utilization_pct} />
                            </TableCell>
                            <TableCell className="w-32 text-right text-xs whitespace-normal text-muted-foreground">
                              {formatEventDateTimeFull(r.as_of, timeZone)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <div
                      className="border-t border-border/80 bg-muted/40 px-5 py-3 text-xs text-muted-foreground"
                      aria-live="polite"
                    >
                      Showing {filteredAttendance.length} of {(attendance ?? []).length} completed sessions.
                      Utilization over 100% is reported as-is; bars stop at 100%.
                    </div>
                  </TableCard>
                )}
              </div>
            </>
          )}
        </TabsContent>

        {/* REGISTRATIONS SUMMARY */}
        <TabsContent value="registrations" className="space-y-5">
          {overviewQuery.isLoading ? (
            <LoadingState rows={4} label="Loading registration report" />
          ) : overviewQuery.isError ? (
            <ErrorState message={overviewQuery.error.message} onRetry={() => void overviewQuery.refetch()} />
          ) : !overview?.ticketBreakdown.length ? (
            <EmptyState
              icon={<Ticket />}
              title="No registration data"
              description="Ticket totals will appear when tickets are configured."
            />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Registrations"
                  value={formatNumber(overview.totalRegistrations)}
                  icon={<Users />}
                  hint={`of ${formatNumber(overview.expectedAttendees)} expected`}
                  progress={
                    overview.expectedAttendees > 0
                      ? Math.round((overview.totalRegistrations / overview.expectedAttendees) * 100)
                      : 0
                  }
                />
                <StatCard
                  label="Gross revenue"
                  value={formatCurrencyExact(overview.grossRevenueCents)}
                  icon={<Receipt />}
                  hint="Before fees and refunds"
                />
                <StatCard
                  label="Checked in"
                  value={formatNumber(overview.checkedInCount)}
                  icon={<ScanLine />}
                  hint="Doors check-in"
                />
                <StatCard
                  label="Ticket types"
                  value={formatNumber(overview.ticketBreakdown.length)}
                  icon={<Ticket />}
                  hint="Sold per type below"
                />
              </div>

              <Panel
                title="Ticket sales by type"
                actions={
                  <Button variant="outline" size="sm" onClick={handleExportTickets}>
                    <Download data-icon="inline-start" />
                    Export CSV
                  </Button>
                }
                bodyClassName="p-0"
              >
                <Table aria-label="Registrations by ticket type">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ticket type</TableHead>
                      <TableHead className="text-right">Sold</TableHead>
                      <TableHead className="text-right">Capacity</TableHead>
                      <TableHead className="w-44 text-right">Sell-through</TableHead>
                      <TableHead className="text-right">Gross revenue</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {overview.ticketBreakdown.map((t) => {
                      const pct = t.quantity > 0 ? Math.round((t.sold / t.quantity) * 100) : null
                      return (
                        <TableRow key={t.ticketTypeId}>
                          <TableCell className="font-medium text-foreground">{t.name}</TableCell>
                          <TableCell className={money}>{formatNumber(t.sold)}</TableCell>
                          <TableCell className={money}>{formatNumber(t.quantity)}</TableCell>
                          <TableCell>
                            <div className="ml-auto flex w-36 flex-col items-end gap-1.5">
                              <span className="tabular text-sm font-medium">
                                {pct === null ? '—' : `${pct}%`}
                              </span>
                              <MeterBar
                                value={t.sold}
                                max={t.quantity}
                                tone={pct !== null && pct >= 100 ? 'success' : 'primary'}
                                label={`${t.name} sell-through`}
                              />
                            </div>
                          </TableCell>
                          <TableCell className={cn(money, 'font-medium')}>
                            {formatCurrencyExact(t.revenueCents)}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </Panel>
            </>
          )}
        </TabsContent>

        {/* PAYOUTS (separate fees from 1 Oct 2026; combined fees earlier) */}
        <TabsContent value="payouts" className="space-y-5">
          <div
            role="note"
            className="flex gap-3 rounded-xl border border-border bg-accent/60 px-4 py-3 text-sm text-foreground"
          >
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="leading-relaxed">
              Payouts settled on or after <strong>1 October 2026</strong> display Stripe processing fees
              and EventFlow platform fees in separate columns. Earlier payouts display combined processing
              &amp; platform fees.
            </p>
          </div>

          {payoutQuery.isLoading ? (
            <LoadingState rows={4} label="Loading payouts" />
          ) : payoutQuery.isError ? (
            <ErrorState message={payoutQuery.error.message} onRetry={() => void payoutQuery.refetch()} />
          ) : sortedPayouts.length === 0 ? (
            <EmptyState
              icon={<Banknote />}
              title="No payouts yet"
              description="Stripe payout statements appear here once ticket revenue has settled."
            />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Gross sales" value={formatCurrencyExact(totalGross)} icon={<Receipt />} />
                <StatCard
                  label="Fees (all)"
                  value={formatCurrencyExact(totalFees)}
                  icon={<Banknote />}
                  hint="Processing + platform"
                />
                <StatCard label="Refunds" value={formatCurrencyExact(totalRefunds)} icon={<Receipt />} />
                <StatCard
                  label="Net paid out"
                  value={formatCurrencyExact(totalNet)}
                  icon={<Banknote />}
                  hint={`${sortedPayouts.length} ${sortedPayouts.length === 1 ? 'payout' : 'payouts'}`}
                />
              </div>

              <Panel
                title="Payouts from 1 Oct 2026 onward"
                description="Itemized fees: Stripe processing and EventFlow platform fees shown separately."
                actions={
                  <Button variant="outline" size="sm" onClick={handleExportPayouts}>
                    <Download data-icon="inline-start" />
                    Export CSV
                  </Button>
                }
                bodyClassName="p-0"
              >
                {recentPayouts.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-muted-foreground">No payouts in this period.</p>
                ) : (
                  <Table aria-label="Payouts with itemized fees">
                    <TableHeader>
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
                          <TableCell className="tabular">{p.payoutDate}</TableCell>
                          <TableCell className="font-medium text-foreground">
                            {p.eventName}
                            {p.status === 'pending' && (
                              <StatusPill tone="warning" className="ml-2">
                                Pending
                              </StatusPill>
                            )}
                          </TableCell>
                          <TableCell className={money}>{formatCurrencyExact(p.grossCents)}</TableCell>
                          <TableCell className={cn(money, 'text-muted-foreground')}>
                            −{formatCurrencyExact(p.stripeFeesCents)}
                          </TableCell>
                          <TableCell className={cn(money, 'text-muted-foreground')}>
                            −{formatCurrencyExact(p.refundsCents)}
                          </TableCell>
                          <TableCell className={cn(money, 'text-muted-foreground')}>
                            −{formatCurrencyExact(p.eventflowFeesCents)}
                          </TableCell>
                          <TableCell className={cn(money, 'font-semibold text-foreground')}>
                            {formatCurrencyExact(p.netCents)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </Panel>

              {earlierPayouts.length > 0 && (
                <Panel
                  title="Payouts prior to 1 Oct 2026"
                  description="Combined fees: processing and platform fees were reported as one amount."
                  bodyClassName="p-0"
                >
                  <Table aria-label="Payouts with combined fees">
                    <TableHeader>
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
                          <TableCell className="tabular">{p.payoutDate}</TableCell>
                          <TableCell className="font-medium text-foreground">{p.eventName}</TableCell>
                          <TableCell className={money}>{formatCurrencyExact(p.grossCents)}</TableCell>
                          <TableCell className={cn(money, 'text-muted-foreground')}>
                            −{formatCurrencyExact(p.stripeFeesCents + p.eventflowFeesCents)}
                          </TableCell>
                          <TableCell className={cn(money, 'text-muted-foreground')}>
                            −{formatCurrencyExact(p.refundsCents)}
                          </TableCell>
                          <TableCell className={cn(money, 'font-semibold text-foreground')}>
                            {formatCurrencyExact(p.netCents)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Panel>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

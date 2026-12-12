import { Link, useParams } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Calendar, CheckCircle2, DollarSign, Users } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { useEventOverview } from '@/api/hooks'
import { formatCurrency, formatNumber } from '@/lib/format'
import { formatEventDateTimeFull } from '@/lib/time'

export function OrganizerOverviewPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { data, isLoading, isError, error, refetch } = useEventOverview(eventId)

  if (isLoading) return <LoadingState rows={6} label="Loading event overview" />
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  const { event } = data
  const regPct =
    data.expectedAttendees > 0
      ? Math.min(100, Math.round((data.totalRegistrations / data.expectedAttendees) * 100))
      : 0

  const catalogStatusText =
    event.catalogStatus === 'published'
      ? 'Published'
      : event.catalogStatus === 'scheduled' && event.catalogPublishedAt
        ? `Agenda planning opens to attendees ${formatEventDateTimeFull(event.catalogPublishedAt, event.timeZone)}`
        : 'Draft (not yet visible to attendees)'

  return (
    <div className="space-y-6">
      {/* Header + catalog status */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-950">Overview</h1>
          <p className="mt-1 text-sm text-neutral-600">
            {event.name} · {event.venueName}, {event.city}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-xs">
          <span className="font-medium text-neutral-600">Catalog status:</span>
          <Badge
            variant={event.catalogStatus === 'published' ? 'secondary' : 'outline'}
            className={
              event.catalogStatus === 'published'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'text-neutral-700'
            }
          >
            {catalogStatusText}
          </Badge>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1.5">
            <CardDescription className="text-xs font-medium">Registrations</CardDescription>
            <Users className="h-4 w-4 text-neutral-400" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-bold tabular-nums text-neutral-950">
              {formatNumber(data.totalRegistrations)}
              <span className="ml-1.5 text-sm font-normal text-neutral-500">
                / {formatNumber(data.expectedAttendees)}
              </span>
            </div>
            <Progress value={regPct} className="h-1.5" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1.5">
            <CardDescription className="text-xs font-medium">Gross revenue</CardDescription>
            <DollarSign className="h-4 w-4 text-neutral-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums text-neutral-950">
              {formatCurrency(data.grossRevenueCents)}
            </div>
            <p className="mt-1 text-xs text-neutral-500">Ticket & add-on sales to date</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1.5">
            <CardDescription className="text-xs font-medium">Check-ins</CardDescription>
            <CheckCircle2 className="h-4 w-4 text-neutral-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums text-neutral-950">
              {formatNumber(data.checkedInCount)}
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              {data.checkedInCount > 0 && data.totalRegistrations > 0
                ? `${Math.round((data.checkedInCount / data.totalRegistrations) * 100)}% of registered`
                : 'Tracked on event days'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1.5">
            <CardDescription className="text-xs font-medium">Days to event</CardDescription>
            <Calendar className="h-4 w-4 text-neutral-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums text-neutral-950">
              {data.daysToEvent}
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              Starts {event.startDate} ({event.timeZone})
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Chart + ticket breakdown */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Registrations over time</CardTitle>
            <CardDescription className="text-xs">
              Cumulative registrations as of the current date
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.registrationsOverTime.length === 0 ? (
              <EmptyState
                title="No registrations yet"
                description="Registration volume will chart here as attendees sign up."
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 256 }}>
                  <AreaChart
                    data={data.registrationsOverTime}
                    margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B7280' }} minTickGap={32} />
                    <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                    <RechartsTooltip />
                    <Area
                      type="monotone"
                      dataKey="cumulative"
                      name="Cumulative registrations"
                      stroke="#2563EB"
                      fill="#DBEAFE"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Ticket breakdown</CardTitle>
            <CardDescription className="text-xs">Sold vs capacity per tier</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.ticketBreakdown.length === 0 ? (
              <p className="text-sm text-neutral-500">No ticket types configured yet.</p>
            ) : (
              data.ticketBreakdown.map((t) => {
                const pct = t.quantity > 0 ? Math.min(100, Math.round((t.sold / t.quantity) * 100)) : 0
                return (
                  <div key={t.ticketTypeId} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium text-neutral-900 truncate">{t.name}</span>
                      <span className="shrink-0 tabular-nums text-xs text-neutral-600">
                        {formatNumber(t.sold)} / {formatNumber(t.quantity)}
                      </span>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                    <div className="text-right text-[11px] text-neutral-500 tabular-nums">
                      {formatCurrency(t.revenueCents)}
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent registrations */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base">Recent registrations</CardTitle>
            <CardDescription className="text-xs">Latest confirmed attendees</CardDescription>
          </div>
          <Link
            to={`/organizer/${event.id}/registrations`}
            className="text-xs font-medium text-[#2563EB] hover:underline"
          >
            View all registrations
          </Link>
        </CardHeader>
        <CardContent>
          {data.recentRegistrations.length === 0 ? (
            <EmptyState
              title="No registrations yet"
              description="Share the public registration link to begin accepting attendees."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Attendee</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Ticket</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Registered</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recentRegistrations.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium text-neutral-900">
                      {r.firstName} {r.lastName}
                      <div className="text-xs font-normal text-neutral-500">{r.email}</div>
                    </TableCell>
                    <TableCell className="text-sm text-neutral-700">
                      {r.company}
                      <div className="text-xs text-neutral-500">{r.jobTitle}</div>
                    </TableCell>
                    <TableCell className="text-sm">{r.ticketTypeName}</TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      {formatCurrency(r.amountPaidCents)}
                    </TableCell>
                    <TableCell className="text-right text-xs text-neutral-500 whitespace-nowrap">
                      {formatEventDateTimeFull(r.registeredAt, event.timeZone)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

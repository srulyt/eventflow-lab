import { useNavigate, useParams } from 'react-router-dom'
import { Calendar, MapPin, Users } from 'lucide-react'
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
import { useAccountDetail } from '@/api/hooks'
import { usePrototypeStore } from '@/prototype/store'
import { formatDateRange } from '@/lib/time'
import { formatNumber } from '@/lib/format'

export function AccountHomePage() {
  const { accountId: paramAccountId } = useParams<{ accountId: string }>()
  const navigate = useNavigate()
  const { accountId: storeAccountId, setAccountAndEvent } = usePrototypeStore()
  const resolvedAccountId = paramAccountId ?? storeAccountId

  const { data, isLoading, isError, error, refetch } = useAccountDetail(resolvedAccountId)

  if (isLoading) return <LoadingState rows={6} label="Loading account events" />
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  const upcoming = data.events.filter((e) => e.status !== 'completed')
  const past = data.events.filter((e) => e.status === 'completed')

  const openEvent = (eventId: string, defaultTab: 'sessions' | 'overview' | 'reports' = 'sessions') => {
    setAccountAndEvent(data.account.id, eventId)
    navigate(`/organizer/${eventId}/${defaultTab}`)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold text-neutral-950">{data.account.name}</h1>
            <Badge variant="secondary" className="capitalize">
              {data.account.plan} plan
            </Badge>
            {data.account.hasReservationsAddon && (
              <Badge variant="outline" className="text-[#1D4ED8] border-blue-200 bg-blue-50">
                Session Reservations
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-neutral-600">
            {data.account.city} · Customer since {data.account.customerSince} · {data.events.length}{' '}
            events
          </p>
        </div>
      </div>

      {/* Upcoming events */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-neutral-900">
          Upcoming & draft events ({upcoming.length})
        </h2>
        {upcoming.length === 0 ? (
          <EmptyState
            title="No upcoming events"
            description="Events created for this account will appear here."
          />
        ) : (
          <div className="rounded-lg border border-neutral-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-neutral-50">
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Registrations</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {upcoming.map((ev) => (
                  <TableRow
                    key={ev.id}
                    className="cursor-pointer hover:bg-neutral-50"
                    onClick={() => openEvent(ev.id, 'overview')}
                  >
                    <TableCell className="font-medium text-neutral-900">
                      <div>{ev.name}</div>
                      <div className="text-xs text-neutral-500">
                        {ev.trackCount} {ev.trackCount === 1 ? 'track' : 'tracks'}
                        {ev.lazyCatalog && !ev.catalogGenerated ? ' · Catalog generates on open' : ''}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-neutral-700 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-neutral-400" />
                        {formatDateRange(ev.startDate, ev.endDate)}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-neutral-700">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-neutral-400" />
                        {ev.city}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={ev.status === 'draft' ? 'outline' : 'secondary'}
                        className="capitalize"
                      >
                        {ev.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Users className="h-3.5 w-3.5 text-neutral-400" />
                        {formatNumber(ev.registrationCount)}
                      </span>
                      <span className="text-xs text-neutral-500">
                        {' '}
                        / {formatNumber(ev.expectedAttendees)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation()
                          openEvent(ev.id, 'sessions')
                        }}
                      >
                        Open
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {/* Past events */}
      {past.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-neutral-900">
            Completed events ({past.length})
          </h2>
          <div className="rounded-lg border border-neutral-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-neutral-50">
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Registrations</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {past.map((ev) => (
                  <TableRow
                    key={ev.id}
                    className="cursor-pointer hover:bg-neutral-50"
                    onClick={() => openEvent(ev.id, 'reports')}
                  >
                    <TableCell className="font-medium text-neutral-900">{ev.name}</TableCell>
                    <TableCell className="text-sm text-neutral-700 whitespace-nowrap">
                      {formatDateRange(ev.startDate, ev.endDate)}
                    </TableCell>
                    <TableCell className="text-sm text-neutral-700">{ev.city}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-neutral-100 text-neutral-700">
                        Completed
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      {formatNumber(ev.registrationCount)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation()
                          openEvent(ev.id, 'reports')
                        }}
                      >
                        View reports
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
    </div>
  )
}

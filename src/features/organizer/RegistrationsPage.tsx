import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FilterX,
  Search,
  UserCheck,
  UserMinus,
  Users,
  Hourglass,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { InitialsAvatar, PageHeader, StatCard } from '@/components/shared/Page'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import {
  useEventDetail,
  useExportRegistrations,
  useOfferWaitlistTicket,
  useRegistrationAction,
  useRegistrations,
} from '@/api/hooks'
import type { RegistrationRecord } from '@/api/types'
import { formatNumber } from '@/lib/format'
import { formatEventDateTimeFull } from '@/lib/time'
import { downloadCsv } from '@/lib/csv'
import { usePrototypeStore } from '@/prototype/store'
import { AttendeeDrawer, type AttendeeAction } from './AttendeeDrawer'
import { RegistrationStatusPill } from './RegistrationStatus'
import {
  DiscountCodesTab,
  RegistrationFormTab,
  TicketTypesTab,
  WaitlistTab,
} from './RegistrationTabs'
import { STICKY_HEAD, TABLE_SCROLL } from './tableStyles'

const PAGE_SIZE = 25

const TAB_CLASS =
  'h-11 flex-none rounded-none px-3 group-data-horizontal/tabs:after:bottom-[-1px] data-active:font-semibold'

function TabCount({ value }: { value: number | undefined }) {
  if (value === undefined) return null
  return (
    <span className="tabular rounded-full bg-[#EEF0F4] px-1.5 py-px text-[0.6875rem] font-semibold text-[#374151]">
      {formatNumber(value)}
    </span>
  )
}

export function OrganizerRegistrationsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const clockIso = usePrototypeStore((s) => s.clockIso)
  const [search, setSearch] = useState('')
  const [ticketFilter, setTicketFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [selectedAttendee, setSelectedAttendee] = useState<RegistrationRecord | null>(null)

  const { data: eventData } = useEventDetail(eventId)
  const { data, isLoading, isError, error, refetch } = useRegistrations(eventId, {
    q: search,
    ticketTypeId: ticketFilter,
    status: statusFilter,
    page,
    pageSize: PAGE_SIZE,
  })

  // Unfiltered totals feed the summary strip and tab counts regardless of table filters.
  const allTotals = useRegistrations(eventId, { pageSize: 10 })
  const checkedInTotals = useRegistrations(eventId, { status: 'checked_in', pageSize: 10 })
  const cancelledTotals = useRegistrations(eventId, { status: 'cancelled', pageSize: 10 })
  const refundedTotals = useRegistrations(eventId, { status: 'refunded', pageSize: 10 })

  const regAction = useRegistrationAction(eventId ?? '')
  const exportRegistrations = useExportRegistrations(eventId)
  const offerWaitlist = useOfferWaitlistTicket(eventId ?? '')

  const timeZone = eventData?.event.timeZone ?? 'America/Chicago'
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  const filtersActive = search !== '' || ticketFilter !== 'all' || statusFilter !== 'all'

  const cancelled = cancelledTotals.data?.total
  const refunded = refundedTotals.data?.total
  const allCount = allTotals.data?.total
  const checkedIn = checkedInTotals.data?.total
  const inactive = cancelled !== undefined && refunded !== undefined ? cancelled + refunded : undefined
  const registered = allCount !== undefined && inactive !== undefined ? allCount - inactive : undefined
  const checkedInPct =
    registered && checkedIn !== undefined && registered > 0 ? Math.round((checkedIn / registered) * 100) : 0
  const waitingCount = (data?.waitlist ?? allTotals.data?.waitlist ?? []).filter(
    (w) => w.status === 'waiting',
  ).length
  const waitlistCount = (data ?? allTotals.data)?.waitlist.length

  const handleExportCsv = async () => {
    try {
      const { items } = await exportRegistrations.mutateAsync({
        q: search,
        ticketTypeId: ticketFilter,
        status: statusFilter,
      })
      const rows = items.map((r) => ({
        name: `${r.firstName} ${r.lastName}`,
        email: r.email,
        company: r.company,
        job_title: r.jobTitle,
        ticket_type: r.ticketTypeName,
        status: r.status,
        amount_usd: (r.amountPaidCents / 100).toFixed(2),
        registered_at: r.registeredAt,
      }))
      downloadCsv(rows, `${eventData?.event.slug ?? 'event'}-registrations.csv`)
      toast.success(`Exported ${rows.length} registrations to CSV`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not export registrations')
    }
  }

  const runAttendeeAction = async (regId: string, action: AttendeeAction) => {
    try {
      const updated = await regAction.mutateAsync({ registrationId: regId, action })
      setSelectedAttendee(updated)
      const labels = {
        checkin: 'Attendee checked in',
        resend_confirmation: 'Confirmation email resent (check Prototype Outbox)',
        cancel: 'Registration cancelled',
        refund: 'Registration refunded',
      }
      toast.success(labels[action])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed')
    }
  }

  const handleOfferWaitlist = async (entryId: string, name: string) => {
    try {
      await offerWaitlist.mutateAsync(entryId)
      toast.success(`Offered ticket to ${name} (check Prototype Outbox)`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to offer ticket')
    }
  }

  const clearFilters = () => {
    setSearch('')
    setTicketFilter('all')
    setStatusFilter('all')
    setPage(1)
  }

  const firstRow = data && data.total > 0 ? (data.page - 1) * data.pageSize + 1 : 0
  const lastRow = data ? Math.min(data.total, data.page * data.pageSize) : 0

  return (
    <div>
      <PageHeader
        eyebrow={eventData?.event.name}
        title="Registrations"
        description="Manage attendees, ticket tiers, discount codes, the event-level ticket waitlist, and registration form questions."
        actions={
          <Button
            variant="outline"
            disabled={!data?.total || exportRegistrations.isPending}
            onClick={() => void handleExportCsv()}
          >
            <Download />
            Export CSV
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Registered"
          value={registered !== undefined ? formatNumber(registered) : '—'}
          icon={<Users />}
          hint="Active registrations"
        />
        <StatCard
          label="Checked in"
          value={checkedIn !== undefined ? formatNumber(checkedIn) : '—'}
          icon={<UserCheck />}
          progress={checkedInPct}
          tone="success"
          hint={`${checkedInPct}% of registered`}
        />
        <StatCard
          label="Cancelled / refunded"
          value={inactive !== undefined ? formatNumber(inactive) : '—'}
          icon={<UserMinus />}
          hint={
            inactive !== undefined
              ? `${formatNumber(cancelled ?? 0)} cancelled · ${formatNumber(refunded ?? 0)} refunded`
              : undefined
          }
        />
        <StatCard
          label="Ticket waitlist"
          value={waitlistCount !== undefined ? formatNumber(waitlistCount) : '—'}
          icon={<Hourglass />}
          hint={waitlistCount !== undefined ? `${formatNumber(waitingCount)} waiting for an offer` : undefined}
        />
      </div>

      <Tabs defaultValue="attendees" className="gap-5">
        <TabsList
          variant="line"
          aria-label="Registration sections"
          className="h-11 w-full justify-start gap-2 overflow-x-auto border-b border-border p-0 group-data-horizontal/tabs:h-11"
        >
          <TabsTrigger value="attendees" className={TAB_CLASS}>
            Attendees
            <TabCount value={allCount} />
          </TabsTrigger>
          <TabsTrigger value="tickets" className={TAB_CLASS}>
            Ticket types
            <TabCount value={data?.ticketTypes.length} />
          </TabsTrigger>
          <TabsTrigger value="discounts" className={TAB_CLASS}>
            Discount codes
            <TabCount value={data?.discountCodes.length} />
          </TabsTrigger>
          <TabsTrigger value="waitlist" className={TAB_CLASS}>
            Ticket waitlist
            <TabCount value={waitlistCount} />
          </TabsTrigger>
          <TabsTrigger value="form" className={TAB_CLASS}>
            Registration form
            <TabCount value={data?.questions.length} />
          </TabsTrigger>
        </TabsList>

        <TabsContent value="attendees">
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <div className="flex flex-wrap items-center gap-2.5 border-b border-border/80 px-4 py-3">
              <div className="relative min-w-60 flex-1 sm:max-w-sm">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  aria-label="Search attendees"
                  placeholder="Search name, email, company, title..."
                  className="pl-9"
                />
              </div>

              <Select
                value={ticketFilter}
                onValueChange={(v) => {
                  setTicketFilter(v)
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-48" aria-label="Filter by ticket type">
                  <SelectValue placeholder="All ticket types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All ticket types</SelectItem>
                  {(data?.ticketTypes ?? []).map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={statusFilter}
                onValueChange={(v) => {
                  setStatusFilter(v)
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-40" aria-label="Filter by status">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="checked_in">Checked in</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                </SelectContent>
              </Select>

              {filtersActive && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <FilterX />
                  Clear filters
                </Button>
              )}

              <p
                aria-live="polite"
                className="tabular ml-auto text-sm whitespace-nowrap text-muted-foreground"
              >
                {data ? `${formatNumber(data.total)} ${data.total === 1 ? 'attendee' : 'attendees'}` : ''}
              </p>
            </div>

            {isLoading ? (
              <div className="p-4">
                <LoadingState rows={8} label="Loading registrations" />
              </div>
            ) : isError ? (
              <div className="p-4">
                <ErrorState
                  message={error instanceof Error ? error.message : undefined}
                  onRetry={() => void refetch()}
                />
              </div>
            ) : (data?.items ?? []).length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={<Search />}
                  title="No matching registrations"
                  description="Adjust your search or filters, or share the public registration page to accept registrations."
                  action={
                    filtersActive ? (
                      <Button variant="outline" size="sm" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <>
                <Table containerClassName={TABLE_SCROLL}>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className={STICKY_HEAD}>Attendee</TableHead>
                      <TableHead className={STICKY_HEAD}>Company</TableHead>
                      <TableHead className={STICKY_HEAD}>Ticket type</TableHead>
                      <TableHead className={STICKY_HEAD}>Status</TableHead>
                      <TableHead className={`${STICKY_HEAD} text-right`}>Registered at</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data!.items.map((r) => (
                      <TableRow
                        key={r.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedAttendee(r)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <InitialsAvatar name={`${r.firstName} ${r.lastName}`} />
                            <div className="min-w-0">
                              <button
                                type="button"
                                className="rounded text-left text-sm font-medium text-foreground hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setSelectedAttendee(r)
                                }}
                              >
                                {r.firstName} {r.lastName}
                              </button>
                              <div className="text-xs text-muted-foreground">{r.email}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-foreground">{r.company}</div>
                          <div className="text-xs text-muted-foreground">{r.jobTitle}</div>
                        </TableCell>
                        <TableCell className="text-sm">{r.ticketTypeName}</TableCell>
                        <TableCell>
                          <RegistrationStatusPill status={r.status} />
                        </TableCell>
                        <TableCell className="tabular text-right text-xs text-muted-foreground">
                          {formatEventDateTimeFull(r.registeredAt, timeZone)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 bg-muted/40 px-4 py-2.5 text-sm text-muted-foreground">
                  <span className="tabular">
                    Showing {formatNumber(firstRow)}–{formatNumber(lastRow)} of {formatNumber(data!.total)}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="tabular mr-1 text-xs">
                      Page {data!.page} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                      <ChevronRight />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="tickets">
          {data ? (
            <TicketTypesTab data={data} timeZone={timeZone} clockIso={clockIso} />
          ) : isError ? (
            <ErrorState onRetry={() => void refetch()} />
          ) : (
            <LoadingState rows={4} label="Loading ticket types" />
          )}
        </TabsContent>

        <TabsContent value="discounts">
          {data ? (
            <DiscountCodesTab data={data} />
          ) : isError ? (
            <ErrorState onRetry={() => void refetch()} />
          ) : (
            <LoadingState rows={4} label="Loading discount codes" />
          )}
        </TabsContent>

        <TabsContent value="waitlist">
          {data ? (
            <WaitlistTab
              data={data}
              timeZone={timeZone}
              offering={offerWaitlist.isPending}
              onOffer={(id, name) => void handleOfferWaitlist(id, name)}
            />
          ) : isError ? (
            <ErrorState onRetry={() => void refetch()} />
          ) : (
            <LoadingState rows={4} label="Loading ticket waitlist" />
          )}
        </TabsContent>

        <TabsContent value="form">
          {data ? (
            <RegistrationFormTab data={data} />
          ) : isError ? (
            <ErrorState onRetry={() => void refetch()} />
          ) : (
            <LoadingState rows={4} label="Loading registration form" />
          )}
        </TabsContent>
      </Tabs>

      <AttendeeDrawer
        attendee={selectedAttendee}
        timeZone={timeZone}
        pending={regAction.isPending}
        onClose={() => setSelectedAttendee(null)}
        onAction={runAttendeeAction}
      />
    </div>
  )
}

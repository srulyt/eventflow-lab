import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  CheckCircle2,
  Download,
  Mail,
  RotateCcw,
  Search,
  Send,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Separator } from '@/components/ui/separator'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import {
  useEventDetail,
  useExportRegistrations,
  useOfferWaitlistTicket,
  useRegistrationAction,
  useRegistrations,
} from '@/api/hooks'
import type { RegistrationRecord } from '@/api/types'
import { formatCurrency, formatNumber } from '@/lib/format'
import { formatEventDateTimeFull } from '@/lib/time'
import { downloadCsv } from '@/lib/csv'

export function OrganizerRegistrationsPage() {
  const { eventId } = useParams<{ eventId: string }>()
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
    pageSize: 25,
  })

  const regAction = useRegistrationAction(eventId ?? '')
  const exportRegistrations = useExportRegistrations(eventId)
  const offerWaitlist = useOfferWaitlistTicket(eventId ?? '')

  const timeZone = eventData?.event.timeZone ?? 'America/Chicago'
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  const handleExportCsv = async () => {
    try {
    const { items } = await exportRegistrations.mutateAsync({ q: search, ticketTypeId: ticketFilter, status: statusFilter })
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
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not export registrations')
    }
  }

  const runAttendeeAction = async (
    regId: string,
    action: 'checkin' | 'resend_confirmation' | 'cancel' | 'refund',
  ) => {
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-950">Registrations</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Manage attendees, ticket tiers, discount codes, event-level ticket waitlist, and registration form questions.
          </p>
        </div>
        <Button variant="outline" size="sm" disabled={!data?.total || exportRegistrations.isPending} onClick={() => void handleExportCsv()}>
          <Download className="h-4 w-4 mr-1.5" />
          Export CSV
        </Button>
      </div>

      <Tabs defaultValue="attendees">
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="attendees">
            Attendees {data ? `(${formatNumber(data.total)})` : ''}
          </TabsTrigger>
          <TabsTrigger value="tickets">Ticket types</TabsTrigger>
          <TabsTrigger value="discounts">Discount codes</TabsTrigger>
          <TabsTrigger value="waitlist">
            Ticket waitlist {data && data.waitlist.length > 0 ? `(${data.waitlist.length})` : ''}
          </TabsTrigger>
          <TabsTrigger value="form">Registration form</TabsTrigger>
        </TabsList>

        {/* ATTENDEES TAB */}
        <TabsContent value="attendees" className="space-y-4 pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-sm">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-neutral-400" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search name, email, company, title..."
                className="pl-8"
              />
            </div>

            <Select
              value={ticketFilter}
              onValueChange={(v) => {
                setTicketFilter(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-52">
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
              <SelectTrigger className="w-40">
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
          </div>

          {isLoading ? (
            <LoadingState rows={8} label="Loading registrations" />
          ) : isError ? (
            <ErrorState
              message={error instanceof Error ? error.message : undefined}
              onRetry={() => void refetch()}
            />
          ) : (data?.items ?? []).length === 0 ? (
            <EmptyState
              title="No matching registrations"
              description="Adjust your search or filters, or share the public registration page to accept registrations."
            />
          ) : (
            <>
              <div className="rounded-lg border border-neutral-200 overflow-x-auto">
                <Table>
                  <TableHeader className="bg-neutral-50">
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Company</TableHead>
                      <TableHead>Job title</TableHead>
                      <TableHead>Ticket type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Registered at</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data!.items.map((r) => (
                      <TableRow
                        key={r.id}
                        className="cursor-pointer hover:bg-neutral-50"
                        onClick={() => setSelectedAttendee(r)}
                      >
                        <TableCell className="font-medium text-neutral-900 whitespace-nowrap">
                          <Button variant="link" className="h-auto p-0" onClick={(e) => { e.stopPropagation(); setSelectedAttendee(r) }}>
                            {r.firstName} {r.lastName}
                          </Button>
                        </TableCell>
                        <TableCell className="text-xs text-neutral-600">{r.email}</TableCell>
                        <TableCell className="text-sm text-neutral-700">{r.company}</TableCell>
                        <TableCell className="text-xs text-neutral-600">{r.jobTitle}</TableCell>
                        <TableCell className="text-xs">{r.ticketTypeName}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              r.status === 'checked_in'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : r.status === 'confirmed'
                                  ? 'bg-blue-50 text-[#1D4ED8] border-blue-200'
                                  : 'bg-neutral-100 text-neutral-600'
                            }
                          >
                            {r.status.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-xs text-neutral-500 whitespace-nowrap">
                          {formatEventDateTimeFull(r.registeredAt, timeZone)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="flex items-center justify-between text-xs text-neutral-600">
                <span>
                  Page {data!.page} of {totalPages} · {formatNumber(data!.total)} total
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </TabsContent>

        {/* TICKET TYPES TAB */}
        <TabsContent value="tickets" className="pt-3">
          {(data?.ticketTypes ?? []).length === 0 ? (
            <EmptyState title="No ticket types" description="No ticket types have been configured for this event yet." />
          ) : (
            <div className="rounded-lg border border-neutral-200 overflow-hidden">
              <Table>
                <TableHeader className="bg-neutral-50">
                  <TableRow>
                    <TableHead>Ticket type</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Sold / Quantity</TableHead>
                    <TableHead className="text-right">Sales end</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data!.ticketTypes.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell>
                        <div className="font-medium text-neutral-900">{t.name}</div>
                        <div className="text-xs text-neutral-500">{t.description}</div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {t.priceCents === 0 ? 'Complimentary' : formatCurrency(t.priceCents)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <span className="font-medium">{formatNumber(t.sold)}</span> /{' '}
                        {formatNumber(t.quantity)}
                        {t.sold >= t.quantity && (
                          <Badge variant="secondary" className="ml-2 bg-amber-100 text-amber-900">
                            Sold out
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-xs text-neutral-600 whitespace-nowrap">
                        {formatEventDateTimeFull(t.salesEnd, timeZone)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* DISCOUNT CODES TAB */}
        <TabsContent value="discounts" className="pt-3">
          {(data?.discountCodes ?? []).length === 0 ? (
            <EmptyState title="No discount codes" description="No promotional codes are active for this event." />
          ) : (
            <div className="rounded-lg border border-neutral-200 overflow-hidden">
              <Table>
                <TableHeader className="bg-neutral-50">
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Applies to</TableHead>
                    <TableHead className="text-right">Usage</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data!.discountCodes.map((c) => {
                    const ticketNames = c.appliesToTicketTypeIds
                      .map((id) => data!.ticketTypes.find((t) => t.id === id)?.name ?? id)
                      .join(', ')
                    return (
                      <TableRow key={c.id}>
                        <TableCell className="font-mono font-semibold text-neutral-900">
                          {c.code}
                        </TableCell>
                        <TableCell>
                          {c.percentOff}% off
                          {c.minQuantity ? ` (${c.minQuantity}+ registrations)` : ''}
                        </TableCell>
                        <TableCell className="text-xs text-neutral-600">{ticketNames}</TableCell>
                        <TableCell className="text-right tabular-nums text-sm">
                          {c.usedCount} / {c.usageLimit}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* TICKET WAITLIST TAB */}
        <TabsContent value="waitlist" className="space-y-3 pt-3">
          <p className="text-xs text-neutral-600">
            Event-level waitlist for sold-out ticket types. Waitlists do not apply to sessions.
          </p>
          {(data?.waitlist ?? []).length === 0 ? (
            <EmptyState
              title="No one on the ticket waitlist"
              description="When a ticket type sells out, prospective attendees can join the waitlist from the public registration page."
            />
          ) : (
            <div className="rounded-lg border border-neutral-200 overflow-hidden">
              <Table>
                <TableHeader className="bg-neutral-50">
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Ticket type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data!.waitlist.map((w) => (
                    <TableRow key={w.id}>
                      <TableCell className="font-medium text-neutral-900">
                        {w.name}
                        <div className="text-xs font-normal text-neutral-500">{w.email}</div>
                      </TableCell>
                      <TableCell className="text-sm text-neutral-700">{w.company || '—'}</TableCell>
                      <TableCell className="text-xs">{w.ticketTypeName}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            w.status === 'offered'
                              ? 'bg-blue-50 text-[#1D4ED8] border-blue-200'
                              : 'text-neutral-700'
                          }
                        >
                          {w.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="xs"
                          variant={w.status === 'waiting' ? 'default' : 'outline'}
                          disabled={w.status !== 'waiting' || offerWaitlist.isPending}
                          onClick={() => void handleOfferWaitlist(w.id, w.name)}
                        >
                          <Send className="h-3 w-3 mr-1" />
                          {w.status === 'waiting' ? 'Offer ticket' : 'Offered'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* REGISTRATION FORM TAB */}
        <TabsContent value="form" className="space-y-3 pt-3">
          {(data?.questions ?? []).length === 0 ? (
            <EmptyState
              title="Default registration fields only"
              description="Name, email, company, and job title are always collected."
            />
          ) : (
            <div className="space-y-2.5">
              {data!.questions.map((q) => {
                const addonNames = q.showIfAnyAddonIds?.map(
                  (id) => data!.addons.find((a) => a.id === id)?.name ?? id,
                )
                return (
                  <div
                    key={q.id}
                    className="rounded-lg border border-neutral-200 bg-white p-4 flex flex-wrap items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-neutral-900">
                        {q.label}
                        {q.required && <span className="ml-1 text-red-600">*</span>}
                      </div>
                      <div className="text-xs text-neutral-500 capitalize">
                        Field type: {q.type}
                        {q.options ? ` · Options: ${q.options.join(', ')}` : ''}
                      </div>
                      {addonNames && addonNames.length > 0 && (
                        <Badge
                          variant="outline"
                          className="mt-1 border-blue-200 bg-blue-50 text-[#1D4ED8] text-xs font-normal"
                        >
                          Conditional (show if any): shown when attendee selects {addonNames.join(' or ')}
                        </Badge>
                      )}
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {q.required ? 'Required' : 'Optional'}
                    </Badge>
                  </div>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Attendee Detail Drawer */}
      <Sheet open={Boolean(selectedAttendee)} onOpenChange={(o) => !o && setSelectedAttendee(null)}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
          {selectedAttendee && (
            <>
              <SheetHeader>
                <SheetTitle>
                  {selectedAttendee.firstName} {selectedAttendee.lastName}
                </SheetTitle>
                <SheetDescription>{selectedAttendee.email}</SheetDescription>
              </SheetHeader>

              <div className="space-y-4 px-4 py-3 text-sm">
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                  <div>
                    <div className="text-xs text-neutral-500">Company</div>
                    <div className="font-medium">{selectedAttendee.company}</div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">Job title</div>
                    <div className="font-medium">{selectedAttendee.jobTitle}</div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">Phone</div>
                    <div className="font-medium">{selectedAttendee.phone}</div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">Badge ID</div>
                    <div className="font-mono text-xs font-medium">{selectedAttendee.badgeCode}</div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                    Ticket & Payment
                  </h3>
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Ticket type</span>
                    <span className="font-medium">{selectedAttendee.ticketTypeName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Amount paid</span>
                    <span className="font-medium tabular-nums">
                      {formatCurrency(selectedAttendee.amountPaidCents)}
                    </span>
                  </div>
                  {selectedAttendee.discountCode && (
                    <div className="flex justify-between">
                      <span className="text-neutral-600">Discount code</span>
                      <span className="font-mono text-xs">{selectedAttendee.discountCode}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Status</span>
                    <Badge variant="outline" className="capitalize">
                      {selectedAttendee.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Check-in</span>
                    <span>
                      {selectedAttendee.checkedInAt
                        ? formatEventDateTimeFull(selectedAttendee.checkedInAt, timeZone)
                        : 'Not checked in'}
                    </span>
                  </div>
                  {selectedAttendee.dietaryRequirements && (
                    <div className="flex justify-between">
                      <span className="text-neutral-600">Dietary</span>
                      <span>{selectedAttendee.dietaryRequirements}</span>
                    </div>
                  )}
                </div>

                <Separator />

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                    Actions
                  </h3>
                  <div className="grid gap-2">
                    {selectedAttendee.status === 'confirmed' && (
                      <Button
                        size="sm"
                        disabled={regAction.isPending}
                        onClick={() => void runAttendeeAction(selectedAttendee.id, 'checkin')}
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1.5" />
                        Check in attendee
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={regAction.isPending}
                      onClick={() =>
                        void runAttendeeAction(selectedAttendee.id, 'resend_confirmation')
                      }
                    >
                      <Mail className="h-4 w-4 mr-1.5" />
                      Resend confirmation
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-amber-800 border-amber-200 hover:bg-amber-50"
                      disabled={
                        selectedAttendee.status === 'cancelled' ||
                        selectedAttendee.status === 'refunded' ||
                        regAction.isPending
                      }
                      onClick={() => void runAttendeeAction(selectedAttendee.id, 'cancel')}
                    >
                      <XCircle className="h-4 w-4 mr-1.5" />
                      Cancel registration
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-red-700 border-red-200 hover:bg-red-50"
                      disabled={
                        selectedAttendee.status === 'refunded' || regAction.isPending
                      }
                      onClick={() => void runAttendeeAction(selectedAttendee.id, 'refund')}
                    >
                      <RotateCcw className="h-4 w-4 mr-1.5" />
                      Refund payment
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

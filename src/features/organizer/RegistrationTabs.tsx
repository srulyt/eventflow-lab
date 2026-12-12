import { useMemo } from 'react'
import { ArrowRight, Send, Tag, Ticket, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { MeterBar, StatusPill } from '@/components/shared/Page'
import { EmptyState } from '@/components/shared/StateViews'
import type { RegistrationsResponseDto } from '@/api/types'
import { formatCurrency, formatNumber } from '@/lib/format'
import { formatEventDateTimeFull } from '@/lib/time'
import { STICKY_HEAD, TABLE_SCROLL } from './tableStyles'

const CARD = 'overflow-hidden rounded-xl border border-border bg-card shadow-card'

export function TicketTypesTab({
  data,
  timeZone,
  clockIso,
}: {
  data: RegistrationsResponseDto
  timeZone: string
  clockIso: string
}) {
  if (data.ticketTypes.length === 0) {
    return (
      <EmptyState
        icon={<Ticket />}
        title="No ticket types"
        description="No ticket types have been configured for this event yet."
      />
    )
  }
  return (
    <div className={CARD}>
      <Table containerClassName={TABLE_SCROLL}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={STICKY_HEAD}>Ticket type</TableHead>
            <TableHead className={`${STICKY_HEAD} text-right`}>Price</TableHead>
            <TableHead className={`${STICKY_HEAD} min-w-56`}>Sold / Quantity</TableHead>
            <TableHead className={STICKY_HEAD}>Availability</TableHead>
            <TableHead className={`${STICKY_HEAD} text-right`}>Sales end</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.ticketTypes.map((t) => {
            const soldOut = t.sold >= t.quantity
            const ended = t.salesEnd <= clockIso
            const pct = t.quantity > 0 ? (t.sold / t.quantity) * 100 : 0
            return (
              <TableRow key={t.id}>
                <TableCell className="py-3.5 whitespace-normal">
                  <div className="font-medium text-foreground">{t.name}</div>
                  <div className="max-w-md text-xs text-muted-foreground">{t.description}</div>
                </TableCell>
                <TableCell className="tabular text-right">
                  {t.priceCents === 0 ? 'Complimentary' : formatCurrency(t.priceCents)}
                </TableCell>
                <TableCell>
                  <div className="tabular mb-1.5 flex items-baseline justify-between text-sm">
                    <span>
                      <span className="font-semibold text-foreground">{formatNumber(t.sold)}</span>
                      <span className="text-muted-foreground"> / {formatNumber(t.quantity)}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">{Math.round(pct)}%</span>
                  </div>
                  <MeterBar
                    value={t.sold}
                    max={t.quantity}
                    tone={soldOut ? 'warning' : 'primary'}
                    label={`${t.name}: ${t.sold} of ${t.quantity} sold`}
                  />
                </TableCell>
                <TableCell>
                  {soldOut ? (
                    <StatusPill tone="warning">Sold out</StatusPill>
                  ) : ended ? (
                    <StatusPill tone="neutral">Sales ended</StatusPill>
                  ) : (
                    <StatusPill tone="success">On sale</StatusPill>
                  )}
                </TableCell>
                <TableCell className="tabular text-right text-xs text-muted-foreground">
                  {formatEventDateTimeFull(t.salesEnd, timeZone)}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

export function DiscountCodesTab({ data }: { data: RegistrationsResponseDto }) {
  if (data.discountCodes.length === 0) {
    return (
      <EmptyState
        icon={<Tag />}
        title="No discount codes"
        description="No promotional codes are active for this event."
      />
    )
  }
  return (
    <div className={CARD}>
      <Table containerClassName={TABLE_SCROLL}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={STICKY_HEAD}>Code</TableHead>
            <TableHead className={STICKY_HEAD}>Discount</TableHead>
            <TableHead className={STICKY_HEAD}>Applies to</TableHead>
            <TableHead className={`${STICKY_HEAD} min-w-48`}>Usage</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.discountCodes.map((c) => {
            const ticketNames = c.appliesToTicketTypeIds
              .map((id) => data.ticketTypes.find((t) => t.id === id)?.name ?? id)
              .join(', ')
            return (
              <TableRow key={c.id}>
                <TableCell>
                  <span className="rounded-md bg-[#EEF0F4] px-2 py-1 font-mono text-[0.8125rem] font-semibold text-foreground">
                    {c.code}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="font-medium">{c.percentOff}% off</span>
                  {c.minQuantity ? (
                    <span className="text-muted-foreground"> ({c.minQuantity}+ registrations)</span>
                  ) : null}
                </TableCell>
                <TableCell className="text-sm whitespace-normal text-muted-foreground">
                  {ticketNames}
                </TableCell>
                <TableCell>
                  <div className="tabular mb-1.5 flex justify-between text-sm">
                    <span>
                      <span className="font-semibold">{c.usedCount}</span>
                      <span className="text-muted-foreground"> / {c.usageLimit}</span>
                    </span>
                  </div>
                  <MeterBar
                    value={c.usedCount}
                    max={c.usageLimit}
                    label={`${c.code}: ${c.usedCount} of ${c.usageLimit} used`}
                  />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

export function WaitlistTab({
  data,
  timeZone,
  offering,
  onOffer,
}: {
  data: RegistrationsResponseDto
  timeZone: string
  offering: boolean
  onOffer: (entryId: string, name: string) => void
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Event-level waitlist for sold-out ticket types. Waitlists do not apply to sessions.
      </p>
      {data.waitlist.length === 0 ? (
        <EmptyState
          icon={<Users />}
          title="No one on the ticket waitlist"
          description="When a ticket type sells out, prospective attendees can join the waitlist from the public registration page."
        />
      ) : (
        <div className={CARD}>
          <Table containerClassName={TABLE_SCROLL}>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={STICKY_HEAD}>Name</TableHead>
                <TableHead className={STICKY_HEAD}>Company</TableHead>
                <TableHead className={STICKY_HEAD}>Ticket type</TableHead>
                <TableHead className={`${STICKY_HEAD} text-right`}>Joined</TableHead>
                <TableHead className={STICKY_HEAD}>Status</TableHead>
                <TableHead className={`${STICKY_HEAD} text-right`}>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.waitlist.map((w) => (
                <TableRow key={w.id}>
                  <TableCell>
                    <div className="font-medium text-foreground">{w.name}</div>
                    <div className="text-xs text-muted-foreground">{w.email}</div>
                  </TableCell>
                  <TableCell className="text-sm">{w.company || '—'}</TableCell>
                  <TableCell className="text-sm">{w.ticketTypeName}</TableCell>
                  <TableCell className="tabular text-right text-xs text-muted-foreground">
                    {formatEventDateTimeFull(w.joinedAt, timeZone)}
                  </TableCell>
                  <TableCell>
                    <StatusPill
                      tone={w.status === 'waiting' ? 'warning' : w.status === 'offered' ? 'info' : 'success'}
                    >
                      {w.status === 'waiting' ? 'Waiting' : w.status === 'offered' ? 'Offered' : 'Converted'}
                    </StatusPill>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant={w.status === 'waiting' ? 'default' : 'outline'}
                      disabled={w.status !== 'waiting' || offering}
                      onClick={() => onOffer(w.id, w.name)}
                    >
                      <Send />
                      {w.status === 'waiting' ? 'Offer ticket' : w.status === 'offered' ? 'Offered' : 'Converted'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

const TYPE_LABEL = { text: 'Short text', select: 'Dropdown', checkbox: 'Checkbox' } as const

export function RegistrationFormTab({ data }: { data: RegistrationsResponseDto }) {
  const addonName = useMemo(() => {
    const map = new Map(data.addons.map((a) => [a.id, a.name]))
    return (id: string) => map.get(id) ?? id
  }, [data.addons])

  if (data.questions.length === 0) {
    return (
      <EmptyState
        title="Default registration fields only"
        description="Name, email, company, and job title are always collected."
      />
    )
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Name, email, company, and job title are always collected. Custom questions appear after them, in this
        order.
      </p>
      <ol className={`${CARD} divide-y divide-border/80`}>
        {data.questions.map((q, index) => {
          const addons = q.showIfAnyAddonIds?.map(addonName) ?? []
          return (
            <li key={q.id} className="flex gap-4 px-5 py-4">
              <span className="tabular flex size-7 shrink-0 items-center justify-center rounded-full bg-[#EEF0F4] text-xs font-semibold text-[#374151]">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">{q.label}</span>
                  {q.required && (
                    <span className="text-destructive" aria-hidden="true">
                      *
                    </span>
                  )}
                  <StatusPill tone={q.required ? 'danger' : 'neutral'} dot={false}>
                    {q.required ? 'Required' : 'Optional'}
                  </StatusPill>
                  <StatusPill tone="neutral" dot={false}>
                    {TYPE_LABEL[q.type]}
                  </StatusPill>
                </div>
                {q.options && q.options.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-muted-foreground">Options:</span>
                    {q.options.map((o) => (
                      <span
                        key={o}
                        className="rounded-md border border-border bg-background px-2 py-0.5 text-xs text-foreground"
                      >
                        {o}
                      </span>
                    ))}
                  </div>
                )}
                {addons.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#CFE0FF] bg-accent px-3 py-2 text-[0.8125rem] text-accent-foreground">
                    <span className="font-semibold">Conditional (show if any)</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                    <span>
                      Shown when attendee selects{' '}
                      {addons.map((name, i) => (
                        <span key={name}>
                          {i > 0 && <span className="text-muted-foreground"> or </span>}
                          <span className="rounded bg-card px-1.5 py-0.5 font-medium shadow-card">{name}</span>
                        </span>
                      ))}
                    </span>
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

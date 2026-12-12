import { useState } from 'react'
import { ChevronUp, ShieldCheck, Ticket } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { formatCurrency } from '@/lib/format'
import { formatDateRange } from '@/lib/time'
import type { EventRecord } from '@/api/types'
import type { OrderLine } from './checkout-model'
import { OrganizerLogoTile } from './checkout-chrome'

export interface OrderSummaryData {
  ticket?: OrderLine
  addons: OrderLine[]
  discount?: { label: string; cents: number }
  totalCents: number
  /** True until the server quote has confirmed the total. */
  estimated: boolean
}

function SummaryBody({ event, order }: { event: EventRecord; order: OrderSummaryData }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <OrganizerLogoTile event={event} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{event.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {formatDateRange(event.startDate, event.endDate)} · {event.city}
          </p>
        </div>
      </div>
      <Separator />
      {order.ticket ? (
        <ul className="space-y-2.5 text-sm" aria-label="Order items">
          <li className="flex items-start justify-between gap-3">
            <span className="flex items-start gap-2">
              <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>
                {order.ticket.label}
                <span className="block text-xs text-muted-foreground">1 × ticket</span>
              </span>
            </span>
            <span className="tabular font-medium">{formatCurrency(order.ticket.cents)}</span>
          </li>
          {order.addons.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3 pl-6">
              <span>
                {a.label}
                <span className="block text-xs text-muted-foreground">Add-on</span>
              </span>
              <span className="tabular font-medium">{formatCurrency(a.cents)}</span>
            </li>
          ))}
          {order.discount && (
            <li className="flex items-start justify-between gap-3 pl-6 text-success">
              <span>{order.discount.label}</span>
              <span className="tabular font-medium">−{formatCurrency(order.discount.cents)}</span>
            </li>
          )}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed border-border-strong px-3 py-4 text-center text-sm text-muted-foreground">
          Your selected ticket will appear here.
        </p>
      )}
      <Separator />
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-semibold">{order.estimated ? 'Estimated total' : 'Total due'}</span>
        <span className="tabular text-2xl font-semibold tracking-tight">{order.ticket ? formatCurrency(order.totalCents) : '—'}</span>
      </div>
      <div className="flex items-start gap-2.5 rounded-lg bg-warning-soft px-3 py-2.5 text-xs text-warning">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          <span className="font-semibold">Test mode.</span> This is a simulated checkout; no real card is charged.
        </p>
      </div>
    </div>
  )
}

export function OrderSummaryCard({ event, order }: { event: EventRecord; order: OrderSummaryData }) {
  return (
    <aside
      aria-label="Order summary"
      className="hidden rounded-2xl border border-border bg-card p-5 shadow-card lg:sticky lg:top-[calc(var(--proto-offset,0px)+4.5rem)] lg:block"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[0.9375rem] font-semibold">Order summary</h2>
        <Badge variant="secondary" className="bg-warning-soft text-warning">Test mode</Badge>
      </div>
      <SummaryBody event={event} order={order} />
    </aside>
  )
}

export function MobileSummaryBar({ event, order }: { event: EventRecord; order: OrderSummaryData }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 py-3 shadow-raised backdrop-blur lg:hidden">
        <Button
          variant="ghost"
          className="h-12 w-full justify-between px-2"
          aria-label="View order summary"
          onClick={() => setOpen(true)}
        >
          <span className="flex flex-col items-start leading-tight">
            <span className="text-xs text-muted-foreground">{order.estimated ? 'Estimated total' : 'Total due'}</span>
            <span className="tabular text-lg font-semibold">{formatCurrency(order.totalCents)}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
            Order summary
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          </span>
        </Button>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl">
          <SheetHeader>
            <SheetTitle>Order summary</SheetTitle>
            <SheetDescription>Review your tickets, add-ons and total.</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">
            <SummaryBody event={event} order={order} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}

import type { ReactNode } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  CreditCard,
  Lock,
  Mail,
  QrCode,
  ShieldAlert,
  Utensils,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatCurrency } from '@/lib/format'
import { formatDateRange } from '@/lib/time'
import { cn } from '@/lib/utils'
import { DEMO_EMAIL_PATTERN } from '@/lib/demo-contact'
import type { EventRecord, RegistrationRecord, TicketAddonRecord, TicketTypeRecord } from '@/api/types'
import { OrganizerLogoTile } from './checkout-chrome'
import { readableOn } from './checkout-model'

export function StepCard({
  title,
  description,
  icon,
  badge,
  children,
}: {
  title: string
  description?: string
  icon?: ReactNode
  badge?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-border bg-card shadow-card">
      <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
        <div className="flex items-start gap-3">
          {icon && (
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              {icon}
            </span>
          )}
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          </div>
        </div>
        {badge}
      </header>
      <div className="space-y-6 p-5 sm:p-6">{children}</div>
    </section>
  )
}

export function FieldGroup({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</legend>
      {hint && <p className="-mt-1 text-xs text-muted-foreground">{hint}</p>}
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}

export function Field({
  id,
  label,
  error,
  className,
  children,
}: {
  id: string
  label: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
    </div>
  )
}

export function StepActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">{children}</div>
}

export function TicketCard({
  ticket,
  selected,
  salesEnded,
  onSelect,
  onWaitlist,
}: {
  ticket: TicketTypeRecord
  selected: boolean
  salesEnded: boolean
  onSelect: () => void
  onWaitlist: () => void
}) {
  const remaining = Math.max(0, ticket.quantity - ticket.sold)
  const soldOut = remaining === 0
  const price = ticket.priceCents === 0 ? 'Free' : formatCurrency(ticket.priceCents)

  const body = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-base font-semibold">{ticket.name}</span>
          {soldOut && <Badge variant="secondary" className="bg-warning-soft text-warning">Sold out</Badge>}
          {!soldOut && salesEnded && <Badge variant="secondary">Sales ended</Badge>}
          {!soldOut && !salesEnded && remaining <= 50 && (
            <Badge variant="secondary" className="bg-warning-soft text-warning">Only {remaining} left</Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{ticket.description}</p>
        {ticket.includesMeal && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
            Meal included
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <span className="tabular text-2xl font-semibold tracking-tight">{price}</span>
        {soldOut ? (
          <Button variant="outline" onClick={onWaitlist}>Join waitlist</Button>
        ) : (
          <span
            aria-hidden="true"
            className={cn(
              'flex h-6 w-6 items-center justify-center rounded-full border-2',
              selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border-strong',
            )}
          >
            {selected && <Check className="h-3.5 w-3.5" />}
          </span>
        )}
      </div>
    </div>
  )

  const base = 'block w-full rounded-xl border p-5 text-left transition'
  if (soldOut) {
    return <div className={cn(base, 'border-border bg-muted/50')}>{body}</div>
  }
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`Select ${ticket.name}, ${price}`}
      disabled={salesEnded}
      onClick={onSelect}
      className={cn(
        base,
        'outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60',
        selected
          ? 'border-primary bg-accent/60 ring-2 ring-primary shadow-raised'
          : 'border-border bg-card hover:border-border-strong hover:shadow-raised',
      )}
    >
      {body}
    </button>
  )
}

export function AddonList({
  addons,
  selected,
  onToggle,
}: {
  addons: TicketAddonRecord[]
  selected: string[]
  onToggle: (id: string, checked: boolean) => void
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Optional add-ons</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {addons.map((a) => {
          const checked = selected.includes(a.id)
          return (
            <label
              key={a.id}
              className={cn(
                'flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 transition focus-within:ring-3 focus-within:ring-ring/50',
                checked ? 'border-primary bg-accent/60' : 'border-border bg-card hover:border-border-strong',
              )}
            >
              <span className="flex items-center gap-3">
                <Checkbox
                  checked={checked}
                  onCheckedChange={(c) => onToggle(a.id, c === true)}
                />
                <span className="text-sm font-medium">{a.name}</span>
              </span>
              <span className="tabular text-sm font-semibold">+{formatCurrency(a.priceCents)}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function WaitlistPanel({
  ticketName,
  joined,
  pending,
  values,
  onChange,
  onSubmit,
}: {
  ticketName?: string
  joined: boolean
  pending: boolean
  values: { name: string; email: string; company: string }
  onChange: (field: 'name' | 'email' | 'company', value: string) => void
  onSubmit: (e: React.FormEvent) => void
}) {
  return (
    <section className="rounded-2xl border border-warning/30 bg-warning-soft/60 p-5 sm:p-6">
      <h3 className="text-base font-semibold">Join ticket waitlist{ticketName ? ` · ${ticketName}` : ''}</h3>
      <p className="mt-0.5 text-sm text-muted-foreground">
        We will email you if a spot opens up for this sold-out ticket type.
      </p>
      {joined ? (
        <div className="mt-4 flex items-start gap-2 text-sm font-medium text-success">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          You’re on the waitlist! The organizer can now offer you a ticket from Registrations › Ticket waitlist.
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field id="wl-name" label="Full name">
            <Input id="wl-name" required placeholder="Jordan Rivera" value={values.name} onChange={(e) => onChange('name', e.target.value)} />
          </Field>
          <Field id="wl-email" label="Email">
            <Input
              id="wl-email"
              required
              type="email"
              pattern={DEMO_EMAIL_PATTERN}
              placeholder="name@company.example.com"
              value={values.email}
              onChange={(e) => onChange('email', e.target.value)}
            />
          </Field>
          <Field id="wl-company" label="Company">
            <Input id="wl-company" placeholder="Northwind Freight" value={values.company} onChange={(e) => onChange('company', e.target.value)} />
          </Field>
          <div className="sm:col-span-3">
            <Button type="submit" disabled={pending}>Join waitlist</Button>
          </div>
        </form>
      )}
    </section>
  )
}

export function TestPaymentPanel() {
  return (
    <div className="space-y-5">
      <Alert className="border-warning/30 bg-warning-soft text-warning">
        <ShieldAlert className="h-4 w-4" />
        <AlertTitle className="text-sm font-semibold">Test mode — no real charge</AlertTitle>
        <AlertDescription className="text-xs text-warning">
          Never enter real payment card details. This prefilled test card simulates a successful checkout.
        </AlertDescription>
      </Alert>
      <div className="relative overflow-hidden rounded-xl border border-border-strong bg-muted/40 p-5">
        <span className="absolute right-4 top-4 rounded-md border border-warning/40 bg-warning-soft px-2 py-0.5 text-[0.6875rem] font-bold tracking-widest text-warning">
          TEST MODE
        </span>
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
          <Lock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          Card details
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="pay-number" label="Test card number (read-only)" className="sm:col-span-2">
            <div className="relative">
              <CreditCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input id="pay-number" readOnly value="4242 •••• •••• 4242 (Stripe Test Card)" className="h-11 bg-card pl-9 font-mono text-sm" />
            </div>
          </Field>
          <Field id="pay-exp" label="Expiry">
            <Input id="pay-exp" readOnly value="12 / 29" className="h-11 bg-card font-mono text-sm" />
          </Field>
          <Field id="pay-cvc" label="CVC">
            <Input id="pay-cvc" readOnly value="424" className="h-11 bg-card font-mono text-sm" />
          </Field>
        </div>
      </div>
    </div>
  )
}

export function ConfirmationView({
  event,
  registration,
  onAddToCalendar,
}: {
  event: EventRecord
  registration: RegistrationRecord
  onAddToCalendar: () => void
}) {
  const nextSteps = [
    { icon: Mail, title: 'Check your email', text: 'Your confirmation was logged in the Prototype Outbox.' },
    { icon: CalendarPlus, title: 'Save the dates', text: 'Add the event to your calendar so you don’t miss it.' },
    { icon: QrCode, title: 'Bring your QR code', text: 'Show it at the door for fast check-in and badge printing.' },
  ]
  return (
    <div className="space-y-8">
      <div className="space-y-4 text-center">
        <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
          <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-success/20 [animation-iteration-count:2]" />
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-success text-white shadow-raised animate-in zoom-in-50 duration-500">
            <Check className="h-10 w-10" strokeWidth={3} aria-hidden="true" />
          </span>
        </div>
        <div>
          <h2 className="text-3xl font-semibold tracking-tight">You’re registered!</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
            A confirmation email for <strong className="text-foreground">{registration.email}</strong> has been logged in the Prototype Outbox.
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,22rem)_1fr]">
        <article
          aria-label="Your ticket"
          className="mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-card shadow-raised"
        >
          <div className="flex items-center gap-3 px-5 py-4" style={{ backgroundColor: event.brandingAccentColor, color: readableOn(event.brandingAccentColor) }}>
            <OrganizerLogoTile event={event} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{event.name}</p>
              <p className="truncate text-xs opacity-90">{formatDateRange(event.startDate, event.endDate)} · {event.city}</p>
            </div>
          </div>
          <div className="flex flex-col items-center gap-3 border-b border-dashed border-border-strong px-5 py-6">
            <div className="rounded-xl border border-border bg-white p-3">
              <QRCodeSVG value={`EVENTFLOW:${event.id}:${registration.badgeCode}`} size={168} />
            </div>
            <div className="font-mono text-xs text-muted-foreground">Badge ID: {registration.badgeCode}</div>
          </div>
          <div className="space-y-1 px-5 py-4 text-sm">
            <p className="text-base font-semibold">{registration.firstName} {registration.lastName}</p>
            <p className="text-muted-foreground">{registration.company}</p>
            <p className="pt-1"><Badge variant="secondary">{registration.ticketTypeName}</Badge></p>
          </div>
        </article>

        <div className="space-y-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Next steps</h3>
          <ol className="space-y-4">
            {nextSteps.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <Button size="lg" variant="outline" className="h-11 w-full sm:w-auto" onClick={onAddToCalendar}>
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            Add to calendar (.ics)
          </Button>
        </div>
      </div>
    </div>
  )
}

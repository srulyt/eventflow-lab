import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  CreditCard,
  MapPin,
  ShieldAlert,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { EventFlowWordmark } from '@/components/shared/EventFlowWordmark'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import {
  useCheckout,
  useCheckoutQuote,
  useCreateRegistration,
  useEventDetail,
  useJoinWaitlist,
  type CheckoutQuote,
} from '@/api/hooks'
import type { RegistrationRecord } from '@/api/types'
import { formatCurrency } from '@/lib/format'
import { formatDateRange, localToUtcIso } from '@/lib/time'
import { downloadIcs } from '@/lib/ics'
import { usePrototypeStore } from '@/prototype/store'
import { DEMO_EMAIL_PATTERN, demoEmail, demoPhone } from '@/lib/demo-contact'

type Step = 'info' | 'tickets' | 'details' | 'discount' | 'payment' | 'confirmation'
const STEPS: [Step, string][] = [
  ['info', 'Event info'], ['tickets', 'Tickets'], ['details', 'Attendee details'],
  ['discount', 'Discount'], ['payment', 'Payment'], ['confirmation', 'Confirmation'],
]
const attendeeDetails = z.object({
  firstName: z.string().trim().min(1), lastName: z.string().trim().min(1),
  email: demoEmail, phone: demoPhone.or(z.literal('')),
  company: z.string().trim().min(1), jobTitle: z.string().trim().min(1),
})

export function PublicRegistrationPage() {
  const { eventId } = useParams<{ eventId: string }>()
  return <RegistrationFlow key={eventId} eventId={eventId} />
}

function RegistrationFlow({ eventId }: { eventId?: string }) {
  const { clockIso } = usePrototypeStore()

  const { data: eventData, isLoading, isError, error, refetch } = useEventDetail(eventId)
  const checkout = useCheckout(eventData?.event.id)
  const quoteRequest = useCheckoutQuote(eventData?.event.id ?? '')
  const createReg = useCreateRegistration(eventData?.event.id ?? '')
  const joinWaitlist = useJoinWaitlist(eventData?.event.id ?? '')

  const [step, setStep] = useState<Step>('info')
  const [selectedTicketId, setSelectedTicketId] = useState<string>('')
  const [selectedAddons, setSelectedAddons] = useState<string[]>([])
  const { register, handleSubmit, formState: { errors }, getValues } = useForm<z.infer<typeof attendeeDetails>>({
    resolver: zodResolver(attendeeDetails),
    defaultValues: { firstName: '', lastName: '', email: '', phone: '555-0188', company: '', jobTitle: '' },
  })
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [discountInput, setDiscountInput] = useState('')
  const [quote, setQuote] = useState<CheckoutQuote | null>(null)
  const [confirmedReg, setConfirmedReg] = useState<RegistrationRecord | null>(null)

  // Waitlist form for sold-out tickets
  const [waitlistTicketId, setWaitlistTicketId] = useState<string | null>(null)
  const [wlName, setWlName] = useState('')
  const [wlEmail, setWlEmail] = useState('')
  const [wlCompany, setWlCompany] = useState('')
  const [wlJoined, setWlJoined] = useState(false)

  if (isLoading) return <div className="p-8 max-w-3xl mx-auto"><LoadingState rows={5} /></div>
  if (isError || !eventData) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <ErrorState
          message={error instanceof Error ? error.message : 'Event not found'}
          onRetry={() => void refetch()}
        />
      </div>
    )
  }

  const { event } = eventData
  const ticketTypes = checkout.data?.ticketTypes ?? []
  const addons = checkout.data?.addons ?? []
  const questions = (checkout.data?.questions ?? []).filter((question) =>
    !question.showIfAnyAddonIds || question.showIfAnyAddonIds.some((id) => selectedAddons.includes(id)))

  const selectedTicket = ticketTypes.find((t) => t.id === selectedTicketId)

  const handleQuote = async (goToPayment: boolean) => {
    if (!selectedTicket) return
    try {
      setQuote(await quoteRequest.mutateAsync({
        ticketTypeId: selectedTicket.id, addonIds: selectedAddons, discountCode: discountInput,
      }))
      if (goToPayment) setStep('payment')
    } catch (error) {
      setQuote(null)
      toast.error(error instanceof Error ? error.message : 'Could not calculate the total')
    }
  }

  const handlePayAndComplete = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTicket) return
    try {
      const reg = await createReg.mutateAsync({
        ...getValues(),
        ticketTypeId: selectedTicket.id,
        addonIds: selectedAddons,
        dietaryRequirements: answers[questions.find((question) => question.label.startsWith('Dietary requirements'))?.id ?? ''],
        discountCode: quote?.discount?.code,
        answers,
      })
      setConfirmedReg(reg)
      setStep('confirmation')
      toast.success('Registration complete! Confirmation email sent to Prototype Outbox.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Registration failed')
    }
  }

  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!waitlistTicketId || !wlName.trim() || !wlEmail.trim()) return
    try {
      await joinWaitlist.mutateAsync({
        ticketTypeId: waitlistTicketId,
        name: wlName,
        email: wlEmail,
        company: wlCompany,
      })
      setWlJoined(true)
      toast.success('Added to the event ticket waitlist')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not join waitlist')
    }
  }

  const handleDownloadEventIcs = () => {
    downloadIcs(
      event.name,
      [
        {
          uid: `reg-${event.id}`,
          title: event.name,
          location: `${event.venueName}, ${event.city}`,
          startUtcIso: localToUtcIso(event.startDate, '09:00', event.timeZone),
          endUtcIso: localToUtcIso(event.endDate, '17:00', event.timeZone),
        },
      ],
      `${event.slug}.ics`,
      clockIso,
    )
  }

  return (
    <div className="min-h-screen bg-neutral-50 pb-16">
      {/* Header */}
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <EventFlowWordmark />
          <Link to="/" className="text-xs text-neutral-500 hover:text-neutral-900">
            Prototype launcher
          </Link>
        </div>
      </header>

      {/* Event Info Hero */}
      <div className="bg-slate-900 text-white">
        <div className="mx-auto max-w-3xl px-4 py-7 space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold">{event.name}</h1>
          <div className="flex flex-wrap gap-4 text-sm text-white/90">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {formatDateRange(event.startDate, event.endDate)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {event.venueName}, {event.city}
            </span>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-3xl px-4 pt-6 space-y-6">
        {/* Stepper */}
        <ol aria-label="Registration steps" className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500">
          {STEPS.map(([id, label], i) => (
            <li key={id} aria-current={step === id ? 'step' : undefined} className={step === id ? 'font-semibold text-primary' : ''}>
              {i + 1}. {label}
            </li>
          ))}
        </ol>

        {step === 'info' && (
          <Card>
            <CardHeader>
              <CardTitle>Register for {event.name}</CardTitle>
              <CardDescription>Choose a ticket and complete a simulated checkout. Use fictional details only.</CardDescription>
            </CardHeader>
            <CardContent><Button onClick={() => setStep('tickets')}>View tickets</Button></CardContent>
          </Card>
        )}

        {/* STEP 1: TICKETS */}
        {step === 'tickets' && (
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Select your ticket</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {checkout.isLoading && <LoadingState rows={3} label="Loading available tickets" />}
                {checkout.isError && <ErrorState message={checkout.error.message} onRetry={() => void checkout.refetch()} />}
                {checkout.isSuccess && !ticketTypes.length && (
                  <EmptyState title="No tickets available" description="The organizer hasn’t opened registration for this event." />
                )}
                {ticketTypes.map((t) => {
                  const soldOut = t.sold >= t.quantity
                  const salesEnded = clockIso >= t.salesEnd
                  const isSelected = selectedTicketId === t.id

                  return (
                    <div
                      key={t.id}
                      className={`rounded-lg border p-4 transition ${
                        isSelected
                          ? 'border-[#2563EB] bg-blue-50/40 ring-1 ring-[#2563EB]'
                          : 'border-neutral-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-neutral-950">{t.name}</span>
                            {soldOut && (
                              <Badge variant="secondary" className="bg-amber-100 text-amber-900">
                                Sold out
                              </Badge>
                            )}
                            {!soldOut && salesEnded && (
                              <Badge variant="secondary">Sales ended</Badge>
                            )}
                          </div>
                          <p className="text-xs text-neutral-600">{t.description}</p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-base font-bold tabular-nums text-neutral-950">
                            {t.priceCents === 0 ? 'Free' : formatCurrency(t.priceCents)}
                          </span>
                          {soldOut ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setWaitlistTicketId(t.id)
                                setWlJoined(false)
                              }}
                            >
                              Join waitlist
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant={isSelected ? 'default' : 'outline'}
                              aria-label={`Select ${t.name}`}
                              aria-pressed={isSelected}
                              disabled={salesEnded}
                              onClick={() => { setSelectedTicketId(t.id); setQuote(null) }}
                            >
                              {isSelected ? 'Selected' : 'Select'}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}

                {/* Add-ons */}
                {addons.length > 0 && selectedTicket && (
                  <div className="pt-3 space-y-2">
                    <Label className="text-sm font-semibold">Optional add-ons</Label>
                    {addons.map((a) => (
                      <label
                        key={a.id}
                        className="flex items-center justify-between rounded-md border border-neutral-200 p-3 cursor-pointer hover:bg-neutral-50"
                      >
                        <div className="flex items-center gap-2.5">
                          <Checkbox
                            checked={selectedAddons.includes(a.id)}
                            onCheckedChange={(checked) => {
                              setSelectedAddons((prev) =>
                                checked ? [...prev, a.id] : prev.filter((id) => id !== a.id),
                              )
                            }}
                          />
                          <span className="text-sm font-medium text-neutral-900">{a.name}</span>
                        </div>
                        <span className="text-sm font-semibold tabular-nums">
                          +{formatCurrency(a.priceCents)}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                <div className="flex justify-end pt-3">
                  <Button
                    disabled={!selectedTicket}
                    onClick={() => setStep('details')}
                  >
                    Continue to details
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Waitlist Panel when Join waitlist clicked */}
            {waitlistTicketId && (
              <Card className="border-amber-300">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Join ticket waitlist</CardTitle>
                  <CardDescription className="text-xs">
                    We will email you if a spot opens up for this sold-out ticket type.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {wlJoined ? (
                    <div className="flex items-center gap-2 text-sm text-emerald-700 font-medium">
                      <CheckCircle2 className="h-4 w-4" />
                      You’re on the waitlist! The organizer can now offer you a ticket from Registrations › Ticket waitlist.
                    </div>
                  ) : (
                    <form onSubmit={handleJoinWaitlist} className="grid gap-3 sm:grid-cols-3">
                      <Input
                        required
                        placeholder="Full name"
                        value={wlName}
                        onChange={(e) => setWlName(e.target.value)}
                      />
                      <Input
                        required
                        type="email"
                        pattern={DEMO_EMAIL_PATTERN}
                        placeholder="name@company.example.com"
                        value={wlEmail}
                        onChange={(e) => setWlEmail(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <Input
                          placeholder="Company"
                          value={wlCompany}
                          onChange={(e) => setWlCompany(e.target.value)}
                        />
                        <Button type="submit" size="sm" disabled={joinWaitlist.isPending}>
                          Join
                        </Button>
                      </div>
                    </form>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* STEP 2: ATTENDEE DETAILS + CONDITIONAL QUESTION + DISCOUNT */}
        {step === 'details' && selectedTicket && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Attendee details</CardTitle>
              <CardDescription className="text-xs">
                Use fictional data only (e.g., emails ending in @example.com, phones 555-01xx).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSubmit(() => setStep('discount'))}
                className="space-y-4"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-first">First name</Label>
                    <Input
                      id="reg-first"
                      required
                      {...register('firstName')}
                      placeholder="Jordan"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-last">Last name</Label>
                    <Input
                      id="reg-last"
                      required
                      {...register('lastName')}
                      placeholder="Rivera"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-email">Work email</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      required
                      {...register('email')}
                      aria-invalid={!!errors.email}
                      placeholder="jordan.rivera@example.com"
                    />
                    {errors.email && <p className="text-sm text-destructive" role="alert">{errors.email.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-phone">Phone</Label>
                    <Input
                      id="reg-phone"
                      {...register('phone')}
                      aria-invalid={!!errors.phone}
                      placeholder="555-0188"
                    />
                    {errors.phone && <p className="text-sm text-destructive" role="alert">{errors.phone.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-company">Company</Label>
                    <Input
                      id="reg-company"
                      required
                      {...register('company')}
                      placeholder="Northwind Freight"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-title">Job title</Label>
                    <Input
                      id="reg-title"
                      required
                      {...register('jobTitle')}
                      placeholder="Analytics Lead"
                    />
                  </div>
                </div>

                {questions.map((question) => (
                  <div key={question.id} className="space-y-1.5">
                    <Label htmlFor={question.id}>{question.label}</Label>
                    {question.showIfAnyAddonIds && <p className="text-xs text-neutral-600">Shown because you selected a meal add-on.</p>}
                    {question.type === 'select' ? (
                      <select id={question.id} required={question.required} value={answers[question.id] ?? ''}
                        className="w-full rounded-md border bg-white px-3 py-2 text-sm"
                        onChange={(e) => setAnswers({ ...answers, [question.id]: e.target.value })}>
                        <option value="">Choose an option</option>
                        {question.options?.map((option) => <option key={option}>{option}</option>)}
                      </select>
                    ) : (
                      <Input id={question.id} required={question.required} value={answers[question.id] ?? ''}
                        onChange={(e) => setAnswers({ ...answers, [question.id]: e.target.value })} />
                    )}
                  </div>
                ))}

                <div className="flex items-center justify-between pt-2">
                  <Button type="button" variant="outline" onClick={() => setStep('tickets')}>
                    <ArrowLeft className="h-4 w-4 mr-1.5" />
                    Back
                  </Button>
                  <Button type="submit">
                    Continue to discount
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {step === 'discount' && selectedTicket && (
          <Card>
            <CardHeader><CardTitle>Discount code</CardTitle><CardDescription>Enter a code or continue without one.</CardDescription></CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void handleQuote(true) }}>
                <Label htmlFor="reg-discount">Discount code (optional)</Label>
                <div className="flex gap-2">
                  <Input id="reg-discount" value={discountInput} placeholder="e.g. SWALUMNI15"
                    onChange={(e) => { setDiscountInput(e.target.value); setQuote(null) }} />
                  <Button type="button" variant="outline" disabled={quoteRequest.isPending || !discountInput.trim()} onClick={() => void handleQuote(false)}>Apply</Button>
                </div>
                {quote?.discount && <p role="status">Applied {quote.discount.code} ({quote.discount.percentOff}% off)</p>}
                <div className="flex justify-between gap-2">
                  <Button type="button" variant="outline" onClick={() => setStep('details')}>Back</Button>
                  <Button type="submit" disabled={quoteRequest.isPending}>Continue to payment</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* STEP 3: TEST MODE PAYMENT */}
        {step === 'payment' && selectedTicket && quote && (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-[#2563EB]" />
                  Payment
                </CardTitle>
                <Badge className="bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-100">
                  Test mode
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePayAndComplete} className="space-y-4">
                <Alert className="border-amber-300 bg-amber-50 text-amber-950">
                  <ShieldAlert className="h-4 w-4 text-amber-700" />
                  <AlertTitle className="text-sm font-semibold">Test mode — no real charge</AlertTitle>
                  <AlertDescription className="text-xs text-amber-900">
                    Never enter real payment card details. This prefilled test card simulates a successful checkout.
                  </AlertDescription>
                </Alert>

                <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span>{selectedTicket.name}</span>
                    <span className="tabular-nums">{formatCurrency(quote.ticketCents)}</span>
                  </div>
                  {selectedAddons.map((aid) => {
                    const ad = addons.find((a) => a.id === aid)
                    if (!ad) return null
                    return (
                      <div key={aid} className="flex justify-between text-neutral-600">
                        <span>{ad.name}</span>
                        <span className="tabular-nums">{formatCurrency(ad.priceCents)}</span>
                      </div>
                    )
                  })}
                  <Separator className="my-2" />
                  <div className="flex justify-between font-bold text-base">
                    <span>Total</span>
                    <span className="tabular-nums">{formatCurrency(quote.totalCents)}</span>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Test card number (read-only)</Label>
                    <Input readOnly value="4242 •••• •••• 4242 (Stripe Test Card)" className="bg-neutral-50 font-mono text-xs" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Expiry</Label>
                    <Input readOnly value="12 / 29" className="bg-neutral-50 font-mono text-xs" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>CVC</Label>
                    <Input readOnly value="424" className="bg-neutral-50 font-mono text-xs" />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button type="button" variant="outline" onClick={() => setStep('discount')}>
                    <ArrowLeft className="h-4 w-4 mr-1.5" />
                    Back
                  </Button>
                  <Button type="submit" disabled={createReg.isPending}>
                    Pay {formatCurrency(quote.totalCents)} (Test mode)
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* STEP 4: CONFIRMATION */}
        {step === 'confirmation' && confirmedReg && (
          <Card className="border-emerald-300">
            <CardContent className="p-6 text-center space-y-5">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 mx-auto">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-neutral-950">You’re registered!</h2>
                <p className="mt-1 text-sm text-neutral-600">
                  A confirmation email for <strong>{confirmedReg.email}</strong> has been logged in the Prototype Outbox.
                </p>
              </div>

              <div className="inline-flex flex-col items-center rounded-xl border border-neutral-200 bg-white p-4">
                <QRCodeSVG
                  value={`EVENTFLOW:${event.id}:${confirmedReg.badgeCode}`}
                  size={160}
                />
                <div className="mt-2 font-mono text-xs text-neutral-600">
                  Badge ID: {confirmedReg.badgeCode}
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                <Button variant="outline" onClick={handleDownloadEventIcs}>
                  <CalendarPlus className="h-4 w-4 mr-1.5" />
                  Add to calendar (.ics)
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}

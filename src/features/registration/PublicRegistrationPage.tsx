import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, ArrowRight, CreditCard, Lock, TicketPercent, Ticket, UserRound, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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
import { localToUtcIso } from '@/lib/time'
import { downloadIcs } from '@/lib/ics'
import { usePrototypeStore } from '@/prototype/store'
import { demoEmail, demoPhone } from '@/lib/demo-contact'
import { type Step } from './checkout-model'
import { CheckoutHeader, EventHero, JourneySteps } from './checkout-chrome'
import { MobileSummaryBar, OrderSummaryCard, type OrderSummaryData } from './order-summary'
import {
  AddonList,
  ConfirmationView,
  Field,
  FieldGroup,
  StepActions,
  StepCard,
  TestPaymentPanel,
  TicketCard,
  WaitlistPanel,
} from './checkout-steps'

const attendeeDetails = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name'),
  lastName: z.string().trim().min(1, 'Enter your last name'),
  email: demoEmail,
  phone: demoPhone.or(z.literal('')),
  company: z.string().trim().min(1, 'Enter your company'),
  jobTitle: z.string().trim().min(1, 'Enter your job title'),
})

function PageShell({ children, header }: { children: React.ReactNode; header?: React.ReactNode }) {
  return (
    <div className="min-h-[calc(100vh-var(--proto-offset,0px))] bg-background text-foreground">
      {header}
      {children}
    </div>
  )
}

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
  const [missingAnswers, setMissingAnswers] = useState<string[]>([])
  const [discountInput, setDiscountInput] = useState('')
  const [discountError, setDiscountError] = useState('')
  const [quote, setQuote] = useState<CheckoutQuote | null>(null)
  const [confirmedReg, setConfirmedReg] = useState<RegistrationRecord | null>(null)

  // Waitlist form for sold-out tickets
  const [waitlistTicketId, setWaitlistTicketId] = useState<string | null>(null)
  const [wl, setWl] = useState({ name: '', email: '', company: '' })
  const [wlJoined, setWlJoined] = useState(false)

  if (isLoading) {
    return (
      <PageShell>
        <div className="mx-auto max-w-3xl px-4 py-10"><LoadingState rows={5} label="Loading event" /></div>
      </PageShell>
    )
  }
  if (isError || !eventData) {
    return (
      <PageShell>
        <div className="mx-auto max-w-3xl px-4 py-10">
          <ErrorState
            message={error instanceof Error ? error.message : 'Event not found'}
            onRetry={() => void refetch()}
          />
        </div>
      </PageShell>
    )
  }

  const { event } = eventData
  const ticketTypes = checkout.data?.ticketTypes ?? []
  const addons = checkout.data?.addons ?? []
  const questions = (checkout.data?.questions ?? []).filter((question) =>
    !question.showIfAnyAddonIds || question.showIfAnyAddonIds.some((id) => selectedAddons.includes(id)))

  const selectedTicket = ticketTypes.find((t) => t.id === selectedTicketId)
  const waitlistTicket = ticketTypes.find((t) => t.id === waitlistTicketId)

  const addonLines = selectedAddons.flatMap((id) => {
    const addon = addons.find((a) => a.id === id)
    return addon ? [{ id, label: addon.name, cents: addon.priceCents }] : []
  })
  const order: OrderSummaryData = {
    ticket: selectedTicket ? { id: selectedTicket.id, label: selectedTicket.name, cents: selectedTicket.priceCents } : undefined,
    addons: addonLines,
    discount: quote?.discount && selectedTicket
      ? {
          label: `${quote.discount.code} (${quote.discount.percentOff}% off)`,
          cents: Math.max(0, selectedTicket.priceCents - quote.ticketCents),
        }
      : undefined,
    totalCents: quote?.totalCents
      ?? (selectedTicket ? selectedTicket.priceCents + addonLines.reduce((sum, a) => sum + a.cents, 0) : 0),
    estimated: !quote,
  }

  const handleQuote = async (goToPayment: boolean) => {
    if (!selectedTicket) return
    try {
      setDiscountError('')
      setQuote(await quoteRequest.mutateAsync({
        ticketTypeId: selectedTicket.id, addonIds: selectedAddons, discountCode: discountInput,
      }))
      if (goToPayment) setStep('payment')
    } catch (error) {
      setQuote(null)
      const message = error instanceof Error ? error.message : 'Could not calculate the total'
      setDiscountError(message)
      toast.error(message)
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
      window.scrollTo({ top: 0 })
      toast.success('Registration complete! Confirmation email sent to Prototype Outbox.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Registration failed')
    }
  }

  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!waitlistTicketId || !wl.name.trim() || !wl.email.trim()) return
    try {
      await joinWaitlist.mutateAsync({
        ticketTypeId: waitlistTicketId,
        name: wl.name,
        email: wl.email,
        company: wl.company,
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

  const goTo = (next: Step) => {
    setStep(next)
    window.scrollTo({ top: 0 })
  }

  const submitDetails = () => {
    const missing = questions.filter((q) => q.required && !answers[q.id]?.trim()).map((q) => q.id)
    setMissingAnswers(missing)
    if (missing.length) return
    goTo('discount')
  }

  const inFlow = step !== 'info' && step !== 'confirmation'

  return (
    <PageShell header={<CheckoutHeader event={event} />}>
      <main className={`mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10 ${inFlow ? 'pb-28 lg:pb-12' : ''}`}>
        <JourneySteps step={step} onNavigate={goTo} />

        {step === 'info' && (
          <>
            <EventHero event={event} onStart={() => goTo('tickets')} />
            <ol className="grid gap-4 sm:grid-cols-3" aria-label="How registration works">
              {[
                { icon: Ticket, title: 'Pick a ticket', text: 'Choose the pass that fits and add any extras.' },
                { icon: UserRound, title: 'Tell us who’s coming', text: 'Share your details so we can print your badge.' },
                { icon: Wallet, title: 'Pay in test mode', text: 'A simulated checkout. No real card is ever charged.' },
              ].map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-card">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold"><span className="text-muted-foreground">{i + 1}. </span>{title}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}

        {inFlow && (
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="min-w-0 space-y-6">
              {/* TICKETS */}
              {step === 'tickets' && (
                <>
                  <StepCard
                    title="Select your ticket"
                    description={`Choose how you’ll attend ${event.name}.`}
                    icon={<Ticket className="h-4 w-4" aria-hidden="true" />}
                  >
                    <div className="space-y-3">
                      {checkout.isLoading && <LoadingState rows={3} label="Loading available tickets" />}
                      {checkout.isError && <ErrorState message={checkout.error.message} onRetry={() => void checkout.refetch()} />}
                      {checkout.isSuccess && !ticketTypes.length && (
                        <EmptyState title="No tickets available" description="The organizer hasn’t opened registration for this event." />
                      )}
                      {ticketTypes.map((t) => (
                        <TicketCard
                          key={t.id}
                          ticket={t}
                          selected={selectedTicketId === t.id}
                          salesEnded={clockIso >= t.salesEnd}
                          onSelect={() => { setSelectedTicketId(t.id); setQuote(null) }}
                          onWaitlist={() => { setWaitlistTicketId(t.id); setWlJoined(false) }}
                        />
                      ))}
                    </div>

                    {addons.length > 0 && selectedTicket && (
                      <AddonList
                        addons={addons}
                        selected={selectedAddons}
                        onToggle={(id, checked) => {
                          setQuote(null)
                          setSelectedAddons((prev) => (checked ? [...prev, id] : prev.filter((a) => a !== id)))
                        }}
                      />
                    )}

                    <StepActions>
                      <p className="text-sm text-muted-foreground">
                        {selectedTicket ? `${selectedTicket.name} selected.` : 'Select a ticket to continue.'}
                      </p>
                      <Button size="lg" className="h-11" disabled={!selectedTicket} onClick={() => goTo('details')}>
                        Continue to details
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </StepActions>
                  </StepCard>

                  {waitlistTicketId && (
                    <WaitlistPanel
                      ticketName={waitlistTicket?.name}
                      joined={wlJoined}
                      pending={joinWaitlist.isPending}
                      values={wl}
                      onChange={(field, value) => setWl((prev) => ({ ...prev, [field]: value }))}
                      onSubmit={handleJoinWaitlist}
                    />
                  )}
                </>
              )}

              {/* ATTENDEE DETAILS + CONDITIONAL QUESTION */}
              {step === 'details' && selectedTicket && (
                <StepCard
                  title="Attendee details"
                  description="Use fictional data only (e.g., emails ending in @example.com, phones 555-01xx)."
                  icon={<UserRound className="h-4 w-4" aria-hidden="true" />}
                >
                  <form noValidate onSubmit={handleSubmit(submitDetails)} className="space-y-6">
                    <FieldGroup title="About you">
                      <Field id="reg-first" label="First name" error={errors.firstName?.message}>
                        <Input id="reg-first" required className="h-10" {...register('firstName')} aria-invalid={!!errors.firstName} placeholder="Jordan" />
                      </Field>
                      <Field id="reg-last" label="Last name" error={errors.lastName?.message}>
                        <Input id="reg-last" required className="h-10" {...register('lastName')} aria-invalid={!!errors.lastName} placeholder="Rivera" />
                      </Field>
                      <Field id="reg-email" label="Work email" error={errors.email?.message}>
                        <Input id="reg-email" type="email" required className="h-10" {...register('email')} aria-invalid={!!errors.email} placeholder="jordan.rivera@example.com" />
                      </Field>
                      <Field id="reg-phone" label="Phone" error={errors.phone?.message}>
                        <Input id="reg-phone" className="h-10" {...register('phone')} aria-invalid={!!errors.phone} placeholder="555-0188" />
                      </Field>
                    </FieldGroup>

                    <FieldGroup title="Your organization">
                      <Field id="reg-company" label="Company" error={errors.company?.message}>
                        <Input id="reg-company" required className="h-10" {...register('company')} aria-invalid={!!errors.company} placeholder="Northwind Freight" />
                      </Field>
                      <Field id="reg-title" label="Job title" error={errors.jobTitle?.message}>
                        <Input id="reg-title" required className="h-10" {...register('jobTitle')} aria-invalid={!!errors.jobTitle} placeholder="Analytics Lead" />
                      </Field>
                    </FieldGroup>

                    {questions.length > 0 && (
                      <FieldGroup title="Event preferences">
                        {questions.map((question) => (
                          <Field
                            key={question.id}
                            id={question.id}
                            label={question.label}
                            error={missingAnswers.includes(question.id) ? 'This question is required' : undefined}
                            className={question.type === 'select' ? undefined : 'sm:col-span-2'}
                          >
                            {question.showIfAnyAddonIds && (
                              <p className="text-xs text-muted-foreground">Shown because you selected a meal add-on.</p>
                            )}
                            {question.type === 'select' ? (
                              <Select
                                value={answers[question.id] ?? ''}
                                onValueChange={(v) => setAnswers({ ...answers, [question.id]: v })}
                              >
                                <SelectTrigger id={question.id} className="h-10 w-full" aria-required={question.required}>
                                  <SelectValue placeholder="Choose an option" />
                                </SelectTrigger>
                                <SelectContent>
                                  {question.options?.map((option) => (
                                    <SelectItem key={option} value={option}>{option}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <Input
                                id={question.id}
                                className="h-10"
                                required={question.required}
                                value={answers[question.id] ?? ''}
                                onChange={(e) => setAnswers({ ...answers, [question.id]: e.target.value })}
                              />
                            )}
                          </Field>
                        ))}
                      </FieldGroup>
                    )}

                    <StepActions>
                      <Button type="button" variant="outline" size="lg" className="h-11" onClick={() => goTo('tickets')}>
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Back
                      </Button>
                      <Button type="submit" size="lg" className="h-11">
                        Continue to discount
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </StepActions>
                  </form>
                </StepCard>
              )}

              {/* DISCOUNT */}
              {step === 'discount' && selectedTicket && (
                <StepCard
                  title="Discount code"
                  description="Enter a code or continue without one."
                  icon={<TicketPercent className="h-4 w-4" aria-hidden="true" />}
                >
                  <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void handleQuote(true) }}>
                    <Field id="reg-discount" label="Discount code (optional)">
                      <div className="flex gap-2">
                        <Input
                          id="reg-discount"
                          className="h-11 font-mono uppercase"
                          value={discountInput}
                          placeholder="e.g. SWALUMNI15"
                          onChange={(e) => { setDiscountInput(e.target.value); setQuote(null); setDiscountError('') }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="lg"
                          className="h-11"
                          disabled={quoteRequest.isPending || !discountInput.trim()}
                          onClick={() => void handleQuote(false)}
                        >
                          Apply
                        </Button>
                      </div>
                    </Field>
                    {quote?.discount && (
                      <p role="status" className="rounded-lg bg-success-soft px-3 py-2.5 text-sm font-medium text-success">
                        Applied {quote.discount.code} ({quote.discount.percentOff}% off)
                      </p>
                    )}
                    {discountError && (
                      <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm font-medium text-destructive">
                        {discountError}
                      </p>
                    )}
                    <StepActions>
                      <Button type="button" variant="outline" size="lg" className="h-11" onClick={() => goTo('details')}>
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Back
                      </Button>
                      <Button type="submit" size="lg" className="h-11" disabled={quoteRequest.isPending}>
                        Continue to payment
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </StepActions>
                  </form>
                </StepCard>
              )}

              {/* TEST MODE PAYMENT */}
              {step === 'payment' && selectedTicket && quote && (
                <StepCard
                  title="Payment"
                  description="Secure, simulated checkout."
                  icon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
                  badge={<Badge className="border border-warning/40 bg-warning-soft text-warning hover:bg-warning-soft">Test mode</Badge>}
                >
                  <form onSubmit={handlePayAndComplete} className="space-y-6">
                    <TestPaymentPanel />
                    <StepActions>
                      <Button type="button" variant="outline" size="lg" className="h-11" onClick={() => goTo('discount')}>
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Back
                      </Button>
                      <Button type="submit" size="lg" className="h-12 px-6 text-base" disabled={createReg.isPending}>
                        <Lock className="h-4 w-4" aria-hidden="true" />
                        Pay {formatCurrency(quote.totalCents)} (Test mode)
                      </Button>
                    </StepActions>
                  </form>
                </StepCard>
              )}
            </div>

            <OrderSummaryCard event={event} order={order} />
          </div>
        )}

        {step === 'confirmation' && confirmedReg && (
          <div className="mx-auto max-w-4xl rounded-2xl border border-border bg-card p-6 shadow-card sm:p-10">
            <ConfirmationView event={event} registration={confirmedReg} onAddToCalendar={handleDownloadEventIcs} />
          </div>
        )}

        <footer className="pt-2 text-center text-xs text-muted-foreground">
          Powered by EventFlow · Test mode: no real payments are processed in this prototype.
        </footer>
      </main>
      {inFlow && <MobileSummaryBar event={event} order={order} />}
    </PageShell>
  )
}

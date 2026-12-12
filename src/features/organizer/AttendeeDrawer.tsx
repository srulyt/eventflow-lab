import { useState } from 'react'
import { CheckCircle2, Mail, RotateCcw, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { DescriptionList, InitialsAvatar } from '@/components/shared/Page'
import type { RegistrationRecord } from '@/api/types'
import { formatCurrency } from '@/lib/format'
import { formatEventDateTimeFull } from '@/lib/time'
import { RegistrationStatusPill } from './RegistrationStatus'

export type AttendeeAction = 'checkin' | 'resend_confirmation' | 'cancel' | 'refund'

const CONFIRM_COPY = {
  cancel: {
    title: 'Cancel this registration?',
    description:
      'The attendee will lose their ticket and the seat returns to the ticket type. Their payment is not refunded by cancelling.',
    confirm: 'Cancel registration',
  },
  refund: {
    title: 'Refund this payment?',
    description:
      'The full amount paid is returned to the attendee and the registration is marked as refunded. This cannot be undone.',
    confirm: 'Refund payment',
  },
} as const

function SectionLabel({ children }: { children: string }) {
  return (
    <h3 className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
      {children}
    </h3>
  )
}

export function AttendeeDrawer({
  attendee,
  timeZone,
  pending,
  onClose,
  onAction,
}: {
  attendee: RegistrationRecord | null
  timeZone: string
  pending: boolean
  onClose: () => void
  onAction: (registrationId: string, action: AttendeeAction) => Promise<void>
}) {
  const [confirming, setConfirming] = useState<'cancel' | 'refund' | null>(null)

  const closed = attendee?.status === 'cancelled' || attendee?.status === 'refunded'
  const fullName = attendee ? `${attendee.firstName} ${attendee.lastName}` : ''

  const runConfirmed = async () => {
    if (!attendee || !confirming) return
    const action = confirming
    setConfirming(null)
    await onAction(attendee.id, action)
  }

  return (
    <>
      <Sheet open={Boolean(attendee)} onOpenChange={(open) => !open && onClose()}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
          {attendee && (
            <>
              <div className="flex items-start gap-3.5 border-b border-border px-5 pt-5 pr-14 pb-4">
                <InitialsAvatar name={fullName} size="lg" />
                <div className="min-w-0 space-y-1">
                  <SheetTitle className="truncate text-lg leading-tight font-semibold">
                    {fullName}
                  </SheetTitle>
                  <SheetDescription>
                    {attendee.jobTitle} · {attendee.company}
                  </SheetDescription>
                  <div className="pt-1">
                    <RegistrationStatusPill status={attendee.status} />
                  </div>
                </div>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
                <section>
                  <SectionLabel>Contact & badge</SectionLabel>
                  <DescriptionList
                    items={[
                      { label: 'Email', value: attendee.email },
                      { label: 'Phone', value: attendee.phone || '—' },
                      { label: 'Company', value: attendee.company },
                      { label: 'Job title', value: attendee.jobTitle },
                      {
                        label: 'Badge ID',
                        value: <span className="font-mono text-xs">{attendee.badgeCode}</span>,
                      },
                      ...(attendee.dietaryRequirements
                        ? [{ label: 'Dietary', value: attendee.dietaryRequirements }]
                        : []),
                    ]}
                  />
                </section>

                <section>
                  <SectionLabel>Ticket & payment</SectionLabel>
                  <DescriptionList
                    items={[
                      { label: 'Ticket type', value: attendee.ticketTypeName },
                      {
                        label: 'Amount paid',
                        value: <span className="tabular">{formatCurrency(attendee.amountPaidCents)}</span>,
                      },
                      ...(attendee.discountCode
                        ? [
                            {
                              label: 'Discount code',
                              value: <span className="font-mono text-xs">{attendee.discountCode}</span>,
                            },
                          ]
                        : []),
                      {
                        label: 'Registered',
                        value: formatEventDateTimeFull(attendee.registeredAt, timeZone),
                      },
                    ]}
                  />
                </section>

                <section>
                  <SectionLabel>Check-in</SectionLabel>
                  <DescriptionList
                    items={[
                      {
                        label: 'Status',
                        value: attendee.checkedInAt ? (
                          <span className="inline-flex items-center gap-1.5 text-success">
                            <CheckCircle2 className="size-4" aria-hidden="true" />
                            Checked in
                          </span>
                        ) : (
                          'Not checked in'
                        ),
                      },
                      ...(attendee.checkedInAt
                        ? [
                            {
                              label: 'Checked in at',
                              value: formatEventDateTimeFull(attendee.checkedInAt, timeZone),
                            },
                          ]
                        : []),
                      { label: 'Badge printed', value: attendee.badgePrinted ? 'Yes' : 'No' },
                    ]}
                  />
                </section>
              </div>

              <div className="space-y-2 border-t border-border bg-card px-5 py-4 shadow-raised">
                {attendee.status === 'confirmed' && (
                  <Button className="w-full" disabled={pending} onClick={() => void onAction(attendee.id, 'checkin')}>
                    <CheckCircle2 />
                    Check in attendee
                  </Button>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    className="col-span-2"
                    disabled={pending}
                    onClick={() => void onAction(attendee.id, 'resend_confirmation')}
                  >
                    <Mail />
                    Resend confirmation
                  </Button>
                  <Button
                    variant="outline"
                    className="border-[#F5D9A8] text-warning hover:bg-warning-soft hover:text-warning"
                    disabled={closed || pending}
                    onClick={() => setConfirming('cancel')}
                  >
                    <XCircle />
                    Cancel registration
                  </Button>
                  <Button
                    variant="outline"
                    className="border-[#F5C2C0] text-[#B42318] hover:bg-danger-soft hover:text-[#B42318]"
                    disabled={attendee.status === 'refunded' || pending}
                    onClick={() => setConfirming('refund')}
                  >
                    <RotateCcw />
                    Refund payment
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={confirming !== null} onOpenChange={(open) => !open && setConfirming(null)}>
        <DialogContent>
          {confirming && (
            <>
              <DialogHeader>
                <DialogTitle>{CONFIRM_COPY[confirming].title}</DialogTitle>
                <DialogDescription>
                  <span className="font-medium text-foreground">{fullName}</span> ·{' '}
                  {CONFIRM_COPY[confirming].description}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setConfirming(null)}>
                  Keep registration
                </Button>
                <Button variant="destructive" onClick={() => void runConfirmed()}>
                  {CONFIRM_COPY[confirming].confirm}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

import { useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Building2, Calendar, Mail, MapPin, Ticket, Utensils } from 'lucide-react'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { PageHeader, StatusPill } from '@/components/shared/Page'
import { useEventDetail, useMyAgenda } from '@/api/hooks'
import { PRIYANKA_ATTENDEE_ID } from '@/prototype/personas'
import { formatDateRange, formatEventDateTimeFull } from '@/lib/time'

/** Half-circle cut-outs on both ends of the perforation, drawn with CSS only. */
function PerforationNotch({ side }: { side: 'left' | 'right' }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute top-1/2 h-6 w-[calc(0.75rem+1px)] -translate-y-1/2 overflow-hidden ${
        side === 'left' ? '-left-px' : '-right-px'
      }`}
    >
      <span
        className={`absolute top-0 size-6 rounded-full border border-border bg-background ${
          side === 'left' ? 'left-[-0.75rem]' : 'right-[-0.75rem]'
        }`}
      />
    </span>
  )
}

export function PortalMePage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { data: eventData, isLoading: evLoading } = useEventDetail(eventId)
  const { data: agenda, isLoading, isError, error, refetch } = useMyAgenda(
    eventId,
    PRIYANKA_ATTENDEE_ID,
  )

  if (isLoading || evLoading) return <LoadingState rows={4} label="Loading my registration" />
  if (isError || !eventData) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  const attendee = agenda?.attendee
  if (!attendee)
    return (
      <EmptyState
        icon={<Ticket />}
        title="No registration for this event"
        description="Your ticket and check-in QR code will appear here when you are registered."
      />
    )
  const event = eventData.event
  const accent = event.brandingAccentColor

  const details = [
    { icon: Ticket, label: 'Ticket type', value: attendee.ticketTypeName },
    { icon: Calendar, label: 'Registered', value: formatEventDateTimeFull(attendee.registeredAt, event.timeZone) },
    { icon: Building2, label: 'Company', value: attendee.company },
    { icon: Mail, label: 'Email', value: attendee.email },
  ]

  return (
    <div className="mx-auto max-w-md">
      <PageHeader
        eyebrow={event.name}
        title="My registration"
        description="Show this pass at the registration desk to check in and print your badge."
        className="mb-5"
      />

      <article
        aria-label="Attendee pass"
        className="relative rounded-2xl border border-border bg-card shadow-raised"
      >
        {/* Event header */}
        <div
          className="rounded-t-2xl px-5 pt-5 pb-6 text-white"
          style={{ backgroundColor: accent }}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="truncate text-[0.6875rem] font-bold tracking-widest uppercase opacity-90">
              {event.brandingLogoText}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-success">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
              Confirmed
            </span>
          </div>
          <h2 className="mt-3 text-xl leading-tight font-semibold">{event.name}</h2>
          <div className="mt-2.5 space-y-1 text-sm text-white/90">
            <div className="flex items-center gap-2">
              <Calendar className="size-4 shrink-0" aria-hidden="true" />
              {formatDateRange(event.startDate, event.endDate)}
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              {event.venueName}, {event.city}
            </div>
          </div>
        </div>

        {/* Attendee + QR */}
        <div className="flex flex-col items-center px-5 pt-6 pb-8 text-center">
          <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Attendee
          </div>
          <div className="mt-1 text-2xl leading-tight font-semibold text-foreground">
            {attendee.firstName} {attendee.lastName}
          </div>
          <div className="mt-0.5 text-sm text-muted-foreground">{attendee.jobTitle}</div>

          <div className="mt-5 rounded-2xl border border-border bg-white p-4 shadow-card">
            <QRCodeSVG
              value={`EVENTFLOW:${event.id}:${attendee.badgeCode}`}
              size={208}
              role="img"
              aria-label="Check-in QR code"
            />
          </div>
          <div className="tabular mt-3 font-mono text-sm font-medium tracking-wide text-foreground">
            {attendee.badgeCode}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Badge ID · scan at the registration desk</p>
        </div>

        {/* Perforated edge */}
        <div className="relative h-0">
          <PerforationNotch side="left" />
          <PerforationNotch side="right" />
          <div className="mx-5 border-t-2 border-dashed border-border-strong" />
        </div>

        {/* Ticket stub */}
        <div className="rounded-b-2xl px-5 pt-6 pb-5">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
            {details.map((d) => (
              <div key={d.label} className={d.label === 'Email' ? 'col-span-2' : undefined}>
                <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  <d.icon className="size-3.5" aria-hidden="true" />
                  {d.label}
                </dt>
                <dd className="mt-0.5 text-sm font-medium break-words text-foreground">{d.value}</dd>
              </div>
            ))}
          </dl>

          {attendee.dietaryRequirements && (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-muted px-3 py-2.5 text-sm text-foreground">
              <Utensils className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>
                <strong className="font-semibold">Dietary requirements:</strong>{' '}
                {attendee.dietaryRequirements}
              </span>
            </div>
          )}
        </div>
      </article>

      <div className="mt-4 flex justify-center">
        <StatusPill tone="neutral" dot={false}>
          Registration on Level 1
        </StatusPill>
      </div>
    </div>
  )
}

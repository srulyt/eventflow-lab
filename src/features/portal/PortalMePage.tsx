import { useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { BadgeCheck, Building2, Mail, Ticket } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ErrorState, LoadingState } from '@/components/shared/StateViews'
import { useEventDetail, useMyAgenda } from '@/api/hooks'
import { PRIYANKA_ATTENDEE_ID } from '@/mocks/seed/dataops2027'
import { formatDateRange } from '@/lib/time'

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
  const event = eventData.event

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-950">My registration</h1>
        <p className="mt-1 text-sm text-neutral-600">
          {event.name} · {formatDateRange(event.startDate, event.endDate)}
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Attendee pass & check-in QR</CardTitle>
            <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-50">
              <BadgeCheck className="h-3.5 w-3.5 mr-1" />
              Confirmed
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-[200px_1fr] items-center">
          <div className="flex flex-col items-center rounded-xl border border-neutral-200 bg-white p-4">
            <QRCodeSVG
              value={`EVENTFLOW:${event.id}:${attendee?.badgeCode ?? 'DO27-1001'}`}
              size={160}
            />
            <span className="mt-2 font-mono text-xs text-neutral-600">
              {attendee?.badgeCode ?? 'DO27-1001'}
            </span>
          </div>

          <div className="space-y-3 text-sm">
            <div>
              <div className="text-lg font-semibold text-neutral-950">
                {attendee ? `${attendee.firstName} ${attendee.lastName}` : 'Priyanka Shah'}
              </div>
              <div className="text-neutral-600">
                {attendee?.jobTitle ?? 'Senior Data Engineer'}
              </div>
            </div>

            <div className="space-y-1.5 text-neutral-700">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-neutral-400" />
                <span>{attendee?.company ?? 'Halvorsen Freight'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-neutral-400" />
                <span>{attendee?.email ?? 'priyanka.shah@halvorsen-freight.example.com'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Ticket className="h-4 w-4 text-neutral-400" />
                <span>{attendee?.ticketTypeName ?? 'Full Conference Pass'}</span>
              </div>
            </div>

            {attendee?.dietaryRequirements && (
              <div className="rounded-md bg-neutral-50 border border-neutral-200 px-3 py-2 text-xs text-neutral-700">
                <strong>Dietary requirements:</strong> {attendee.dietaryRequirements}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

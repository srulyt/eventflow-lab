import { useParams } from 'react-router-dom'
import { Bell, Megaphone } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import {
  useAnnouncements,
  useEventDetail,
  useMyAgenda,
  useUpdateAttendeePreferences,
} from '@/api/hooks'
import { PRIYANKA_ATTENDEE_ID } from '@/prototype/personas'
import { formatEventDateTimeFull } from '@/lib/time'

export function PortalAnnouncementsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { data: eventData } = useEventDetail(eventId)
  const { data: announcements, isLoading, isError, error, refetch } = useAnnouncements(eventId, PRIYANKA_ATTENDEE_ID)
  const { data: agenda } = useMyAgenda(eventId, PRIYANKA_ATTENDEE_ID)
  const updatePrefs = useUpdateAttendeePreferences(eventId ?? '', PRIYANKA_ATTENDEE_ID)

  const timeZone = eventData?.event.timeZone ?? 'America/Chicago'
  const pushOn = agenda?.attendee?.webPushOptIn ?? false

  const handlePushToggle = async (checked: boolean) => {
    try {
      await updatePrefs.mutateAsync({ webPushOptIn: checked })
      toast.success(
        checked
          ? 'Web push notifications enabled (simulated in prototype)'
          : 'Web push notifications turned off',
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update notification settings')
    }
  }

  if (isLoading) return <LoadingState rows={4} label="Loading announcements" />
  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  const sent = (announcements ?? []).filter((a) => a.status === 'sent')

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-950">Announcements</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Updates from {eventData?.event.emailSenderName ?? 'the event organizer'}, newest first.
        </p>
      </div>

      {/* Simulated Web Push opt-in (NEVER uses real Notification/Push APIs) */}
      <Card className="border-blue-200 bg-blue-50/50">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex items-start gap-3">
            <Bell className="mt-0.5 h-5 w-5 text-[#2563EB] shrink-0" />
            <div>
              <Label htmlFor="portal-push-toggle" className="text-sm font-semibold text-neutral-950 cursor-pointer">
                Browser notifications (web push)
              </Label>
              <p className="text-xs text-neutral-600 mt-0.5">
                Receive session reminders, room change alerts, and urgent organizer announcements in this browser.
              </p>
            </div>
          </div>
          <Switch
            id="portal-push-toggle"
            checked={pushOn}
            disabled={!agenda?.attendee || updatePrefs.isPending}
            onCheckedChange={(checked) => void handlePushToggle(checked)}
          />
        </CardContent>
      </Card>

      {sent.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-8 w-8 text-neutral-400" />}
          title="No announcements yet"
          description="Check back here for organizer announcements and schedule notices."
        />
      ) : (
        <div className="space-y-3">
          {sent.map((a) => (
            <Card key={a.id}>
              <CardContent className="p-4 space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-semibold text-neutral-950">{a.subject}</h2>
                  <span className="text-xs text-neutral-500">
                    {formatEventDateTimeFull(a.sentAt ?? a.createdAt, timeZone)}
                  </span>
                </div>
                <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-line">
                  {a.body}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

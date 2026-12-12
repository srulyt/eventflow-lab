import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { BellRing, Megaphone } from 'lucide-react'
import { toast } from 'sonner'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { PageHeader, StatusPill } from '@/components/shared/Page'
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

  const sent = useMemo(
    () =>
      (announcements ?? [])
        .filter((a) => a.status === 'sent')
        .sort((a, b) => (b.sentAt ?? b.createdAt).localeCompare(a.sentAt ?? a.createdAt)),
    [announcements],
  )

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

  return (
    <div>
      <PageHeader
        eyebrow={eventData?.event.name}
        title="Announcements"
        description={`Updates from ${eventData?.event.emailSenderName ?? 'the event organizer'}, newest first.`}
        className="mb-5"
      />

      <div className="space-y-6">
        {/* Simulated Web Push opt-in (NEVER uses real Notification/Push APIs) */}
        <section
          aria-label="Notification settings"
          className="rounded-2xl border border-primary/20 bg-accent p-4 sm:p-5"
        >
          <div className="flex items-start gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-card">
              <BellRing className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <Label
                  htmlFor="portal-push-toggle"
                  className="cursor-pointer text-[0.9375rem] font-semibold text-foreground"
                >
                  Browser notifications (web push)
                </Label>
                <StatusPill tone={pushOn ? 'success' : 'neutral'}>{pushOn ? 'On' : 'Off'}</StatusPill>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Get session reminders, room change alerts and urgent organizer announcements right in
                this browser.
              </p>
            </div>
          </div>
          <div className="mt-4 flex min-h-11 items-center justify-between gap-3 rounded-xl border border-primary/15 bg-card px-4">
            <span className="text-sm font-medium text-foreground">
              {pushOn ? 'Notifications are on for this browser' : 'Turn on notifications'}
            </span>
            <Switch
              id="portal-push-toggle"
              checked={pushOn}
              disabled={!agenda?.attendee || updatePrefs.isPending}
              onCheckedChange={(checked) => void handlePushToggle(checked)}
            />
          </div>
          <p className="mt-2.5 text-xs text-muted-foreground">
            Simulated in this prototype. No real browser permission prompt is shown.
          </p>
        </section>

        {sent.length === 0 ? (
          <EmptyState
            icon={<Megaphone />}
            title="No announcements yet"
            description="Check back here for organizer announcements and schedule notices."
          />
        ) : (
          <ol className="space-y-3">
            {sent.map((a, index) => (
              <li key={a.id}>
                <article className="flex gap-3.5 rounded-xl border border-border bg-card p-4 shadow-card sm:p-5">
                  <span className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground sm:flex">
                    <Megaphone className="size-[1.125rem]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <time dateTime={a.sentAt ?? a.createdAt}>
                        {formatEventDateTimeFull(a.sentAt ?? a.createdAt, timeZone)}
                      </time>
                      {index === 0 && <StatusPill tone="info">Latest</StatusPill>}
                    </div>
                    <h2 className="text-base leading-snug font-semibold text-foreground">
                      {a.subject}
                    </h2>
                    <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                      {a.body}
                    </p>
                  </div>
                </article>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

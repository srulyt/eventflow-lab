import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Bell, CalendarClock, Clock, Mail, Megaphone, Send, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PageHeader, Panel, StatusPill } from '@/components/shared/Page'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import {
  useAnnouncements,
  useCreateAnnouncement,
  useEventDetail,
  useRegistrations,
} from '@/api/hooks'
import { formatEventDateTimeFull, localToUtcIso } from '@/lib/time'
import type { OutboxChannel } from '@/mocks/db/schema'

function ChannelSwitch({
  id,
  icon,
  label,
  hint,
  checked,
  onCheckedChange,
}: {
  id: string
  icon: React.ReactNode
  label: string
  hint: string
  checked: boolean
  onCheckedChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-primary [&_svg]:size-4">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <Label htmlFor={id} className="text-sm font-medium">
          {label}
        </Label>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}

function EmailPreview({
  eventName,
  subject,
  body,
}: {
  eventName: string
  subject: string
  body: string
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-white shadow-card">
      <div className="space-y-0.5 border-b border-border/80 bg-[#F6F7F9] px-4 py-2.5 text-xs">
        <div className="text-muted-foreground">
          From: <span className="font-medium text-foreground">{eventName} via EventFlow</span>
        </div>
        <div className="truncate font-semibold text-foreground">
          {subject.trim() || (
            <span className="font-normal text-muted-foreground">Your subject appears here</span>
          )}
        </div>
      </div>
      <div className="space-y-3 px-5 py-4">
        <div className="h-1 w-10 rounded-full bg-primary" />
        <p className="text-sm leading-relaxed whitespace-pre-wrap text-[#0E1525]">
          {body.trim() || (
            <span className="text-muted-foreground">
              Your message appears here as attendees will read it.
            </span>
          )}
        </p>
        <p className="border-t border-border/80 pt-3 text-[0.6875rem] text-muted-foreground">
          You are receiving this because you registered for {eventName}.
        </p>
      </div>
    </div>
  )
}

function PushPreview({
  eventName,
  subject,
  body,
}: {
  eventName: string
  subject: string
  body: string
}) {
  return (
    <div className="flex gap-3 rounded-2xl border border-border bg-white p-3.5 shadow-card">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
        EF
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2 text-[0.6875rem] text-muted-foreground">
          <span className="truncate font-semibold tracking-wide uppercase">{eventName}</span>
          <span>now</span>
        </div>
        <div className="truncate text-sm font-semibold text-foreground">
          {subject.trim() || (
            <span className="font-normal text-muted-foreground">Your subject appears here</span>
          )}
        </div>
        <p className="line-clamp-2 text-sm text-[#2B3445]">
          {body.trim() || <span className="text-muted-foreground">Your message appears here.</span>}
        </p>
      </div>
    </div>
  )
}

export function OrganizerAnnouncementsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [audience, setAudience] = useState('everyone')
  const [sendEmail, setSendEmail] = useState(true)
  const [sendPush, setSendPush] = useState(true)
  const [scheduleMode, setScheduleMode] = useState<'now' | 'schedule'>('now')
  const [scheduleDate, setScheduleDate] = useState('2027-03-16')
  const [scheduleTime, setScheduleTime] = useState('08:30')

  const { data: eventData } = useEventDetail(eventId)
  const { data: regData } = useRegistrations(eventId, { pageSize: 10 })
  const { data: announcements, isLoading, isError, error, refetch } = useAnnouncements(eventId)
  const createAnnouncement = useCreateAnnouncement(eventId ?? '')

  const timeZone = eventData?.event.timeZone ?? 'America/Chicago'
  const eventName = eventData?.event.name ?? 'EventFlow'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || !body.trim()) {
      toast.error('Enter a subject and message body')
      return
    }
    const channels: OutboxChannel[] = []
    if (sendEmail) channels.push('email')
    if (sendPush) channels.push('web_push')
    if (channels.length === 0) {
      toast.error('Select at least one delivery channel (Email or Web push)')
      return
    }

    const scheduledFor =
      scheduleMode === 'schedule' ? localToUtcIso(scheduleDate, scheduleTime, timeZone) : undefined

    try {
      await createAnnouncement.mutateAsync({
        subject,
        body,
        audience,
        channels,
        scheduledFor,
      })
      toast.success(
        scheduleMode === 'now'
          ? 'Announcement sent (visible in Attendee Portal & Prototype Outbox)'
          : 'Announcement scheduled',
      )
      setSubject('')
      setBody('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send announcement')
    }
  }

  const audienceLabel =
    audience === 'everyone'
      ? 'all confirmed attendees'
      : (regData?.ticketTypes.find((t) => t.id === audience)?.name ?? 'selected tier')

  return (
    <div>
      <PageHeader
        eyebrow={eventName}
        title="Announcements"
        description="Reach all attendees or a specific ticket tier immediately by email and web push. Announcements always appear in the Attendee Portal."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
        <div className="space-y-6">
          <Panel
            title="Compose announcement"
            description="Use announcements when you need immediate reach beyond hourly session-change alerts."
          >
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="ann-subject">Subject</Label>
                <Input
                  id="ann-subject"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Room update for 2:00 PM workshops"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ann-body">Message</Label>
                <Textarea
                  id="ann-body"
                  required
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write a clear, concise update for attendees..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ann-audience">Audience</Label>
                <Select value={audience} onValueChange={setAudience}>
                  <SelectTrigger id="ann-audience" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="everyone">Everyone (all confirmed attendees)</SelectItem>
                    {(regData?.ticketTypes ?? []).map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm leading-none font-medium">Channels</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  <ChannelSwitch
                    id="ann-email"
                    icon={<Mail />}
                    label="Email"
                    hint="To each attendee's inbox"
                    checked={sendEmail}
                    onCheckedChange={setSendEmail}
                  />
                  <ChannelSwitch
                    id="ann-push"
                    icon={<Smartphone />}
                    label="Web push"
                    hint="To opted-in browsers"
                    checked={sendPush}
                    onCheckedChange={setSendPush}
                  />
                </div>
              </fieldset>

              <div className="space-y-2">
                <Label id="ann-delivery-label">Delivery</Label>
                <ToggleGroup
                  type="single"
                  variant="outline"
                  size="lg"
                  spacing={0}
                  aria-labelledby="ann-delivery-label"
                  value={scheduleMode}
                  onValueChange={(v) => v && setScheduleMode(v as 'now' | 'schedule')}
                >
                  <ToggleGroupItem
                    value="now"
                    className="px-4 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                  >
                    <Send />
                    Send now
                  </ToggleGroupItem>
                  <ToggleGroupItem
                    value="schedule"
                    className="px-4 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                  >
                    <Clock />
                    Schedule
                  </ToggleGroupItem>
                </ToggleGroup>
                {scheduleMode === 'schedule' && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1.5">
                      <Label htmlFor="ann-date" className="text-xs text-muted-foreground">
                        Date
                      </Label>
                      <Input
                        id="ann-date"
                        type="date"
                        value={scheduleDate}
                        onChange={(e) => setScheduleDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ann-time" className="text-xs text-muted-foreground">
                        Time ({timeZone.split('/').pop()?.replace('_', ' ')})
                      </Label>
                      <Input
                        id="ann-time"
                        type="time"
                        value={scheduleTime}
                        onChange={(e) => setScheduleTime(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4">
                <p className="text-xs text-muted-foreground">
                  To {audienceLabel}
                  {scheduleMode === 'schedule'
                    ? ` · ${scheduleDate} at ${scheduleTime}`
                    : ' · immediately'}
                </p>
                <Button type="submit" size="lg" disabled={createAnnouncement.isPending}>
                  <Send />
                  {scheduleMode === 'now' ? 'Send announcement' : 'Schedule announcement'}
                </Button>
              </div>
            </form>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Live preview" description="How attendees will see it, updated as you type.">
            {!sendEmail && !sendPush ? (
              <p className="rounded-lg border border-dashed border-border-strong px-4 py-6 text-center text-sm text-muted-foreground">
                Turn on a channel to preview it.
              </p>
            ) : (
              <div className="space-y-5">
                {sendEmail && (
                  <div className="space-y-2">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      <Mail className="size-3.5" aria-hidden="true" /> Email
                    </h3>
                    <EmailPreview eventName={eventName} subject={subject} body={body} />
                  </div>
                )}
                {sendPush && (
                  <div className="space-y-2">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      <Bell className="size-3.5" aria-hidden="true" /> Web push
                    </h3>
                    <PushPreview eventName={eventName} subject={subject} body={body} />
                  </div>
                )}
              </div>
            )}
          </Panel>

          <section aria-labelledby="ann-history-heading">
            <h2
              id="ann-history-heading"
              className="mb-4 text-[0.9375rem] font-semibold text-foreground"
            >
              Sent & scheduled history
            </h2>
            {isLoading ? (
              <LoadingState rows={4} label="Loading announcement history" />
            ) : isError ? (
              <ErrorState
                message={error instanceof Error ? error.message : undefined}
                onRetry={() => void refetch()}
              />
            ) : (announcements ?? []).length === 0 ? (
              <EmptyState
                icon={<Megaphone />}
                title="No announcements yet"
                description="Sent and scheduled announcements for this event will appear here."
              />
            ) : (
              <ol className="relative space-y-4 border-l-2 border-border pl-6">
                {announcements!.map((a) => (
                  <li key={a.id} className="relative">
                    <span
                      aria-hidden="true"
                      className={`absolute top-5 -left-[1.9375rem] flex size-4 items-center justify-center rounded-full ring-4 ring-background ${
                        a.status === 'sent' ? 'bg-success' : 'bg-primary'
                      }`}
                    >
                      {a.status === 'scheduled' && (
                        <CalendarClock className="size-2.5 text-white" />
                      )}
                    </span>
                    <article className="space-y-2.5 rounded-xl border border-border bg-card p-4 shadow-card">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-foreground">{a.subject}</h3>
                        <StatusPill tone={a.status === 'sent' ? 'success' : 'info'}>
                          {a.status === 'sent' ? 'Sent' : 'Scheduled'}
                        </StatusPill>
                      </div>
                      <p className="text-sm leading-relaxed text-[#2B3445]">{a.body}</p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {a.channels.map((c) => (
                          <span
                            key={c}
                            className="inline-flex items-center gap-1 rounded-full bg-[#EEF0F4] px-2 py-0.5 text-xs font-medium text-[#374151]"
                          >
                            {c === 'web_push' ? (
                              <Smartphone className="size-3" aria-hidden="true" />
                            ) : (
                              <Mail className="size-3" aria-hidden="true" />
                            )}
                            {c === 'web_push' ? 'Web push' : 'Email'}
                          </span>
                        ))}
                      </div>
                      <div className="tabular flex flex-wrap items-center justify-between gap-x-3 border-t border-border/80 pt-2.5 text-xs text-muted-foreground">
                        <span>
                          Audience: {a.audienceLabel} · {a.recipientCount} recipients
                        </span>
                        <span>
                          {a.status === 'sent' && a.sentAt
                            ? `Sent ${formatEventDateTimeFull(a.sentAt, timeZone)}`
                            : a.scheduledFor
                              ? `Scheduled for ${formatEventDateTimeFull(a.scheduledFor, timeZone)}`
                              : ''}
                        </span>
                      </div>
                    </article>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

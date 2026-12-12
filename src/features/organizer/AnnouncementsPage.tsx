import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Clock, Megaphone, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import {
  useAnnouncements,
  useCreateAnnouncement,
  useEventDetail,
  useRegistrations,
} from '@/api/hooks'
import { formatEventDateTimeFull, localToUtcIso } from '@/lib/time'
import type { OutboxChannel } from '@/mocks/db/schema'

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-950">Announcements</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Reach all attendees or a specific ticket tier immediately by email and web push. Announcements always appear in the Attendee Portal.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Compose */}
        <Card className="lg:col-span-2 h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Compose announcement</CardTitle>
            <CardDescription className="text-xs">
              Use announcements when you need immediate reach beyond hourly session-change alerts.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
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
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write a clear, concise update for attendees..."
                />
              </div>

              <div className="space-y-1.5">
                <Label>Audience</Label>
                <Select value={audience} onValueChange={setAudience}>
                  <SelectTrigger>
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

              <div className="space-y-2">
                <Label>Channels</Label>
                <div className="flex items-center gap-5">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox
                      checked={sendEmail}
                      onCheckedChange={(v) => setSendEmail(Boolean(v))}
                    />
                    Email
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox
                      checked={sendPush}
                      onCheckedChange={(v) => setSendPush(Boolean(v))}
                    />
                    Web push
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Delivery</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="xs"
                    variant={scheduleMode === 'now' ? 'default' : 'outline'}
                    onClick={() => setScheduleMode('now')}
                  >
                    Send now
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={scheduleMode === 'schedule' ? 'default' : 'outline'}
                    onClick={() => setScheduleMode('schedule')}
                  >
                    <Clock className="h-3.5 w-3.5 mr-1" />
                    Schedule
                  </Button>
                </div>
                {scheduleMode === 'schedule' && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Input
                      type="date"
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                    />
                    <Input
                      type="time"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={createAnnouncement.isPending}>
                <Send className="h-4 w-4 mr-1.5" />
                {scheduleMode === 'now' ? 'Send announcement' : 'Schedule announcement'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* History */}
        <div className="lg:col-span-3 space-y-3">
          <h2 className="text-base font-semibold text-neutral-900">Sent & scheduled history</h2>
          {isLoading ? (
            <LoadingState rows={4} label="Loading announcement history" />
          ) : isError ? (
            <ErrorState
              message={error instanceof Error ? error.message : undefined}
              onRetry={() => void refetch()}
            />
          ) : (announcements ?? []).length === 0 ? (
            <EmptyState
              icon={<Megaphone className="h-8 w-8 text-neutral-400" />}
              title="No announcements yet"
              description="Sent and scheduled announcements for this event will appear here."
            />
          ) : (
            <div className="space-y-3">
              {announcements!.map((a) => (
                <Card key={a.id}>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-950">{a.subject}</h3>
                        <div className="text-xs text-neutral-500 mt-0.5">
                          Audience: {a.audienceLabel} · {a.recipientCount} recipients
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          a.status === 'sent'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-blue-50 text-[#1D4ED8] border-blue-200'
                        }
                      >
                        {a.status === 'sent' ? 'Sent' : 'Scheduled'}
                      </Badge>
                    </div>
                    <p className="text-sm text-neutral-700">{a.body}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-neutral-500">
                      <div className="flex gap-1.5">
                        {a.channels.map((c) => (
                          <Badge key={c} variant="secondary" className="text-[11px] font-normal">
                            {c === 'web_push' ? 'Web push' : 'Email'}
                          </Badge>
                        ))}
                      </div>
                      <span>
                        {a.status === 'sent' && a.sentAt
                          ? `Sent ${formatEventDateTimeFull(a.sentAt, timeZone)}`
                          : a.scheduledFor
                            ? `Scheduled for ${formatEventDateTimeFull(a.scheduledFor, timeZone)}`
                            : ''}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

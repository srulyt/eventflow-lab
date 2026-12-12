import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Bell, Clock, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { useOutbox } from '@/api/hooks'
import { usePrototypeStore } from './store'
import { formatEventDateTimeFull } from '@/lib/time'

export function OutboxPage() {
  const qc = useQueryClient()
  const { advanceClock } = usePrototypeStore()
  const { data, isLoading, isError, error, refetch } = useOutbox()
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [channelFilter, setChannelFilter] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  if (isLoading) return <div className="p-6 max-w-6xl mx-auto"><LoadingState rows={6} /></div>
  if (isError || !data) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      </div>
    )
  }

  const messages = data.messages.filter((m) => {
    if (categoryFilter !== 'all' && m.category !== categoryFilter) return false
    if (channelFilter !== 'all' && m.channel !== channelFilter) return false
    return true
  })

  const selected = messages.find((m) => m.id === selectedId) ?? messages[0] ?? null

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Launcher
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold text-neutral-950">Outbox</h1>
            <Badge className="bg-violet-600 text-white border-0 hover:bg-violet-600">
              Prototype tool
            </Badge>
          </div>
          <p className="mt-1 text-sm text-neutral-600">
            Every email and web push notification EventFlow “sent” during this demo: confirmations,
            hourly session-change alerts, 15-minute reminders, announcements, and waitlist offers.
          </p>
        </div>

        <div className="flex gap-2">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              <SelectItem value="confirmation">Confirmations</SelectItem>
              <SelectItem value="change_alert">Change alerts</SelectItem>
              <SelectItem value="reminder">Reminders (15m)</SelectItem>
              <SelectItem value="announcement">Announcements</SelectItem>
              <SelectItem value="waitlist_offer">Waitlist offers</SelectItem>
            </SelectContent>
          </Select>

          <Select value={channelFilter} onValueChange={setChannelFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="All channels" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All channels</SelectItem>
              <SelectItem value="email">Email</SelectItem>
              <SelectItem value="web_push">Web push</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Pending hourly change-alert batches */}
      {data.pendingChangeAlerts.length > 0 && (
        <Card className="border-violet-300 bg-violet-50/70">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="flex items-start gap-2.5">
              <Clock className="h-5 w-5 text-violet-700 mt-0.5 shrink-0" />
              <div className="space-y-0.5">
                <div className="text-sm font-semibold text-violet-950">
                  {data.pendingChangeAlerts.length} hourly change-alert{' '}
                  {data.pendingChangeAlerts.length === 1 ? 'batch' : 'batches'} waiting for the top of the hour
                </div>
                <div className="text-xs text-violet-800">
                  {data.pendingChangeAlerts
                    .map(
                      (p) =>
                        `${p.sessionTitle} (${p.changeCount} ${p.changeCount === 1 ? 'edit' : 'edits'}, flushes at ${formatEventDateTimeFull(p.flushAt, 'America/Chicago')})`,
                    )
                    .join(' · ')}
                </div>
              </div>
            </div>
            <Button
              size="sm"
              className="bg-violet-600 hover:bg-violet-700 text-white"
              onClick={() => {
                advanceClock(60)
                void qc.invalidateQueries()
                toast.success('Advanced demo clock +1 hour to flush hourly alert batch')
              }}
            >
              Advance clock +1 hour
            </Button>
          </CardContent>
        </Card>
      )}

      {messages.length === 0 ? (
        <EmptyState
          icon={<Mail className="h-8 w-8 text-neutral-400" />}
          title="No messages match these filters"
          description="Edit a session's time/room and advance the clock past the hour, send an announcement, or complete a registration to see messages here."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-5">
          <div className="lg:col-span-2 space-y-2 max-h-[68vh] overflow-y-auto pr-1">
            {messages.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`w-full rounded-lg border p-3 text-left transition ${
                  selected?.id === m.id
                    ? 'border-violet-600 bg-violet-50/70 ring-1 ring-violet-600'
                    : 'border-neutral-200 bg-white hover:bg-neutral-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <Badge variant="outline" className="text-[10px] capitalize">
                    {m.category.replace('_', ' ')}
                  </Badge>
                  <Badge variant="secondary" className="text-[10px] gap-1">
                    {m.channel === 'email' ? (
                      <Mail className="h-3 w-3" />
                    ) : (
                      <Bell className="h-3 w-3" />
                    )}
                    {m.channel === 'web_push' ? 'Web push' : 'Email'}
                  </Badge>
                </div>
                <div className="text-sm font-semibold text-neutral-900 line-clamp-1">{m.subject}</div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-neutral-500">
                  <span>{m.recipientCount} recipients</span>
                  <span>{formatEventDateTimeFull(m.sentAt, 'America/Chicago')}</span>
                </div>
              </button>
            ))}
          </div>

          <Card className="lg:col-span-3 h-fit">
            {selected ? (
              <>
                <CardHeader className="border-b bg-neutral-50/70 pb-3">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <Badge variant="outline" className="capitalize">
                      {selected.category.replace('_', ' ')}
                    </Badge>
                    <Badge variant="secondary">
                      {selected.channel === 'web_push' ? 'Simulated Web Push' : 'Email'}
                    </Badge>
                    <span className="ml-auto text-xs text-neutral-500">
                      {formatEventDateTimeFull(selected.sentAt, 'America/Chicago')}
                    </span>
                  </div>
                  <CardTitle className="text-base">{selected.subject}</CardTitle>
                  <div className="text-xs text-neutral-600 space-y-0.5 pt-1">
                    <div>
                      <strong>Event:</strong> {selected.eventName}
                    </div>
                    <div>
                      <strong>Recipients:</strong> {selected.recipientSummary}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-5">
                  <div className="rounded-lg border border-neutral-200 bg-white p-4 text-sm text-neutral-800 whitespace-pre-line leading-relaxed">
                    {selected.body}
                  </div>
                </CardContent>
              </>
            ) : null}
          </Card>
        </div>
      )}
    </div>
  )
}

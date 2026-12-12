import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Bell, Clock, Inbox, Mail, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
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
import { formatEventDateTimeFull, formatEventTime } from '@/lib/time'
import { cn } from '@/lib/utils'
import { ToolkitPage, ToolkitHeader, ToolkitCard } from './ToolkitLayout'

type OutboxMessage = NonNullable<ReturnType<typeof useOutbox>['data']>['messages'][number]

const CATEGORY_LABELS: Record<string, string> = {
  confirmation: 'Confirmation',
  change_alert: 'Change alert',
  reminder: 'Reminder',
  announcement: 'Announcement',
  waitlist_offer: 'Waitlist offer',
}

const categoryLabel = (c: string) => CATEGORY_LABELS[c] ?? c.replace('_', ' ')

function EmailPreview({ message }: { message: OutboxMessage }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 bg-slate-50 px-6 py-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-800">
            {categoryLabel(message.category)}
          </span>
          <span className="tabular ml-auto text-xs text-slate-500">
            {formatEventDateTimeFull(message.sentAt, 'America/Chicago')}
          </span>
        </div>
        <h2 className="text-lg leading-snug font-semibold text-slate-900">{message.subject}</h2>
        <dl className="mt-3 grid grid-cols-[3.5rem_1fr] gap-x-3 gap-y-1 text-[0.8125rem]">
          <dt className="text-slate-500">From</dt>
          <dd className="font-medium text-slate-800">
            EventFlow · {message.eventName} <span className="font-normal text-slate-500">&lt;no-reply@eventflow.example.com&gt;</span>
          </dd>
          <dt className="text-slate-500">To</dt>
          <dd className="text-slate-800">
            {message.recipientSummary}{' '}
            <span className="tabular text-slate-500">({message.recipientCount} recipients)</span>
          </dd>
        </dl>
      </div>
      <div className="flex-1 bg-white px-6 py-6">
        <div className="mx-auto max-w-lg whitespace-pre-line text-sm leading-relaxed text-slate-800">
          {message.body}
        </div>
      </div>
    </div>
  )
}

function PushPreview({ message }: { message: OutboxMessage }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 bg-slate-50 px-6 py-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-800">
            {categoryLabel(message.category)}
          </span>
          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            Simulated web push
          </span>
          <span className="tabular ml-auto text-xs text-slate-500">
            {formatEventDateTimeFull(message.sentAt, 'America/Chicago')}
          </span>
        </div>
        <h2 className="text-lg leading-snug font-semibold text-slate-900">{message.subject}</h2>
        <p className="mt-2 text-[0.8125rem] text-slate-600">
          {message.eventName} · {message.recipientSummary}{' '}
          <span className="tabular text-slate-500">({message.recipientCount} recipients)</span>
        </p>
      </div>
      <div className="flex flex-1 items-center justify-center bg-[radial-gradient(ellipse_at_top,#EDE9FE,#F6F4FA)] px-6 py-10">
        <div className="w-full max-w-[19rem] rounded-[2.25rem] border-[6px] border-slate-900 bg-slate-800 p-3 pb-10 shadow-pop">
          <div className="mx-auto mb-4 h-1.5 w-16 rounded-full bg-slate-600" />
          <div className="tabular mb-3 text-center text-3xl font-light text-white">
            {formatEventTime(message.sentAt, 'America/Chicago')}
          </div>
          <div className="rounded-2xl bg-white/95 p-3 shadow-card backdrop-blur">
            <div className="flex items-center gap-2 text-[0.6875rem] font-medium text-slate-500">
              <span className="flex size-4 items-center justify-center rounded bg-primary text-[0.5rem] font-bold text-white">
                EF
              </span>
              EventFlow · now
            </div>
            <div className="mt-1.5 text-[0.8125rem] font-semibold text-slate-900">{message.subject}</div>
            <div className="mt-0.5 line-clamp-4 text-xs leading-snug whitespace-pre-line text-slate-700">
              {message.body}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function OutboxPage() {
  const qc = useQueryClient()
  const { advanceClock } = usePrototypeStore()
  const { data, isLoading, isError, error, refetch } = useOutbox()
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [channelFilter, setChannelFilter] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const header = (actions?: React.ReactNode) => (
    <ToolkitHeader
      icon={<Inbox />}
      title="Outbox"
      description="Every email and web push notification EventFlow “sent” during this demo: confirmations, hourly session-change alerts, 15-minute reminders, announcements, and waitlist offers."
      actions={actions}
    />
  )

  if (isLoading) {
    return (
      <ToolkitPage>
        {header()}
        <LoadingState rows={6} label="Loading outbox" />
      </ToolkitPage>
    )
  }
  if (isError || !data) {
    return (
      <ToolkitPage>
        {header()}
        <ErrorState
          title="Unable to load the outbox"
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      </ToolkitPage>
    )
  }

  const messages = data.messages.filter((m) => {
    if (categoryFilter !== 'all' && m.category !== categoryFilter) return false
    if (channelFilter !== 'all' && m.channel !== channelFilter) return false
    return true
  })

  const selected = messages.find((m) => m.id === selectedId) ?? messages[0] ?? null

  const filters = (
    <>
      <Select value={categoryFilter} onValueChange={setCategoryFilter}>
        <SelectTrigger className="w-44 bg-white" aria-label="Filter by category">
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
        <SelectTrigger className="w-36 bg-white" aria-label="Filter by channel">
          <SelectValue placeholder="All channels" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All channels</SelectItem>
          <SelectItem value="email">Email</SelectItem>
          <SelectItem value="web_push">Web push</SelectItem>
        </SelectContent>
      </Select>
    </>
  )

  return (
    <ToolkitPage>
      {header(filters)}

      {data.pendingChangeAlerts.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-violet-300 bg-violet-50 p-4">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white">
              <Clock className="size-4.5" />
            </span>
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-violet-950">
                {data.pendingChangeAlerts.length} hourly change-alert{' '}
                {data.pendingChangeAlerts.length === 1 ? 'batch' : 'batches'} waiting for the top of the hour
              </div>
              <div className="text-[0.8125rem] text-violet-900">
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
            className="bg-violet-600 text-white hover:bg-violet-700"
            onClick={() => {
              advanceClock(60)
              void qc.invalidateQueries()
              toast.success('Advanced demo clock +1 hour to flush hourly alert batch')
            }}
          >
            Advance clock +1 hour
          </Button>
        </div>
      )}

      {messages.length === 0 ? (
        <EmptyState
          icon={<Mail />}
          title="No messages match these filters"
          description="Edit a session's time/room and advance the clock past the hour, send an announcement, or complete a registration to see messages here."
        />
      ) : (
        <ToolkitCard className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[22rem_minmax(0,1fr)]">
          <div className="flex max-h-[28rem] flex-col border-b border-slate-200 lg:max-h-[calc(100vh-var(--proto-offset,0px)-14rem)] lg:min-h-[32rem] lg:border-r lg:border-b-0">
            <div
              className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold tracking-wide text-slate-600 uppercase"
              aria-live="polite"
            >
              {messages.length} {messages.length === 1 ? 'message' : 'messages'}
            </div>
            <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto">
              {messages.map((m) => {
                const active = selected?.id === m.id
                const Icon = m.channel === 'email' ? Mail : Bell
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(m.id)}
                      aria-current={active ? 'true' : undefined}
                      className={cn(
                        'flex w-full gap-3 border-l-[3px] px-4 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none focus-visible:ring-inset',
                        active
                          ? 'border-violet-600 bg-violet-50'
                          : 'border-transparent hover:bg-slate-50',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full',
                          m.channel === 'email' ? 'bg-violet-100 text-violet-700' : 'bg-slate-100 text-slate-600',
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="text-[0.6875rem] font-semibold tracking-wide text-violet-700 uppercase">
                            {categoryLabel(m.category)}
                          </span>
                          <span className="tabular shrink-0 text-[0.6875rem] text-slate-500">
                            {formatEventDateTimeFull(m.sentAt, 'America/Chicago')}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-sm font-semibold text-slate-900">
                          {m.subject}
                        </span>
                        <span className="block truncate text-xs text-slate-600">
                          {m.channel === 'web_push' ? 'Web push' : 'Email'} · {m.recipientCount} recipients
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="min-w-0">
            {selected ? (
              selected.channel === 'web_push' ? (
                <PushPreview message={selected} />
              ) : (
                <EmailPreview message={selected} />
              )
            ) : (
              <div className="flex h-full min-h-60 items-center justify-center gap-2 text-sm text-slate-500">
                <Smartphone className="size-4" /> Select a message to preview it
              </div>
            )}
          </div>
        </ToolkitCard>
      )}
    </ToolkitPage>
  )
}

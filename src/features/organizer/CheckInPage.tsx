import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { CheckCircle2, Printer, QrCode, Search, UserCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { InitialsAvatar, MeterBar, PageHeader, Panel, StatusPill } from '@/components/shared/Page'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import {
  useEventDetail,
  useEventOverview,
  useRegistrationAction,
  useRegistrations,
} from '@/api/hooks'
import type { RegistrationRecord } from '@/api/types'
import { formatNumber } from '@/lib/format'
import { formatEventDateTimeFull } from '@/lib/time'
import { RegistrationStatusPill } from './RegistrationStatus'

function BadgeCard({
  attendee,
  eventName,
  qrValue,
}: {
  attendee: RegistrationRecord
  eventName: string
  qrValue: string
}) {
  return (
    <div
      className="relative mx-auto w-full max-w-[22rem] overflow-hidden rounded-2xl border border-border-strong bg-white shadow-raised"
      aria-label={`Badge for ${attendee.firstName} ${attendee.lastName}`}
    >
      <div className="relative bg-primary px-5 pt-6 pb-3 text-white">
        <span
          aria-hidden="true"
          className="absolute top-2.5 left-1/2 h-1.5 w-14 -translate-x-1/2 rounded-full bg-white/40"
        />
        <div className="text-xs font-bold tracking-widest uppercase">{eventName}</div>
      </div>
      <div className="flex items-center gap-4 px-5 py-5">
        <div className="min-w-0 flex-1">
          <div className="text-2xl leading-tight font-bold break-words text-[#0E1525]">
            {attendee.firstName}
            <br />
            {attendee.lastName}
          </div>
          <div className="mt-2 text-sm font-semibold text-[#2B3445]">{attendee.company}</div>
          <div className="text-xs text-[#5A6372]">{attendee.jobTitle}</div>
        </div>
        <div className="shrink-0 rounded-lg border border-[#E3E6EB] bg-white p-1.5">
          <QRCodeSVG value={qrValue} size={88} />
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-dashed border-[#CBD1DA] bg-[#F6F7F9] px-5 py-2.5 text-xs">
        <span className="font-semibold text-[#2B3445] uppercase tracking-wide">{attendee.ticketTypeName}</span>
        <span className="font-mono text-[#5A6372]">{attendee.badgeCode}</span>
      </div>
    </div>
  )
}

export function OrganizerCheckInPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [search, setSearch] = useState('')
  const [previewAttendee, setPreviewAttendee] = useState<RegistrationRecord | null>(null)
  const [printerOnline, setPrinterOnline] = useState(true)

  const { data: eventData } = useEventDetail(eventId)
  const { data: overview } = useEventOverview(eventId)
  const { data: regs, isLoading, isError, error, refetch } = useRegistrations(eventId, {
    q: search,
    pageSize: 20,
  })
  const regAction = useRegistrationAction(eventId ?? '')
  const recent = useRegistrations(eventId, { status: 'checked_in', sort: 'checked_in', pageSize: 10 })

  const timeZone = eventData?.event.timeZone ?? 'America/Chicago'
  const totalRegs = overview?.totalRegistrations ?? 0
  const checkedIn = overview?.checkedInCount ?? 0
  const pct = totalRegs > 0 ? Math.round((checkedIn / totalRegs) * 100) : 0
  const remaining = Math.max(0, totalRegs - checkedIn)

  const selectedBadge = previewAttendee ?? regs?.items[0] ?? null

  const handleCheckIn = async (r: RegistrationRecord) => {
    try {
      const updated = await regAction.mutateAsync({ registrationId: r.id, action: 'checkin' })
      setPreviewAttendee(updated)
      toast.success(`Checked in ${r.firstName} ${r.lastName}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Check-in failed')
    }
  }

  const handlePrintBadge = async (r: RegistrationRecord) => {
    if (!printerOnline) {
      toast.error('Badge printer is offline (simulated)')
      return
    }
    try {
      const updated = await regAction.mutateAsync({ registrationId: r.id, action: 'print_badge' })
      setPreviewAttendee(updated)
      toast.success(`Badge sent to Brother QL-820NWB for ${r.firstName} ${r.lastName}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Badge print failed')
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={eventData?.event.name}
        title="Check-in & badges"
        description="Search attendees, check them in at the registration desk, and print on-demand badges."
        actions={
          <Button
            variant="outline"
            onClick={() => setPrinterOnline((o) => !o)}
            aria-label={`Badge printer Brother QL-820NWB, Desk 1: ${printerOnline ? 'ready' : 'offline'}. Activate to toggle (simulated).`}
          >
            <Printer />
            Brother QL-820NWB (Desk 1)
            <StatusPill tone={printerOnline ? 'success' : 'danger'}>
              {printerOnline ? 'Ready' : 'Offline'}
            </StatusPill>
          </Button>
        }
      />

      <section
        aria-label="Check-in progress"
        className="mb-6 rounded-2xl border border-border bg-card p-6 shadow-card"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div>
            <div className="text-sm font-medium text-muted-foreground">Checked in vs registered</div>
            <div className="tabular mt-1.5 flex items-baseline gap-2">
              <span className="text-5xl leading-none font-semibold tracking-tight text-foreground">
                {formatNumber(checkedIn)}
              </span>
              <span className="text-xl text-muted-foreground">/ {formatNumber(totalRegs)}</span>
              <span className="ml-2 rounded-full bg-success-soft px-2.5 py-0.5 text-sm font-semibold text-success">
                {pct}%
              </span>
            </div>
          </div>
          <div className="tabular text-right">
            <div className="text-3xl leading-none font-semibold text-foreground">{formatNumber(remaining)}</div>
            <div className="mt-1.5 text-sm text-muted-foreground">still to arrive</div>
          </div>
        </div>
        <MeterBar
          className="mt-5 h-3"
          value={checkedIn}
          max={totalRegs}
          tone="success"
          label="Checked in vs registered"
        />
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <Panel
          title="Find attendee"
          description="Check in at the desk with one click."
          bodyClassName="space-y-4 p-4 sm:p-5"
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search attendee"
              placeholder="Search attendee by name, email, company, or badge ID..."
              className="h-12 pl-11 text-base"
            />
          </div>

          {isLoading ? (
            <LoadingState rows={6} label="Loading attendees for check-in" />
          ) : isError ? (
            <ErrorState
              message={error instanceof Error ? error.message : undefined}
              onRetry={() => void refetch()}
            />
          ) : (regs?.items ?? []).length === 0 ? (
            <EmptyState
              icon={<Search />}
              title="No matching attendees"
              description="Try another name, email, or badge code."
            />
          ) : (
            <>
              <p aria-live="polite" className="tabular text-xs text-muted-foreground">
                {search
                  ? `${formatNumber(regs!.total)} ${regs!.total === 1 ? 'match' : 'matches'}`
                  : `Showing ${regs!.items.length} of ${formatNumber(regs!.total)} attendees`}
              </p>
              <ul className="-mt-1 max-h-[640px] divide-y divide-border/80 overflow-y-auto rounded-xl border border-border">
                {regs!.items.map((r) => {
                  const selected = selectedBadge?.id === r.id
                  return (
                    <li
                      key={r.id}
                      onClick={() => setPreviewAttendee(r)}
                      className={`flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 transition-colors hover:bg-[#F8FAFD] ${
                        selected ? 'bg-accent/70' : 'bg-card'
                      }`}
                    >
                      <InitialsAvatar name={`${r.firstName} ${r.lastName}`} size="lg" />
                      <div className="min-w-0 flex-1 basis-56">
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={(e) => {
                            e.stopPropagation()
                            setPreviewAttendee(r)
                          }}
                          className="rounded text-left text-base font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          {r.firstName} {r.lastName}
                        </button>
                        <div className="text-sm text-muted-foreground">
                          {r.company} · {r.ticketTypeName}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs">
                          <span className="font-mono text-muted-foreground">{r.badgeCode}</span>
                          {r.checkedInAt && (
                            <span className="text-success">
                              Checked in {formatEventDateTimeFull(r.checkedInAt, timeZone)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {r.status === 'confirmed' ? (
                          <Button
                            size="lg"
                            disabled={regAction.isPending}
                            onClick={(e) => {
                              e.stopPropagation()
                              void handleCheckIn(r)
                            }}
                          >
                            <UserCheck />
                            Check in
                          </Button>
                        ) : r.status === 'checked_in' ? (
                          <StatusPill tone="success" className="px-3 py-1.5 text-sm">
                            <CheckCircle2 className="size-4" aria-hidden="true" />
                            Checked in
                          </StatusPill>
                        ) : (
                          <RegistrationStatusPill status={r.status} />
                        )}
                        <Button
                          size="lg"
                          variant="outline"
                          disabled={regAction.isPending || !r.checkedInAt}
                          onClick={(e) => {
                            e.stopPropagation()
                            void handlePrintBadge(r)
                          }}
                        >
                          <Printer />
                          Print badge
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel
            title="Badge preview"
            description='4" × 3" thermal print template'
            bodyClassName="space-y-4 bg-[#F6F7F9] p-5"
          >
            {selectedBadge ? (
              <>
                <BadgeCard
                  attendee={selectedBadge}
                  eventName={eventData?.event.name ?? 'EventFlow'}
                  qrValue={`EVENTFLOW:${eventId}:${selectedBadge.badgeCode}`}
                />
                <div className="space-y-2">
                  <Button
                    className="w-full"
                    disabled={regAction.isPending || !selectedBadge.checkedInAt}
                    onClick={() => void handlePrintBadge(selectedBadge)}
                  >
                    <Printer />
                    Print badge (simulated)
                  </Button>
                  {!selectedBadge.checkedInAt && (
                    <p className="text-center text-xs text-muted-foreground">
                      Check this attendee in to enable printing.
                    </p>
                  )}
                </div>
              </>
            ) : (
              <EmptyState
                icon={<QrCode />}
                title="No badge selected"
                description="Select an attendee to preview their badge."
              />
            )}
          </Panel>

          <Panel title="Recent check-ins" bodyClassName="p-0">
            {recent.isLoading ? (
              <div className="p-4">
                <LoadingState rows={3} label="Loading recent check-ins" />
              </div>
            ) : recent.isError ? (
              <div className="p-4">
                <ErrorState message={recent.error.message} onRetry={() => void recent.refetch()} />
              </div>
            ) : !recent.data?.items.length ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                No attendees have checked in yet.
              </p>
            ) : (
              <ul className="divide-y divide-border/80">
                {recent.data.items.slice(0, 5).map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => setPreviewAttendee(r)}
                      className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-[#F8FAFD] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
                    >
                      <InitialsAvatar name={`${r.firstName} ${r.lastName}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {r.firstName} {r.lastName}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">{r.company}</span>
                      </span>
                      {r.checkedInAt && (
                        <span className="tabular shrink-0 text-xs text-muted-foreground">
                          {formatEventDateTimeFull(r.checkedInAt, timeZone)}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  )
}

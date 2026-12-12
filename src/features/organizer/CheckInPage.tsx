import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { CheckCircle2, Printer, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-950">Check-in & badges</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Search attendees, check them in at the registration desk, and print on-demand badges.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPrinterOnline((o) => !o)}
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs hover:bg-neutral-50"
        >
          <Printer className="h-4 w-4 text-neutral-600" />
          <span className="font-medium">Brother QL-820NWB (Desk 1)</span>
          <Badge
            className={
              printerOnline
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-50'
                : 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-50'
            }
          >
            {printerOnline ? 'Ready' : 'Offline'}
          </Badge>
        </button>
      </div>

      {/* Progress card */}
      <Card>
        <CardContent className="p-4 space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium text-neutral-700">Checked in vs registered</span>
            <span className="text-sm font-semibold tabular-nums">
              {formatNumber(checkedIn)} / {formatNumber(totalRegs)} ({pct}%)
            </span>
          </div>
          <Progress value={pct} className="h-2" />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Search & check-in list */}
        <div className="lg:col-span-2 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search attendee by name, email, company, or badge ID..."
              className="pl-9"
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
              title="No matching attendees"
              description="Try another name, email, or badge code."
            />
          ) : (
            <div className="rounded-lg border border-neutral-200 divide-y bg-white">
              {regs!.items.map((r) => (
                <div
                  key={r.id}
                  onClick={() => setPreviewAttendee(r)}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-neutral-50 cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-semibold text-neutral-950">
                      {r.firstName} {r.lastName}
                    </div>
                    <div className="text-xs text-neutral-600">
                      {r.company} · {r.ticketTypeName} ·{' '}
                      <span className="font-mono">{r.badgeCode}</span>
                    </div>
                    {r.checkedInAt && (
                      <div className="text-[11px] text-emerald-700 mt-0.5">
                        Checked in {formatEventDateTimeFull(r.checkedInAt, timeZone)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {r.status === 'checked_in' ? (
                      <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-50">
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                        Checked in
                      </Badge>
                    ) : r.status === 'confirmed' ? (
                      <Button
                        size="xs"
                        disabled={regAction.isPending}
                        onClick={(e) => {
                          e.stopPropagation()
                          void handleCheckIn(r)
                        }}
                      >
                        Check in
                      </Button>
                    ) : <Badge variant="secondary">{r.status}</Badge>}
                    <Button
                      size="xs"
                      variant="outline"
                      disabled={regAction.isPending || !r.checkedInAt}
                      onClick={(e) => {
                        e.stopPropagation()
                        void handlePrintBadge(r)
                      }}
                    >
                      <Printer className="h-3.5 w-3.5 mr-1" />
                      Print badge
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Badge preview */}
        <Card className="h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Badge preview</CardTitle>
            <CardDescription className="text-xs">
              4" × 3" thermal print template
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedBadge ? (
              <>
                <div className="rounded-xl border-2 border-neutral-300 bg-white overflow-hidden shadow-xs">
                  <div
                    className="px-4 py-2.5 text-white text-xs font-bold tracking-wider uppercase"
                    style={{ backgroundColor: 'var(--primary)' }}
                  >
                    {eventData?.event.name ?? 'EventFlow'}
                  </div>
                  <div className="p-5 text-center space-y-3">
                    <div>
                      <div className="text-xl font-bold text-neutral-950">
                        {selectedBadge.firstName} {selectedBadge.lastName}
                      </div>
                      <div className="text-sm font-medium text-neutral-700 mt-0.5">
                        {selectedBadge.company}
                      </div>
                      <div className="text-xs text-neutral-500">{selectedBadge.jobTitle}</div>
                    </div>
                    <div className="flex justify-center">
                      <QRCodeSVG
                        value={`EVENTFLOW:${eventId}:${selectedBadge.badgeCode}`}
                        size={104}
                      />
                    </div>
                    <div className="flex items-center justify-between border-t pt-2 text-[11px] text-neutral-500">
                      <span>{selectedBadge.ticketTypeName}</span>
                      <span className="font-mono">{selectedBadge.badgeCode}</span>
                    </div>
                  </div>
                </div>

                <Button
                  className="w-full"
                  size="sm"
                  disabled={regAction.isPending || !selectedBadge.checkedInAt}
                  onClick={() => void handlePrintBadge(selectedBadge)}
                >
                  <Printer className="h-4 w-4 mr-1.5" />
                  Print badge (simulated)
                </Button>
              </>
            ) : (
              <p className="text-sm text-neutral-500">Select an attendee to preview their badge.</p>
            )}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Recent check-ins</CardTitle></CardHeader>
        <CardContent>
          {recent.isLoading ? <LoadingState rows={3} label="Loading recent check-ins" />
            : recent.isError ? <ErrorState message={recent.error.message} onRetry={() => void recent.refetch()} />
            : !recent.data?.items.length ? <p className="text-sm text-neutral-600">No attendees have checked in yet.</p>
            : <ul className="divide-y">{recent.data.items.slice(0, 5).map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                <Button variant="link" className="h-auto p-0" onClick={() => setPreviewAttendee(r)}>{r.firstName} {r.lastName}</Button>
                {r.checkedInAt && <span>{formatEventDateTimeFull(r.checkedInAt, timeZone)}</span>}
              </li>
            ))}</ul>}
        </CardContent>
      </Card>
    </div>
  )
}

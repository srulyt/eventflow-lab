import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CalendarClock, HandHeart, Plus, UsersRound } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { InitialsAvatar, MeterBar, PageHeader, StatCard, StatusPill } from '@/components/shared/Page'
import { useEventDetail } from '@/api/hooks'
import { formatEventDayKey, formatEventDayLong, formatEventTimeRange, localToUtcIso } from '@/lib/time'
import { useCreateShift, useVolunteerShifts } from './api'
import type { VolunteerShift } from './types'

function staffingTone(shift: VolunteerShift) {
  const ratio = shift.volunteers.length / shift.needed
  if (ratio >= 1) return { tone: 'success' as const, label: 'Fully staffed' }
  if (ratio >= 0.5) return { tone: 'info' as const, label: 'Open' }
  return { tone: 'warning' as const, label: 'Needs volunteers' }
}

/** Organizer › Event day › Volunteers. Reference implementation for idea screens. */
export default function VolunteerShiftsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { data: eventData } = useEventDetail(eventId)
  const { data: shifts, isLoading, isError, error, refetch } = useVolunteerShifts(eventId)
  const [sheetOpen, setSheetOpen] = useState(false)

  const event = eventData?.event
  const timeZone = event?.timeZone ?? 'America/Chicago'

  const totals = useMemo(() => {
    const list = shifts ?? []
    const needed = list.reduce((sum, s) => sum + s.needed, 0)
    const filled = list.reduce((sum, s) => sum + Math.min(s.volunteers.length, s.needed), 0)
    const understaffed = list.filter((s) => s.volunteers.length / s.needed < 0.5).length
    return { needed, filled, understaffed }
  }, [shifts])

  let previousDay = ''

  return (
    <div>
      <PageHeader
        eyebrow={event?.name}
        title="Volunteer shifts"
        description="Plan event-day volunteer coverage. Attendees can sign up for open shifts in the Attendee Portal."
        actions={
          <Button onClick={() => setSheetOpen(true)}>
            <Plus />
            Add shift
          </Button>
        }
      />

      {isLoading ? (
        <LoadingState rows={6} label="Loading volunteer shifts" />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => void refetch()} />
      ) : !shifts || shifts.length === 0 ? (
        <EmptyState
          icon={<HandHeart />}
          title="No volunteer shifts yet"
          description="Add the roles you need covered on event days, such as registration desk or room monitors."
          action={
            <Button size="sm" onClick={() => setSheetOpen(true)}>
              <Plus />
              Add shift
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Shifts" icon={<CalendarClock />} value={shifts.length} hint="Across all event days" />
            <StatCard
              label="Volunteer slots filled"
              icon={<UsersRound />}
              value={
                <>
                  {totals.filled}
                  <span className="ml-1.5 text-base font-medium text-muted-foreground">/ {totals.needed}</span>
                </>
              }
              progress={totals.needed ? Math.round((totals.filled / totals.needed) * 100) : 0}
            />
            <StatCard
              label="Shifts needing volunteers"
              icon={<HandHeart />}
              value={totals.understaffed}
              tone={totals.understaffed > 0 ? 'warning' : 'success'}
              hint="Less than half staffed"
            />
          </div>

          <section aria-label="Volunteer shifts" className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Time</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Volunteers</TableHead>
                  <TableHead className="text-right">Filled</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shifts.map((shift) => {
                  const day = formatEventDayKey(shift.startTime, timeZone)
                  const showDay = day !== previousDay
                  previousDay = day
                  const status = staffingTone(shift)
                  return (
                    <ShiftRows key={shift.id} showDay={showDay} shift={shift} timeZone={timeZone} status={status} />
                  )
                })}
              </TableBody>
            </Table>
          </section>
        </div>
      )}

      <AddShiftSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        eventId={eventId}
        defaultDate={event?.startDate ?? '2027-03-16'}
        timeZone={timeZone}
      />
    </div>
  )
}

function ShiftRows({
  shift,
  showDay,
  timeZone,
  status,
}: {
  shift: VolunteerShift
  showDay: boolean
  timeZone: string
  status: ReturnType<typeof staffingTone>
}) {
  return (
    <>
      {showDay && (
        <TableRow className="bg-[#FAFBFC] hover:bg-[#FAFBFC]">
          <TableCell colSpan={6} className="py-2 text-xs font-semibold tracking-wide text-[#3B4455] uppercase">
            {formatEventDayLong(shift.startTime, timeZone)}
          </TableCell>
        </TableRow>
      )}
      <TableRow>
        <TableCell className="tabular font-semibold">{formatEventTimeRange(shift.startTime, shift.endTime, timeZone)}</TableCell>
        <TableCell className="font-medium">{shift.role}</TableCell>
        <TableCell className="text-muted-foreground">{shift.location}</TableCell>
        <TableCell>
          {shift.volunteers.length === 0 ? (
            <span className="text-sm text-muted-foreground">No one yet</span>
          ) : (
            <div className="flex -space-x-1" aria-label={shift.volunteers.map((v) => v.name).join(', ')}>
              {shift.volunteers.slice(0, 5).map((v) => (
                <InitialsAvatar key={v.id} name={v.name} size="sm" className="ring-2 ring-card" />
              ))}
              {shift.volunteers.length > 5 && (
                <span className="flex size-7 items-center justify-center rounded-full bg-muted text-[0.6875rem] font-semibold ring-2 ring-card">
                  +{shift.volunteers.length - 5}
                </span>
              )}
            </div>
          )}
        </TableCell>
        <TableCell className="text-right">
          <div className="ml-auto w-28 space-y-1">
            <div className="tabular text-sm font-semibold">
              {shift.volunteers.length} / {shift.needed}
            </div>
            <MeterBar
              value={shift.volunteers.length}
              max={shift.needed}
              tone={status.tone === 'success' ? 'success' : status.tone === 'warning' ? 'warning' : 'primary'}
              label={`${shift.role} staffing`}
            />
          </div>
        </TableCell>
        <TableCell>
          <StatusPill tone={status.tone}>{status.label}</StatusPill>
        </TableCell>
      </TableRow>
    </>
  )
}

function AddShiftSheet({
  open,
  onOpenChange,
  eventId,
  defaultDate,
  timeZone,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: string | undefined
  defaultDate: string
  timeZone: string
}) {
  const createShift = useCreateShift(eventId)
  const [form, setForm] = useState({ role: '', location: '', date: defaultDate, start: '08:00', end: '11:00', needed: '2' })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createShift.mutateAsync({
        role: form.role,
        location: form.location,
        startTime: localToUtcIso(form.date, form.start, timeZone),
        endTime: localToUtcIso(form.date, form.end, timeZone),
        needed: Number(form.needed),
      })
      toast.success('Shift added')
      onOpenChange(false)
      setForm((f) => ({ ...f, role: '', location: '' }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add shift')
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border px-6 py-5">
          <SheetTitle className="text-lg">Add shift</SheetTitle>
          <SheetDescription>Open slots appear to attendees in the Attendee Portal.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div className="space-y-1.5">
              <Label htmlFor="shift-role">Role</Label>
              <Input
                id="shift-role"
                required
                placeholder="Registration desk"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shift-location">Location</Label>
              <Input
                id="shift-location"
                required
                placeholder="Level 1 · Main lobby"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="shift-date">Date</Label>
                <Input id="shift-date" type="date" required value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="shift-start">Start</Label>
                <Input id="shift-start" type="time" required value={form.start} onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="shift-end">End</Label>
                <Input id="shift-end" type="time" required value={form.end} onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shift-needed">Volunteers needed</Label>
              <Input
                id="shift-needed"
                type="number"
                min={1}
                required
                value={form.needed}
                onChange={(e) => setForm((f) => ({ ...f, needed: e.target.value }))}
              />
            </div>
          </div>
          <SheetFooter className="flex-row justify-end gap-2 border-t border-border px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createShift.isPending}>
              Add shift
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}

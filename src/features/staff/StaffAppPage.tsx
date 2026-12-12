import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Camera,
  CheckCircle2,
  Clock,
  DoorOpen,
  Home,
  Info,
  LogOut,
  Printer,
  QrCode,
  RefreshCw,
  ScanLine,
  Search,
  UserCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EventFlowWordmark } from '@/components/shared/EventFlowWordmark'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { InitialsAvatar, StatusPill } from '@/components/shared/Page'
import {
  useOrganizerSessions,
  useRegistrationAction,
  useRegistrations,
  useStaffSignIn,
  useSyncStaffScans,
  useUploadStaffScans,
} from '@/api/hooks'
import type { EventRecord, StaffDeviceRecord } from '@/api/types'
import { usePrototypeStore } from '@/prototype/store'
import { formatEventDateTimeFull, formatEventTimeRange } from '@/lib/time'
import { cn } from '@/lib/utils'
import { DeviceCanvas, ResultCard, StatusBar, type ScanResult } from './staff-ui'

type StaffTab = 'home' | 'checkin' | 'scan'

const DEMO_CODES: { code: string; who?: string }[] = [
  { code: 'DATAOPS-18A', who: 'Chris Novak' },
  { code: 'DATAOPS-18B' },
  { code: 'DATAOPS-10B' },
]

function playScanConfirmationTone(): void {
  try {
    const AudioCtx = window.AudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.15)
    osc.onended = () => { void ctx.close() }
  } catch {
    // Ignore audio context errors in headless/test environments
  }
}

export function StaffAppPage() {
  const { clockIso } = usePrototypeStore()
  const [staffCode, setStaffCode] = useState('DATAOPS-18A')
  const [signedInDevice, setSignedInDevice] = useState<StaffDeviceRecord | null>(null)
  const [signedInEvent, setSignedInEvent] = useState<EventRecord | null>(null)
  const [offlineMode, setOfflineMode] = useState(false)
  const [selectedSessionId, setSelectedSessionId] = useState('')
  const [manualBadgeInput, setManualBadgeInput] = useState('')
  const [checkInQuery, setCheckInQuery] = useState('')
  const [uploadedCount, setUploadedCount] = useState(0)
  const [tab, setTab] = useState<StaffTab>('home')
  const [scanResult, setScanResult] = useState<ScanResult | null>(null)
  const [checkInResult, setCheckInResult] = useState<ScanResult | null>(null)
  const [scannedBySession, setScannedBySession] = useState<Record<string, string[]>>({})

  const staffSignIn = useStaffSignIn()
  const sessionsQuery = useOrganizerSessions(signedInEvent?.id)
  const regsQuery = useRegistrations(signedInEvent?.id, {
    pageSize: 10, q: checkInQuery.trim().split(':').at(-1),
  })
  const regAction = useRegistrationAction(signedInEvent?.id ?? '')
  const uploadScans = useUploadStaffScans(signedInEvent?.id)
  const syncScans = useSyncStaffScans(signedInEvent?.id)
  const queuedCount = signedInDevice?.unsentScans ?? 0

  const roomSessions = useMemo(() => {
    if (!sessionsQuery.data || !signedInDevice) return []
    const room = sessionsQuery.data.filter((s) => s.roomId === signedInDevice.assignedRoomId)
    const current = room.filter((s) => s.startTime <= clockIso && clockIso < s.endTime)
    const next = room.find((s) => clockIso < s.startTime)
    return next ? [...current, next] : current
  }, [sessionsQuery.data, signedInDevice, clockIso])

  const activeSession =
    roomSessions.find((s) => s.id === selectedSessionId) ?? roomSessions[0] ?? null

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await staffSignIn.mutateAsync(staffCode)
      setSignedInDevice(res.device)
      setSignedInEvent(res.event)
      toast.success(`Signed in as ${res.device.staffName} (${res.device.assignedRoomName})`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid staff code')
    }
  }

  const handleSignOut = () => {
    setSignedInDevice(null)
    setSignedInEvent(null)
    setTab('home')
    setScanResult(null)
    setCheckInResult(null)
    setOfflineMode(false)
    setSelectedSessionId('')
  }

  const recordSessionScan = async (badgeCode: string) => {
    if (!activeSession || !signedInDevice || !signedInEvent) return
    try {
      const result = await uploadScans.mutateAsync({
        device_id: signedInDevice.id,
        event_id: signedInEvent.id,
        session_id: activeSession.id,
        offline: offlineMode,
        scans: [{ badge_code: badgeCode, scanned_at: clockIso }],
      })
      setSignedInDevice({ ...signedInDevice, unsentScans: result.queued, lastSyncAt: offlineMode ? signedInDevice.lastSyncAt : clockIso })
      setUploadedCount((c) => c + result.uploaded)
      const seen = scannedBySession[activeSession.id] ?? []
      const duplicate = result.badgeCodes.some((code) => seen.includes(code))
      setScannedBySession({ ...scannedBySession, [activeSession.id]: [...seen, ...result.badgeCodes] })
      setScanResult(
        duplicate
          ? { tone: 'duplicate', title: result.badgeCodes.join(', '), detail: 'Already scanned for this session. Duplicates are removed during processing.' }
          : {
              tone: offlineMode ? 'queued' : 'success',
              title: result.badgeCodes.join(', '),
              detail: offlineMode ? `Queued on device · ${activeSession.title}` : `Scanned · ${activeSession.title}`,
            },
      )
      playScanConfirmationTone()
      toast.success(`${offlineMode ? 'Queued offline' : 'Scanned'}: ${result.badgeCodes.join(', ')}`)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not record the scan'
      setScanResult({ tone: 'error', title: 'Scan not recorded', detail: message })
      toast.error(message)
    }
  }

  const handleSyncQueue = async () => {
    if (!signedInDevice || !queuedCount) return
    try {
      const result = await syncScans.mutateAsync(signedInDevice.id)
      setUploadedCount((c) => c + result.uploaded)
      setSignedInDevice({ ...signedInDevice, unsentScans: 0, lastSyncAt: result.synced_at })
      toast.success(`Uploaded ${result.uploaded} queued scans in batch`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Batch upload failed')
    }
  }

  const filteredCheckInRegs = regsQuery.data?.items ?? []
  const handleCheckIn = async (registrationId: string, print = false) => {
    try {
      const reg = await regAction.mutateAsync({ registrationId, action: print ? 'print_badge' : 'checkin' })
      if (!print) playScanConfirmationTone()
      setCheckInResult({
        tone: 'success',
        title: `${reg.firstName} ${reg.lastName}`,
        detail: print ? 'Badge sent to the printer' : `Checked in · ${reg.ticketTypeName}`,
      })
      toast.success(`${print ? 'Printed badge for' : 'Checked in'} ${reg.firstName} ${reg.lastName}`)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Check-in failed'
      setCheckInResult({ tone: 'error', title: 'Check-in failed', detail: message })
      toast.error(message)
    }
  }

  // ---------- Sign-in ----------
  if (!signedInDevice || !signedInEvent) {
    return (
      <DeviceCanvas>
        <StatusBar offline={false} />
        <div className="flex flex-1 flex-col justify-center gap-8 overflow-y-auto px-6 py-8">
          <div className="space-y-3 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-primary shadow-card">
              <DoorOpen className="h-8 w-8" aria-hidden="true" />
            </div>
            <EventFlowWordmark className="text-2xl" />
            <h1 className="text-2xl font-semibold tracking-tight">Door Staff Sign In</h1>
            <p className="text-sm text-muted-foreground">
              Enter your room staff code to start check-in and Session Scan.
            </p>
          </div>

          <form onSubmit={handleSignIn} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="staff-code">Staff code</Label>
              <Input
                id="staff-code"
                value={staffCode}
                onChange={(e) => setStaffCode(e.target.value)}
                placeholder="DATAOPS-18A"
                autoComplete="off"
                className="h-14 text-center font-mono text-lg uppercase tracking-wider"
              />
            </div>
            <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={staffSignIn.isPending}>
              {staffSignIn.isPending ? 'Signing in…' : 'Sign in to device'}
            </Button>
          </form>

          <div className="space-y-2 text-center">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Demo codes</p>
            <div className="flex flex-wrap justify-center gap-2">
              {DEMO_CODES.map(({ code, who }) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setStaffCode(code)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 font-mono text-xs outline-none transition focus-visible:ring-2 focus-visible:ring-ring',
                    staffCode === code
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'border-border-strong bg-card text-foreground hover:bg-muted',
                  )}
                >
                  <code>{code}</code>
                  {who && <span className="ml-1.5 font-sans text-muted-foreground">({who})</span>}
                </button>
              ))}
            </div>
          </div>

          <Link
            to="/"
            className="mx-auto rounded text-xs font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
          >
            Prototype launcher
          </Link>
        </div>
      </DeviceCanvas>
    )
  }

  // ---------- Signed in ----------
  const busy = uploadScans.isPending || syncScans.isPending
  const sessionIsLive = !!activeSession && activeSession.startTime <= clockIso && clockIso < activeSession.endTime
  const firstName = signedInDevice.staffName.split(' ')[0]

  return (
    <DeviceCanvas>
      <StatusBar offline={offlineMode} onBlue />

      <header className="shrink-0 space-y-3 bg-primary px-4 pb-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold leading-tight">{signedInEvent.name}</h1>
            <p className="mt-0.5 text-xs text-white/85">
              {signedInDevice.staffName} · <strong className="font-semibold text-white">{signedInDevice.assignedRoomName}</strong>
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Sign out"
            className="shrink-0 text-white hover:bg-white/15 hover:text-white"
            onClick={handleSignOut}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
              offlineMode ? 'bg-warning-soft text-warning' : 'bg-white/15 text-white',
            )}
          >
            <span aria-hidden="true" className={cn('size-1.5 rounded-full', offlineMode ? 'bg-warning' : 'bg-emerald-300')} />
            {offlineMode ? 'Offline' : 'Online'}
          </span>
          <span
            className={cn(
              'tabular inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold',
              queuedCount > 0 ? 'bg-warning-soft text-warning' : 'bg-white/15 text-white',
            )}
          >
            {queuedCount} unsent
          </span>
        </div>
      </header>

      {/* Offline toggle */}
      <div
        className={cn(
          'flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2.5',
          offlineMode ? 'border-warning/30 bg-warning-soft' : 'border-border bg-card',
        )}
      >
        <div className="min-w-0">
          <Label htmlFor="staff-offline" className="cursor-pointer text-sm font-semibold">
            Offline mode (queue scans)
          </Label>
          <p className="text-xs text-muted-foreground">
            {offlineMode
              ? 'Scans are saved on this device until you sync.'
              : 'Scans upload immediately while online.'}
          </p>
        </div>
        <Switch
          id="staff-offline"
          disabled={busy}
          checked={offlineMode}
          onCheckedChange={(nextOffline) => {
            setOfflineMode(nextOffline)
            if (!nextOffline && queuedCount > 0) {
              void handleSyncQueue()
            }
          }}
        />
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as StaffTab)} className="min-h-0 flex-1 gap-0">
        <div className="min-h-0 flex-1 overflow-y-auto bg-background">
          {/* HOME */}
          <TabsContent value="home" className="space-y-4 p-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">Hi, {firstName}</h2>
              <p className="text-sm text-muted-foreground">Here’s your shift at the {signedInDevice.assignedRoomName} door.</p>
            </div>

            <section aria-label="Current session" className="rounded-2xl border border-border bg-card p-4 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {sessionIsLive ? 'Happening now' : 'Up next'} in {signedInDevice.assignedRoomName}
              </p>
              {sessionsQuery.isLoading && <LoadingState rows={1} label="Loading room sessions" />}
              {sessionsQuery.isError && (
                <ErrorState message={sessionsQuery.error.message} onRetry={() => void sessionsQuery.refetch()} />
              )}
              {sessionsQuery.isSuccess && !activeSession && (
                <p className="mt-2 text-sm">No current or upcoming sessions in this room.</p>
              )}
              {activeSession && (
                <div className="mt-2 space-y-1">
                  <p className="text-base font-semibold leading-snug">{activeSession.title}</p>
                  <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatEventTimeRange(activeSession.startTime, activeSession.endTime, signedInEvent.timeZone)}
                  </p>
                </div>
              )}
            </section>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTab('scan')}
                className="flex min-h-28 flex-col items-start justify-between rounded-2xl bg-primary p-4 text-left text-primary-foreground shadow-raised outline-none transition hover:bg-primary-hover focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <ScanLine className="h-7 w-7" aria-hidden="true" />
                <span className="text-base font-semibold">Scan for session</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('checkin')}
                className="flex min-h-28 flex-col items-start justify-between rounded-2xl border border-border-strong bg-card p-4 text-left shadow-card outline-none transition hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <UserCheck className="h-7 w-7 text-primary" aria-hidden="true" />
                <span className="text-base font-semibold">Check in attendee</span>
              </button>
            </div>

            <section aria-label="Sync status" className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl bg-muted/60 py-3">
                  <p className="tabular text-2xl font-semibold">{uploadedCount}</p>
                  <p className="text-xs text-muted-foreground">Uploaded this shift</p>
                </div>
                <div className={cn('rounded-xl py-3', queuedCount > 0 ? 'bg-warning-soft' : 'bg-muted/60')}>
                  <p className={cn('tabular text-2xl font-semibold', queuedCount > 0 && 'text-warning')}>{queuedCount}</p>
                  <p className={cn('text-xs', queuedCount > 0 ? 'text-warning' : 'text-muted-foreground')}>Queued on device</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Last sync: {formatEventDateTimeFull(signedInDevice.lastSyncAt, signedInEvent.timeZone)}
              </p>
              {queuedCount > 0 ? (
                <div className="space-y-1.5">
                  <Button
                    size="lg"
                    className="h-12 w-full text-base"
                    disabled={offlineMode || syncScans.isPending}
                    onClick={() => void handleSyncQueue()}
                  >
                    <RefreshCw className={cn('h-4 w-4', syncScans.isPending && 'animate-spin')} aria-hidden="true" />
                    Sync now
                    <span className="sr-only"> and upload {queuedCount} queued scans</span>
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    {offlineMode
                      ? 'Turn off offline mode to upload your queued scans.'
                      : `Upload ${queuedCount} queued scans now.`}
                  </p>
                </div>
              ) : (
                <StatusPill tone="success" className="w-full justify-center py-1.5">All scans synced</StatusPill>
              )}
            </section>

            <div className="space-y-2 text-xs text-muted-foreground">
              <p className="flex items-start gap-2 rounded-xl bg-info-soft p-3 text-accent-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Scans are processed overnight. Attendance appears in reports the next morning.
              </p>
              <p className="px-1">Duplicate scans are accepted on the device and removed during processing.</p>
            </div>
          </TabsContent>

          {/* SESSION SCAN */}
          <TabsContent value="scan" className="space-y-4 p-4">
            <div className="space-y-1.5">
              <Label htmlFor="staff-session" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Session in {signedInDevice.assignedRoomName}
              </Label>
              <Select value={activeSession?.id ?? ''} onValueChange={setSelectedSessionId}>
                <SelectTrigger id="staff-session" className="h-12 w-full bg-card text-sm">
                  <SelectValue placeholder="Choose session" />
                </SelectTrigger>
                <SelectContent>
                  {roomSessions.map((s) => (
                    <SelectItem key={s.id} value={s.id} className="text-sm">
                      {formatEventTimeRange(s.startTime, s.endTime, signedInEvent.timeZone)} · {s.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {sessionsQuery.isLoading && <LoadingState rows={1} label="Loading room sessions" />}
            {sessionsQuery.isError && (
              <ErrorState message={sessionsQuery.error.message} onRetry={() => void sessionsQuery.refetch()} />
            )}
            {sessionsQuery.isSuccess && !activeSession && (
              <EmptyState
                icon={<Clock className="h-5 w-5" />}
                title="No sessions to scan"
                description="No current or upcoming sessions in this room."
              />
            )}

            {scanResult && <ResultCard result={scanResult} />}

            {/* Big simulated camera scan target */}
            <Button
              size="lg"
              className="relative h-44 w-full flex-col gap-2 rounded-3xl text-lg font-semibold"
              disabled={!activeSession || busy}
              onClick={() => void recordSessionScan('')}
            >
              <span aria-hidden="true" className="absolute left-5 top-5 h-8 w-8 rounded-tl-xl border-l-4 border-t-4 border-white/80" />
              <span aria-hidden="true" className="absolute right-5 top-5 h-8 w-8 rounded-tr-xl border-r-4 border-t-4 border-white/80" />
              <span aria-hidden="true" className="absolute bottom-5 left-5 h-8 w-8 rounded-bl-xl border-b-4 border-l-4 border-white/80" />
              <span aria-hidden="true" className="absolute bottom-5 right-5 h-8 w-8 rounded-br-xl border-b-4 border-r-4 border-white/80" />
              <Camera className="size-9" aria-hidden="true" />
              Scan badge
              <span className="text-xs font-normal text-white/85">
                {offlineMode ? 'Offline: scan will be queued' : 'Point the camera at a badge QR'}
              </span>
            </Button>

            {/* Manual badge ID entry */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!manualBadgeInput.trim()) return
                void recordSessionScan(manualBadgeInput.trim().toUpperCase())
                setManualBadgeInput('')
              }}
              className="space-y-1.5"
            >
              <Label htmlFor="staff-badge" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Badge ID
              </Label>
              <div className="flex gap-2">
                <Input
                  id="staff-badge"
                  value={manualBadgeInput}
                  onChange={(e) => setManualBadgeInput(e.target.value)}
                  placeholder="Or type badge ID (e.g. DO27-1001)"
                  className="h-12 bg-card font-mono text-sm placeholder:font-sans placeholder:text-xs"
                />
                <Button
                  type="submit"
                  size="lg"
                  variant="outline"
                  className="h-12 px-5"
                  disabled={!activeSession || !manualBadgeInput.trim() || busy}
                >
                  Add
                </Button>
              </div>
            </form>

            <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-sm">
              <span className="text-muted-foreground">Uploaded this shift: <strong className="tabular text-foreground">{uploadedCount}</strong></span>
              <span className="text-muted-foreground">Queued on device: <strong className={cn('tabular', queuedCount > 0 ? 'text-warning' : 'text-foreground')}>{queuedCount}</strong></span>
            </div>
            {queuedCount > 0 && (
              <Button
                variant="outline"
                size="lg"
                className="h-11 w-full"
                disabled={offlineMode || syncScans.isPending}
                onClick={() => void handleSyncQueue()}
              >
                <RefreshCw className={cn('h-4 w-4', syncScans.isPending && 'animate-spin')} aria-hidden="true" />
                {offlineMode ? 'Go online to sync' : `Sync now (${queuedCount} queued)`}
              </Button>
            )}
          </TabsContent>

          {/* CHECK-IN */}
          <TabsContent value="checkin" className="space-y-4 p-4">
            <div className="space-y-1.5">
              <Label htmlFor="staff-search" className="sr-only">Scan QR or search attendee</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="staff-search"
                  value={checkInQuery}
                  onChange={(e) => setCheckInQuery(e.target.value)}
                  placeholder="Scan QR or search attendee..."
                  className="h-12 bg-card pl-10 text-sm"
                />
              </div>
              <p className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                Paste a badge QR or type a name, company or badge ID.
              </p>
            </div>

            {checkInResult && <ResultCard result={checkInResult} />}

            {regsQuery.isLoading && <LoadingState rows={2} label="Finding attendees" />}
            {regsQuery.isError && <ErrorState message={regsQuery.error.message} onRetry={() => void regsQuery.refetch()} />}
            {regsQuery.isSuccess && !filteredCheckInRegs.length && (
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title="No matching registrations"
                description="Check the spelling or try the badge ID."
              />
            )}

            <ul className="space-y-3" aria-label="Attendees">
              {filteredCheckInRegs.map((r) => {
                const checkedIn = r.status === 'checked_in'
                return (
                  <li key={r.id} className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card">
                    <div className="flex items-start gap-3">
                      <InitialsAvatar name={`${r.firstName} ${r.lastName}`} size="lg" />
                      <div className="min-w-0 flex-1">
                        <p className="text-base font-semibold leading-tight">{r.firstName} {r.lastName}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {r.company} · <span className="font-mono">{r.badgeCode}</span>
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">{r.ticketTypeName}</p>
                      </div>
                      {checkedIn && (
                        <StatusPill tone="success" dot={false}>
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Checked in
                        </StatusPill>
                      )}
                      {(r.status === 'cancelled' || r.status === 'refunded') && (
                        <StatusPill tone="danger">{r.status === 'cancelled' ? 'Cancelled' : 'Refunded'}</StatusPill>
                      )}
                    </div>
                    {checkedIn && r.checkedInAt && (
                      <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs font-medium text-warning">
                        Already checked in {formatEventDateTimeFull(r.checkedInAt, signedInEvent.timeZone)}
                      </p>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        size="lg"
                        variant={checkedIn ? 'outline' : 'default'}
                        className="h-12 text-sm"
                        disabled={regAction.isPending || r.status !== 'confirmed'}
                        onClick={() => void handleCheckIn(r.id)}
                      >
                        <UserCheck className="h-4 w-4" aria-hidden="true" />
                        Check in
                      </Button>
                      <Button
                        size="lg"
                        variant="outline"
                        className="h-12 text-sm"
                        disabled={regAction.isPending || r.status !== 'checked_in'}
                        onClick={() => void handleCheckIn(r.id, true)}
                      >
                        <Printer className="h-4 w-4" aria-hidden="true" />
                        Print badge
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </TabsContent>
        </div>

        <TabsList
          variant="line"
          aria-label="Staff app sections"
          className="w-full shrink-0 gap-0 rounded-none border-t border-border bg-card p-0 group-data-horizontal/tabs:h-16"
        >
          {([
            ['home', 'Home', Home],
            ['checkin', 'Check-in', QrCode],
            ['scan', 'Session Scan', ScanLine],
          ] as const).map(([value, label, Icon]) => (
            <TabsTrigger
              key={value}
              value={value}
              className="h-full flex-col gap-0.5 rounded-none text-[11px] group-data-horizontal/tabs:after:bottom-auto group-data-horizontal/tabs:after:top-0"
            >
              <span className="relative">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {value === 'scan' && queuedCount > 0 && (
                  <span className="tabular absolute -right-3 -top-2 min-w-4 rounded-full bg-warning px-1 text-center text-[10px] font-bold leading-4 text-white">
                    {queuedCount}
                  </span>
                )}
              </span>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </DeviceCanvas>
  )
}

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Camera,
  CheckCircle2,
  Printer,
  QrCode,
  RefreshCw,
  ScanLine,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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
import { ErrorState, LoadingState } from '@/components/shared/StateViews'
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
      playScanConfirmationTone()
      toast.success(`${offlineMode ? 'Queued offline' : 'Scanned'}: ${result.badgeCodes.join(', ')}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not record the scan')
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
      toast.success(`${print ? 'Printed badge for' : 'Checked in'} ${reg.firstName} ${reg.lastName}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Check-in failed')
    }
  }

  return (
    <div className="min-h-screen bg-neutral-100 py-6 px-4 flex flex-col items-center">
      <div className="mb-3 flex items-center gap-3 text-xs text-neutral-600">
        <span>EventFlow Staff App v6.4 (web simulation of native door-staff app)</span>
        <span>·</span>
        <Link to="/" className="text-[#2563EB] hover:underline">
          Launcher
        </Link>
      </div>

      {/* Phone frame on desktop */}
      <div className="w-full max-w-[390px] rounded-[36px] border-[8px] border-neutral-900 bg-white shadow-xl overflow-hidden flex flex-col min-h-[700px]">
        {/* Phone status bar */}
        <div className="flex items-center justify-between bg-neutral-900 px-5 py-2 text-[11px] font-medium text-white">
          <span>EventFlow Staff v6.4</span>
          <span className="inline-flex items-center gap-1">
            {offlineMode ? (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-amber-300">Offline</span>
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                <span>Online</span>
              </>
            )}
          </span>
        </div>

        {!signedInDevice || !signedInEvent ? (
          <div className="flex-1 p-6 flex flex-col justify-center space-y-6">
            <div className="text-center space-y-2">
              <EventFlowWordmark className="text-2xl" />
              <h1 className="text-lg font-semibold text-neutral-950">Door Staff Sign In</h1>
              <p className="text-xs text-neutral-600">
                Enter your room staff code to start check-in and Session Scan.
              </p>
            </div>

            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="staff-code">Staff code</Label>
                <Input
                  id="staff-code"
                  value={staffCode}
                  onChange={(e) => setStaffCode(e.target.value)}
                  placeholder="DATAOPS-18A"
                  className="font-mono uppercase text-center text-base h-11"
                />
                <p className="text-[11px] text-neutral-500 text-center">
                  Demo codes: <code>DATAOPS-18A</code> (Chris Novak), <code>DATAOPS-18B</code>,{' '}
                  <code>DATAOPS-10B</code>
                </p>
              </div>
              <Button type="submit" className="w-full h-11" disabled={staffSignIn.isPending}>
                Sign in to device
              </Button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col">
            {/* Staff Home Header */}
            <div className="border-b border-neutral-200 bg-neutral-50 px-4 py-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-neutral-950">
                    {signedInEvent.name}
                  </div>
                  <div className="text-[11px] text-neutral-600">
                    {signedInDevice.staffName} · <strong>{signedInDevice.assignedRoomName}</strong>
                  </div>
                </div>
                <Badge
                  variant={queuedCount > 0 ? 'default' : 'secondary'}
                  className={
                    queuedCount > 0
                      ? 'bg-amber-600 text-white hover:bg-amber-600 text-[10px]'
                      : 'text-[10px]'
                  }
                >
                  {queuedCount} unsent
                </Badge>
              </div>
              <p className="text-xs text-neutral-600">
                Last sync: {formatEventDateTimeFull(signedInDevice.lastSyncAt, signedInEvent.timeZone)}
              </p>

              {/* Offline toggle */}
              <div className="flex items-center justify-between rounded-md border border-neutral-200 bg-white px-2.5 py-1.5">
                <Label htmlFor="staff-offline" className="text-xs cursor-pointer">
                  Offline mode (queue scans)
                </Label>
                <Switch
                  id="staff-offline"
                  disabled={uploadScans.isPending || syncScans.isPending}
                  checked={offlineMode}
                  onCheckedChange={(nextOffline) => {
                    setOfflineMode(nextOffline)
                    if (!nextOffline && queuedCount > 0) {
                      void handleSyncQueue()
                    }
                  }}
                />
              </div>

              {queuedCount > 0 && !offlineMode && (
                <Button
                  size="xs"
                  variant="outline"
                  className="w-full"
                  disabled={syncScans.isPending}
                  onClick={() => void handleSyncQueue()}
                >
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                  Upload {queuedCount} queued scans now
                </Button>
              )}
            </div>

            {/* Staff Tabs: Session Scan & Check-in */}
            <Tabs defaultValue="scan" className="flex-1 flex flex-col">
              <TabsList className="grid grid-cols-2 rounded-none border-b">
                <TabsTrigger value="scan" className="text-xs gap-1.5">
                  <ScanLine className="h-3.5 w-3.5" />
                  Session Scan
                </TabsTrigger>
                <TabsTrigger value="checkin" className="text-xs gap-1.5">
                  <QrCode className="h-3.5 w-3.5" />
                  Check-in
                </TabsTrigger>
              </TabsList>

              <TabsContent value="scan" className="flex-1 p-4 space-y-4">
                {sessionsQuery.isLoading && <LoadingState rows={1} label="Loading room sessions" />}
                {sessionsQuery.isError && <ErrorState message={sessionsQuery.error.message} onRetry={() => void sessionsQuery.refetch()} />}
                {sessionsQuery.isSuccess && !activeSession && <p className="text-sm">No current or upcoming sessions in this room.</p>}
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    Session in {signedInDevice.assignedRoomName}
                  </Label>
                  <Select
                    value={activeSession?.id ?? ''}
                    onValueChange={setSelectedSessionId}
                  >
                    <SelectTrigger className="w-full text-xs">
                      <SelectValue placeholder="Choose session" />
                    </SelectTrigger>
                    <SelectContent>
                      {roomSessions.map((s) => (
                        <SelectItem key={s.id} value={s.id} className="text-xs">
                          {formatEventTimeRange(s.startTime, s.endTime, signedInEvent.timeZone)} ·{' '}
                          {s.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Big simulated camera scan button */}
                <Button
                  size="lg"
                  className="w-full h-14 text-base font-semibold"
                  disabled={!activeSession || uploadScans.isPending || syncScans.isPending}
                  onClick={() => void recordSessionScan('')}
                >
                  <Camera className="h-5 w-5 mr-2" />
                  Scan badge
                </Button>

                {/* Manual badge ID entry */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!manualBadgeInput.trim()) return
                    void recordSessionScan(manualBadgeInput.trim().toUpperCase())
                    setManualBadgeInput('')
                  }}
                  className="flex gap-2"
                >
                  <Input
                    value={manualBadgeInput}
                    onChange={(e) => setManualBadgeInput(e.target.value)}
                    placeholder="Or type badge ID (e.g. DO27-1001)"
                    className="font-mono text-xs"
                  />
                  <Button type="submit" size="sm" variant="outline" disabled={!activeSession || !manualBadgeInput.trim() || uploadScans.isPending || syncScans.isPending}>
                    Add
                  </Button>
                </form>

                <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600 space-y-1">
                  <div>
                    Uploaded this shift: <strong className="text-neutral-900">{uploadedCount}</strong> ·
                    Queued on device: <strong className="text-neutral-900">{queuedCount}</strong>
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    Duplicate scans are accepted on the device and removed during processing.
                  </p>
                </div>

                <p className="rounded-md border border-blue-200 bg-blue-50/70 p-2.5 text-[11px] text-blue-900">
                  Scans are processed overnight. Attendance appears in reports the next morning.
                </p>
              </TabsContent>

              <TabsContent value="checkin" className="flex-1 p-4 space-y-3">
                <Input
                  value={checkInQuery}
                  onChange={(e) => setCheckInQuery(e.target.value)}
                  placeholder="Scan QR or search attendee..."
                  className="text-xs"
                />
                {regsQuery.isLoading && <LoadingState rows={2} label="Finding attendees" />}
                {regsQuery.isError && <ErrorState message={regsQuery.error.message} onRetry={() => void regsQuery.refetch()} />}
                {regsQuery.isSuccess && !filteredCheckInRegs.length && <p className="text-sm">No matching registrations.</p>}
                <div className="space-y-2 max-h-[360px] overflow-y-auto">
                  {filteredCheckInRegs.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-lg border border-neutral-200 p-3 space-y-2 bg-white"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-neutral-950">
                            {r.firstName} {r.lastName}
                          </div>
                          <div className="text-[11px] text-neutral-500">
                            {r.company} · {r.badgeCode}
                          </div>
                        </div>
                        {r.status === 'checked_in' && (
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                            <CheckCircle2 className="h-3 w-3 mr-0.5" />
                            Checked in
                          </Badge>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="xs"
                          variant={r.status === 'checked_in' ? 'outline' : 'default'}
                          className="flex-1 text-xs"
                          disabled={regAction.isPending || r.status !== 'confirmed'}
                          onClick={() => void handleCheckIn(r.id)}
                        >
                          Check in
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          className="flex-1 text-xs"
                          disabled={regAction.isPending || r.status !== 'checked_in'}
                          onClick={() => void handleCheckIn(r.id, true)}
                        >
                          <Printer className="h-3 w-3 mr-1" />
                          Print badge
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </div>
  )
}

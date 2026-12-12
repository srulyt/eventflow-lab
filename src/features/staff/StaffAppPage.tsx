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
import {
  useOrganizerSessions,
  useRegistrationAction,
  useRegistrations,
  useStaffSignIn,
  useUploadStaffScans,
} from '@/api/hooks'
import type { EventRecord, StaffDeviceRecord } from '@/api/types'
import { usePrototypeStore } from '@/prototype/store'
import { formatEventTimeRange } from '@/lib/time'

interface QueuedScan {
  id: string
  sessionId: string
  badgeCode: string
  attendeeId?: string
  attendeeName: string
  scannedAt: string
  duplicate: boolean
}

function playScanConfirmationTone(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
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
  const [queuedScans, setQueuedScans] = useState<QueuedScan[]>([])
  const [uploadedCount, setUploadedCount] = useState(0)
  const [scanCounter, setScanCounter] = useState(0)

  const staffSignIn = useStaffSignIn()
  const { data: sessions } = useOrganizerSessions(signedInEvent?.id)
  const { data: regs } = useRegistrations(signedInEvent?.id, { pageSize: 100 })
  const regAction = useRegistrationAction(signedInEvent?.id ?? '')
  const uploadScans = useUploadStaffScans(signedInEvent?.id)

  const roomSessions = useMemo(() => {
    if (!sessions || !signedInDevice) return []
    return sessions.filter((s) => s.roomId === signedInDevice.assignedRoomId)
  }, [sessions, signedInDevice])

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

  const recordSessionScan = async (badgeCode: string, attendeeId?: string, attendeeName = 'Registered Attendee') => {
    if (!activeSession || !signedInDevice || !signedInEvent) return
    playScanConfirmationTone()
    const isDuplicate = queuedScans.some(
      (q) => q.sessionId === activeSession.id && q.badgeCode.toUpperCase() === badgeCode.toUpperCase(),
    )
    const entry: QueuedScan = {
      id: `local-scan-${scanCounter + 1}`,
      sessionId: activeSession.id,
      badgeCode,
      attendeeId,
      attendeeName,
      scannedAt: clockIso,
      duplicate: isDuplicate,
    }
    setScanCounter((c) => c + 1)

    if (offlineMode) {
      setQueuedScans((prev) => [entry, ...prev])
      toast.info(`Queued offline: ${badgeCode}${isDuplicate ? ' (duplicate accepted on device)' : ''}`)
    } else {
      try {
        await uploadScans.mutateAsync({
          device_id: signedInDevice.id,
          event_id: signedInEvent.id,
          session_id: activeSession.id,
          scans: [{ badge_code: badgeCode, attendee_id: attendeeId, scanned_at: clockIso }],
        })
        setUploadedCount((c) => c + 1)
        toast.success(
          `Scanned ${badgeCode}${isDuplicate ? ' (duplicate accepted; deduplicated overnight)' : ''}`,
        )
      } catch {
        setQueuedScans((prev) => [entry, ...prev])
        toast.warning('Upload failed — scan queued locally on device')
      }
    }
  }

  const handleSimulatedCameraScan = () => {
    const items = regs?.items ?? []
    if (items.length === 0) return
    const pick = items[scanCounter % items.length]
    void recordSessionScan(pick.badgeCode, pick.id, `${pick.firstName} ${pick.lastName}`)
  }

  const handleSyncQueue = async () => {
    if (!signedInDevice || !signedInEvent || queuedScans.length === 0) return
    if (offlineMode) {
      toast.error('Turn off Offline mode to upload queued scans')
      return
    }
    // Group by sessionId and upload in batches
    const bySession = new Map<string, QueuedScan[]>()
    for (const q of queuedScans) {
      const list = bySession.get(q.sessionId) ?? []
      list.push(q)
      bySession.set(q.sessionId, list)
    }
    try {
      let total = 0
      for (const [sid, list] of bySession.entries()) {
        await uploadScans.mutateAsync({
          device_id: signedInDevice.id,
          event_id: signedInEvent.id,
          session_id: sid,
          scans: list.map((s) => ({
            badge_code: s.badgeCode,
            attendee_id: s.attendeeId,
            scanned_at: s.scannedAt,
          })),
        })
        total += list.length
      }
      setUploadedCount((c) => c + total)
      setQueuedScans([])
      toast.success(`Uploaded ${total} queued scans in batch`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Batch upload failed')
    }
  }

  const filteredCheckInRegs = useMemo(() => {
    const list = regs?.items ?? []
    if (!checkInQuery.trim()) return list.slice(0, 6)
    const q = checkInQuery.trim().toLowerCase()
    return list
      .filter((r) =>
        `${r.firstName} ${r.lastName} ${r.badgeCode} ${r.company}`.toLowerCase().includes(q),
      )
      .slice(0, 8)
  }, [regs, checkInQuery])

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
                  variant={queuedScans.length > 0 ? 'default' : 'secondary'}
                  className={
                    queuedScans.length > 0
                      ? 'bg-amber-600 text-white hover:bg-amber-600 text-[10px]'
                      : 'text-[10px]'
                  }
                >
                  {queuedScans.length} unsent
                </Badge>
              </div>

              {/* Offline toggle */}
              <div className="flex items-center justify-between rounded-md border border-neutral-200 bg-white px-2.5 py-1.5">
                <Label htmlFor="staff-offline" className="text-xs cursor-pointer">
                  Offline mode (queue scans)
                </Label>
                <Switch
                  id="staff-offline"
                  checked={offlineMode}
                  onCheckedChange={(nextOffline) => {
                    setOfflineMode(nextOffline)
                    if (!nextOffline && queuedScans.length > 0) {
                      void handleSyncQueue()
                    }
                  }}
                />
              </div>

              {queuedScans.length > 0 && !offlineMode && (
                <Button
                  size="xs"
                  variant="outline"
                  className="w-full"
                  onClick={() => void handleSyncQueue()}
                >
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                  Upload {queuedScans.length} queued scans now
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
                  disabled={!activeSession}
                  onClick={handleSimulatedCameraScan}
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
                  <Button type="submit" size="sm" variant="outline">
                    Add
                  </Button>
                </form>

                <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600 space-y-1">
                  <div>
                    Uploaded this shift: <strong className="text-neutral-900">{uploadedCount}</strong> ·
                    Queued on device: <strong className="text-neutral-900">{queuedScans.length}</strong>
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
                          onClick={async () => {
                            await regAction.mutateAsync({ registrationId: r.id, action: 'checkin' })
                            playScanConfirmationTone()
                            toast.success(`Checked in ${r.firstName} ${r.lastName}`)
                          }}
                        >
                          Check in
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          className="flex-1 text-xs"
                          onClick={async () => {
                            await regAction.mutateAsync({
                              registrationId: r.id,
                              action: 'print_badge',
                            })
                            toast.success(`Printed badge for ${r.firstName} ${r.lastName}`)
                          }}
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

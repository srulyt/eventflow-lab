import { Link, useParams } from 'react-router-dom'
import { Info, ScanLine, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PageHeader, StatCard, StatusPill } from '@/components/shared/Page'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { useEventDetail, useEventDevices, useUpdateDevice } from '@/api/hooks'
import { formatNumber } from '@/lib/format'
import { formatEventDateTimeFull } from '@/lib/time'
import { usePrototypeStore } from '@/prototype/store'
import { STICKY_HEAD, TABLE_SCROLL } from './tableStyles'

function syncStatus(lastSyncIso: string, nowIso: string) {
  const minutes = Math.floor((new Date(nowIso).getTime() - new Date(lastSyncIso).getTime()) / 60_000)
  if (minutes < 1) return { tone: 'success' as const, label: 'Just synced' }
  if (minutes < 60) return { tone: 'success' as const, label: `${minutes} min ago` }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return { tone: 'warning' as const, label: `${hours} h ago` }
  const days = Math.floor(hours / 24)
  return { tone: 'warning' as const, label: `${days} d ago` }
}

export function OrganizerSessionScanPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const clockIso = usePrototypeStore((s) => s.clockIso)
  const { data: eventData } = useEventDetail(eventId)
  const { data, isLoading, isError, error, refetch } = useEventDevices(eventId)
  const updateDevice = useUpdateDevice(eventId ?? '')

  const timeZone = eventData?.event.timeZone ?? 'America/Chicago'
  const hasSessionScan = eventData?.account.hasSessionScan ?? true

  const header = (
    <PageHeader
      eyebrow={eventData?.event.name}
      title="Session Scan"
      description="Manage Staff app devices and room assignments for door badge scanning."
      actions={
        <Button variant="outline" asChild>
          <Link to="/staff">
            <Smartphone />
            Open Staff app view
          </Link>
        </Button>
      }
    />
  )

  if (!hasSessionScan) {
    return (
      <div>
        {header}
        <EmptyState
          icon={<ScanLine />}
          title="Session Scan requires an Enterprise plan"
          description="Upgrade to EventFlow Enterprise to manage door-scanner devices and overnight session attendance reports."
        />
      </div>
    )
  }

  const devices = data?.devices ?? []
  const totalUnsent = devices.reduce((sum, d) => sum + d.unsentScans, 0)
  const devicesWithUnsent = devices.filter((d) => d.unsentScans > 0).length
  const versions = [...new Set(devices.map((d) => d.appVersion))]

  return (
    <div>
      {header}

      {/* Required overnight-processing banner (NO live occupancy anywhere) */}
      <div
        role="note"
        className="mb-6 flex items-start gap-4 rounded-xl border border-[#BFD3FB] bg-accent p-5"
      >
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Info className="size-5" aria-hidden="true" />
        </div>
        <div className="space-y-0.5">
          <h2 className="text-[0.9375rem] font-semibold text-accent-foreground">Overnight processing</h2>
          <p className="text-sm text-accent-foreground">
            Scan data appears in reports the next morning, after overnight processing.
          </p>
        </div>
      </div>

      {isLoading ? (
        <LoadingState rows={5} label="Loading Session Scan devices" />
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : devices.length === 0 ? (
        <EmptyState
          icon={<Smartphone />}
          title="No scanning devices paired"
          description="Devices sign in using an event staff code inside the EventFlow Staff app (v6.4)."
        />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Paired devices" value={formatNumber(devices.length)} icon={<Smartphone />} />
            <StatCard
              label="Unsent scans"
              value={formatNumber(totalUnsent)}
              tone={totalUnsent > 0 ? 'warning' : 'default'}
              hint={
                totalUnsent > 0
                  ? `Across ${devicesWithUnsent} ${devicesWithUnsent === 1 ? 'device' : 'devices'}`
                  : 'Every device is fully synced'
              }
            />
            <StatCard
              label="Rooms covered"
              value={formatNumber(new Set(devices.map((d) => d.assignedRoomId)).size)}
              icon={<ScanLine />}
            />
            <StatCard
              label="Staff app version"
              value={versions.map((v) => `v${v}`).join(', ')}
              hint={versions.length === 1 ? 'All devices on the same version' : 'Mixed versions in the field'}
            />
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <Table containerClassName={TABLE_SCROLL}>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={STICKY_HEAD}>Device</TableHead>
                  <TableHead className={STICKY_HEAD}>Staff member</TableHead>
                  <TableHead className={STICKY_HEAD}>Assigned room</TableHead>
                  <TableHead className={STICKY_HEAD}>App version</TableHead>
                  <TableHead className={STICKY_HEAD}>Last sync</TableHead>
                  <TableHead className={`${STICKY_HEAD} text-right`}>Unsent scans</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data!.devices.map((dev) => {
                  const sync = syncStatus(dev.lastSyncAt, clockIso)
                  return (
                    <TableRow key={dev.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                            <ScanLine className="size-4" aria-hidden="true" />
                          </span>
                          <span className="text-sm font-medium text-foreground">{dev.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">{dev.staffName}</div>
                        <div className="font-mono text-xs text-muted-foreground">{dev.staffCode}</div>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={dev.assignedRoomId}
                          onValueChange={async (rid) => {
                            try {
                              await updateDevice.mutateAsync({ deviceId: dev.id, assignedRoomId: rid })
                              toast.success(`Reassigned ${dev.name} room`)
                            } catch (err) {
                              toast.error(err instanceof Error ? err.message : 'Reassignment failed')
                            }
                          }}
                        >
                          <SelectTrigger size="sm" className="w-48" aria-label={`Assigned room for ${dev.name}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {data!.rooms.map((r) => (
                              <SelectItem key={r.id} value={r.id}>
                                {r.name} ({r.level})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <StatusPill tone="neutral" dot={false} className="font-mono">
                          v{dev.appVersion}
                        </StatusPill>
                      </TableCell>
                      <TableCell>
                        <StatusPill tone={sync.tone}>{sync.label}</StatusPill>
                        <div className="tabular mt-1 text-xs text-muted-foreground">
                          {formatEventDateTimeFull(dev.lastSyncAt, timeZone)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <StatusPill tone={dev.unsentScans > 0 ? 'warning' : 'success'} className="tabular">
                          {dev.unsentScans > 0 ? `${formatNumber(dev.unsentScans)} unsent` : 'All sent'}
                        </StatusPill>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  )
}

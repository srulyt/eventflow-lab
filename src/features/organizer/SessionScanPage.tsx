import { Link, useParams } from 'react-router-dom'
import { Info, ScanLine, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { useEventDetail, useEventDevices, useUpdateDevice } from '@/api/hooks'
import { formatEventDateTimeFull } from '@/lib/time'

export function OrganizerSessionScanPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { data: eventData } = useEventDetail(eventId)
  const { data, isLoading, isError, error, refetch } = useEventDevices(eventId)
  const updateDevice = useUpdateDevice(eventId ?? '')

  const timeZone = eventData?.event.timeZone ?? 'America/Chicago'
  const hasSessionScan = eventData?.account.hasSessionScan ?? true

  if (!hasSessionScan) {
    return (
      <EmptyState
        icon={<ScanLine className="h-9 w-9 text-neutral-400" />}
        title="Session Scan requires an Enterprise plan"
        description="Upgrade to EventFlow Enterprise to manage door-scanner devices and overnight session attendance reports."
      />
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-950">Session Scan</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Manage Staff app devices and room assignments for door badge scanning.
          </p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link to="/staff">
            <Smartphone className="h-4 w-4 mr-1.5" />
            Open Staff app view
          </Link>
        </Button>
      </div>

      {/* Required overnight-processing banner (NO live occupancy anywhere) */}
      <Alert className="border-blue-200 bg-blue-50/70 text-blue-950">
        <Info className="h-4 w-4 text-[#2563EB]" />
        <AlertTitle className="text-sm font-semibold">Overnight processing</AlertTitle>
        <AlertDescription className="text-xs text-blue-900">
          Scan data appears in reports the next morning, after overnight processing.
        </AlertDescription>
      </Alert>

      {isLoading ? (
        <LoadingState rows={5} label="Loading Session Scan devices" />
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : (data?.devices ?? []).length === 0 ? (
        <EmptyState
          icon={<Smartphone className="h-8 w-8 text-neutral-400" />}
          title="No scanning devices paired"
          description="Devices sign in using an event staff code inside the EventFlow Staff app (v6.4)."
        />
      ) : (
        <div className="rounded-lg border border-neutral-200 overflow-hidden">
          <Table>
            <TableHeader className="bg-neutral-50">
              <TableRow>
                <TableHead>Device</TableHead>
                <TableHead>Staff member</TableHead>
                <TableHead>Staff code</TableHead>
                <TableHead>Assigned room</TableHead>
                <TableHead>App version</TableHead>
                <TableHead>Last sync</TableHead>
                <TableHead className="text-right">Unsent scans</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data!.devices.map((dev) => (
                <TableRow key={dev.id}>
                  <TableCell className="font-medium text-neutral-900">{dev.name}</TableCell>
                  <TableCell className="text-sm">{dev.staffName}</TableCell>
                  <TableCell className="font-mono text-xs text-neutral-600">
                    {dev.staffCode}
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
                      <SelectTrigger className="w-44 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {data!.rooms.map((r) => (
                          <SelectItem key={r.id} value={r.id} className="text-xs">
                            {r.name} ({r.level})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-xs">
                      v{dev.appVersion}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-neutral-600 whitespace-nowrap">
                    {formatEventDateTimeFull(dev.lastSyncAt, timeZone)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-sm font-medium">
                    {dev.unsentScans}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

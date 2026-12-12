import { AlertTriangle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import type { PortalSessionDto } from '@/api/types'
import { findOverlappingSessionIds } from './overlapUtils'

export function AgendaOverlapBanner({
  sessions,
  dayLabel,
}: {
  sessions: PortalSessionDto[]
  dayLabel: string
}) {
  const conflicts = findOverlappingSessionIds(sessions)
  if (conflicts.size === 0) return null

  return (
    <Alert className="border-amber-300 bg-amber-50 text-amber-950">
      <AlertTriangle className="h-4 w-4 text-amber-600" />
      <AlertTitle className="flex items-center gap-2 text-sm font-semibold">
        <span>Overlapping sessions on {dayLabel}</span>
        <Badge
          variant="outline"
          className="border-violet-300 bg-violet-100 text-[10px] font-medium text-violet-800"
        >
          Idea: Variant A
        </Badge>
      </AlertTitle>
      <AlertDescription className="text-xs text-amber-900">
        {conflicts.size} starred sessions overlap in time on this day. Consider unstarring one from each clashing slot before exporting your calendar.
      </AlertDescription>
    </Alert>
  )
}

export function AgendaOverlapCardBadge({ conflictingTitles }: { conflictingTitles?: string[] }) {
  if (!conflictingTitles || conflictingTitles.length === 0) return null
  return (
    <Badge
      variant="outline"
      className="border-amber-300 bg-amber-50 text-amber-900 text-xs font-medium gap-1"
      title={`Overlaps with: ${conflictingTitles.join(', ')}`}
    >
      <AlertTriangle className="h-3 w-3 text-amber-600" />
      Overlaps with {conflictingTitles.length === 1 ? conflictingTitles[0] : `${conflictingTitles.length} sessions`}
    </Badge>
  )
}

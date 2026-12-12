import { isSessionOverlap } from '@/lib/time'
import type { PortalSessionDto } from '@/api/types'

export function findOverlappingSessionIds(sessions: PortalSessionDto[]): Map<string, string[]> {
  const conflicts = new Map<string, string[]>()
  for (let i = 0; i < sessions.length; i++) {
    for (let j = i + 1; j < sessions.length; j++) {
      const a = sessions[i]
      const b = sessions[j]
      if (isSessionOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) {
        conflicts.set(a.id, [...(conflicts.get(a.id) ?? []), b.title])
        conflicts.set(b.id, [...(conflicts.get(b.id) ?? []), a.title])
      }
    }
  }
  return conflicts
}

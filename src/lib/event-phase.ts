import type { EventRecord } from '@/api/types'
import type { PillTone } from '@/components/shared/Page'
import { localToUtcIso } from './time'

export interface EventPhase {
  phase: 'draft' | 'upcoming' | 'live' | 'completed'
  label: string
  detail: string
  tone: PillTone
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Derives the event's phase from the demo clock so badges follow the Demo Panel time. */
export function getEventPhase(event: EventRecord, nowIso: string): EventPhase {
  if (event.status === 'draft') {
    return { phase: 'draft', label: 'Draft', detail: 'Not yet on sale', tone: 'neutral' }
  }
  const now = new Date(nowIso).getTime()
  const start = new Date(localToUtcIso(event.startDate, '00:00', event.timeZone)).getTime()
  const end = new Date(localToUtcIso(event.endDate, '23:59', event.timeZone)).getTime()

  if (now < start) {
    const days = Math.ceil((start - now) / DAY_MS)
    return {
      phase: 'upcoming',
      label: 'Upcoming',
      detail: days === 1 ? 'Starts tomorrow' : `${days} days to go`,
      tone: 'info',
    }
  }
  if (now <= end) {
    const totalDays = Math.max(1, Math.round((end - start) / DAY_MS))
    const day = Math.min(totalDays, Math.floor((now - start) / DAY_MS) + 1)
    return {
      phase: 'live',
      label: 'Live',
      detail: totalDays > 1 ? `Day ${day} of ${totalDays}` : 'Happening today',
      tone: 'success',
    }
  }
  return { phase: 'completed', label: 'Completed', detail: 'Event has ended', tone: 'neutral' }
}

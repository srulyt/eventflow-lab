import { localToUtcIso } from '@/lib/time'

export const DEFAULT_CLOCK_ISO = localToUtcIso('2027-03-02', '09:00', 'America/Chicago')

type ClockListener = (iso: string) => void

let currentNowIso = DEFAULT_CLOCK_ISO
const listeners = new Set<ClockListener>()

/**
 * Single source of truth for "now" across both UI and mock handlers.
 * Nothing else in the app should call Date.now() or new Date() for current time.
 */
export function getDemoNowIso(): string {
  return currentNowIso
}

export function getDemoNowMs(): number {
  return new Date(currentNowIso).getTime()
}

export function getDemoNowDate(): Date {
  return new Date(currentNowIso)
}

export function setDemoNowIso(iso: string): void {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return
  currentNowIso = parsed.toISOString()
  for (const listener of listeners) {
    listener(currentNowIso)
  }
}

export function advanceDemoClockMinutes(minutes: number): string {
  const next = new Date(getDemoNowMs() + minutes * 60_000).toISOString()
  setDemoNowIso(next)
  return next
}

export function resetDemoClock(): string {
  setDemoNowIso(DEFAULT_CLOCK_ISO)
  return DEFAULT_CLOCK_ISO
}

export function subscribeDemoClock(listener: ClockListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const CLOCK_PRESETS = [
  {
    id: 'agenda-open',
    label: 'Agenda planning opens (15 Feb 2027, 09:30 CT)',
    iso: localToUtcIso('2027-02-15', '09:30', 'America/Chicago'),
  },
  {
    id: 'two-weeks-out',
    label: 'Two weeks before DataOps (2 Mar 2027, 09:00 CT)',
    iso: DEFAULT_CLOCK_ISO,
  },
  {
    id: 'event-day-2',
    label: 'DataOps Day 2 morning (17 Mar 2027, 10:10 CT)',
    iso: localToUtcIso('2027-03-17', '10:10', 'America/Chicago'),
  },
  {
    id: 'event-day-2-batch',
    label: 'DataOps Day 2 11:05 CT (after 11:00 alert batch)',
    iso: localToUtcIso('2027-03-17', '11:05', 'America/Chicago'),
  },
  {
    id: 'morning-after',
    label: 'Morning after DataOps (19 Mar 2027, 08:00 CT)',
    iso: localToUtcIso('2027-03-19', '08:00', 'America/Chicago'),
  },
  {
    id: 'riverbend-eve',
    label: 'Night before Riverbend Annual Meeting (21 Apr 2027, 23:00 CT)',
    iso: localToUtcIso('2027-04-21', '23:00', 'America/Chicago'),
  },
] as const

import { TZDate } from '@date-fns/tz'
import { format, addMinutes } from 'date-fns'

/**
 * Convert a local wall-clock date/time in an IANA time zone (e.g. '2027-03-16', '10:30', 'America/Chicago')
 * into a UTC ISO-8601 string.
 */
export function localToUtcIso(dateStr: string, timeStr: string, timeZone: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const [hour, minute] = timeStr.split(':').map(Number)
  const zoned = new TZDate(year, month - 1, day, hour, minute, 0, 0, timeZone)
  return new Date(zoned.getTime()).toISOString()
}

export function addMinutesUtc(iso: string, minutes: number): string {
  return addMinutes(new Date(iso), minutes).toISOString()
}

export function toZoned(iso: string, timeZone: string): TZDate {
  return new TZDate(new Date(iso).getTime(), timeZone)
}

export function tzShortLabel(timeZone: string): string {
  if (timeZone === 'America/Chicago') return 'CT'
  if (timeZone === 'America/New_York') return 'ET'
  if (timeZone === 'America/Denver') return 'MT'
  if (timeZone === 'America/Los_Angeles') return 'PT'
  return timeZone
}

export function formatEventTime(iso: string, timeZone: string): string {
  return format(toZoned(iso, timeZone), 'HH:mm')
}

export function formatEventTimeRange(startIso: string, endIso: string, timeZone: string): string {
  return `${formatEventTime(startIso, timeZone)} – ${formatEventTime(endIso, timeZone)}`
}

export function formatEventDayKey(iso: string, timeZone: string): string {
  return format(toZoned(iso, timeZone), 'yyyy-MM-dd')
}

export function formatEventDayLong(iso: string, timeZone: string): string {
  return format(toZoned(iso, timeZone), 'EEEE d MMMM')
}

export function formatEventDayShort(iso: string, timeZone: string): string {
  return format(toZoned(iso, timeZone), 'EEE d MMM')
}

export function formatEventDateTimeFull(iso: string, timeZone: string): string {
  return `${format(toZoned(iso, timeZone), 'EEE d MMM yyyy, HH:mm')} ${tzShortLabel(timeZone)}`
}

export function formatSessionWhen(startIso: string, endIso: string, timeZone: string): string {
  const day = format(toZoned(startIso, timeZone), 'EEEE d MMMM')
  const range = formatEventTimeRange(startIso, endIso, timeZone)
  return `${day}, ${range} (${tzShortLabel(timeZone)})`
}

export function formatDateRange(startDate: string, endDate: string): string {
  const [sy, sm, sd] = startDate.split('-').map(Number)
  const [ey, em, ed] = endDate.split('-').map(Number)
  const s = new Date(Date.UTC(sy, sm - 1, sd, 12))
  const e = new Date(Date.UTC(ey, em - 1, ed, 12))
  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]
  if (startDate === endDate) {
    return `${sd} ${monthNames[sm - 1]} ${sy}`
  }
  if (sy === ey && sm === em) {
    return `${sd}–${ed} ${monthNames[sm - 1]}`
  }
  return `${sd} ${monthNames[s.getUTCMonth()]} – ${ed} ${monthNames[e.getUTCMonth()]}`
}

/**
 * Floor a UTC ISO timestamp to the nearest 15-minute boundary (for Interest refresh ticks).
 */
export function floorTo15MinUtc(iso: string): string {
  const ms = new Date(iso).getTime()
  const bucketMs = 15 * 60 * 1000
  return new Date(Math.floor(ms / bucketMs) * bucketMs).toISOString()
}

export function minutesSince15MinTick(iso: string): number {
  const nowMs = new Date(iso).getTime()
  const tickMs = new Date(floorTo15MinUtc(iso)).getTime()
  return Math.max(0, Math.floor((nowMs - tickMs) / 60000))
}

/**
 * Next top-of-the-hour (:00:00.000) strictly after or equal to the next hour boundary from `iso`.
 * E.g. 10:05 -> 11:00; 10:00:00 -> 11:00.
 */
export function nextTopOfHourUtc(iso: string): string {
  const d = new Date(iso)
  d.setUTCMinutes(0, 0, 0)
  d.setUTCHours(d.getUTCHours() + 1)
  return d.toISOString()
}

/**
 * First 02:00 UTC nightly processing run strictly after `sessionEndIso`.
 */
export function nextNightlyRun0200Utc(sessionEndIso: string): string {
  const end = new Date(sessionEndIso)
  const run = new Date(
    Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate(), 2, 0, 0, 0),
  )
  if (run.getTime() <= end.getTime()) {
    run.setUTCDate(run.getUTCDate() + 1)
  }
  return run.toISOString()
}

export function isSessionOverlap(
  aStartIso: string,
  aEndIso: string,
  bStartIso: string,
  bEndIso: string,
): boolean {
  const aStart = new Date(aStartIso).getTime()
  const aEnd = new Date(aEndIso).getTime()
  const bStart = new Date(bStartIso).getTime()
  const bEnd = new Date(bEndIso).getTime()
  return aStart < bEnd && bStart < aEnd
}

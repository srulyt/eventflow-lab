import { triggerFileDownload } from './format'

export interface IcsEventInput {
  uid: string
  title: string
  description?: string
  location?: string
  startUtcIso: string
  endUtcIso: string
  reminderMinutesBefore?: number
}

function formatIcsUtc(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
    d.getUTCHours(),
  )}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

export function buildIcsCalendar(
  calendarName: string,
  events: IcsEventInput[],
  stampUtcIso: string,
): string {
  const dtStamp = formatIcsUtc(stampUtcIso)
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EventFlow//Attendee Portal//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
  ]

  for (const ev of events) {
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${escapeIcsText(ev.uid)}@eventflow.example.com`)
    lines.push(`DTSTAMP:${dtStamp}`)
    lines.push(`DTSTART:${formatIcsUtc(ev.startUtcIso)}`)
    lines.push(`DTEND:${formatIcsUtc(ev.endUtcIso)}`)
    lines.push(`SUMMARY:${escapeIcsText(ev.title)}`)
    if (ev.location) {
      lines.push(`LOCATION:${escapeIcsText(ev.location)}`)
    }
    if (ev.description) {
      lines.push(`DESCRIPTION:${escapeIcsText(ev.description)}`)
    }
    if (ev.reminderMinutesBefore && ev.reminderMinutesBefore > 0) {
      lines.push('BEGIN:VALARM')
      lines.push('ACTION:DISPLAY')
      lines.push(`DESCRIPTION:Reminder: ${escapeIcsText(ev.title)}`)
      lines.push(`TRIGGER:-PT${ev.reminderMinutesBefore}M`)
      lines.push('END:VALARM')
    }
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')
  return `${lines.join('\r\n')}\r\n`
}

export function downloadIcs(
  calendarName: string,
  events: IcsEventInput[],
  filename: string,
  stampUtcIso: string,
): void {
  const ics = buildIcsCalendar(calendarName, events, stampUtcIso)
  triggerFileDownload(ics, filename, 'text/calendar;charset=utf-8;')
}

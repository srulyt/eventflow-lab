import {
  floorTo15MinUtc,
  formatEventTimeRange,
  formatEventDayLong,
  nextNightlyRun0200Utc,
  nextTopOfHourUtc,
  tzShortLabel,
} from '@/lib/time'
import type {
  EventRecord,
  MockDatabase,
  OutboxMessageRecord,
  PendingChangeAlertRecord,
  SessionRecord,
  StarRecord,
} from './schema'
import { DATAOPS_EVENT_ID } from '@/mocks/seed/dataops2027'
import { RIVERBEND_ACCOUNT_ID } from '@/mocks/seed/riverbend'

/**
 * Determine if an event's session catalog is currently visible to attendees.
 */
export function isCatalogPublishedAt(event: EventRecord, nowIso: string): boolean {
  if (event.catalogStatus === 'draft') return false
  if (!event.catalogPublishedAt) return event.catalogStatus === 'published'
  return new Date(nowIso).getTime() >= new Date(event.catalogPublishedAt).getTime()
}

/**
 * Compute current Interest count for a session at `nowIso`.
 * - Evaluated at the 15-minute floor tick (`as_of`).
 * - Always 0 before catalogPublishedAt (or while catalog is Draft).
 * - Smooth, monotonically non-decreasing ramp from catalogPublishedAt to session.startTime
 *   (~60% at halfway / two weeks before DataOps).
 * - Interactive star/unstar deltas added in the prototype apply on top.
 */
export function computeSessionInterest(
  db: MockDatabase,
  session: SessionRecord,
  nowIso: string,
  starCounts?: ReadonlyMap<string, number>,
): { stars: number; as_of: string } {
  const event = db.events[session.eventId]
  const asOf = floorTo15MinUtc(nowIso)

  if (!event || !isCatalogPublishedAt(event, asOf)) {
    return { stars: 0, as_of: asOf }
  }
  if (event.id === DATAOPS_EVENT_ID || event.accountId === RIVERBEND_ACCOUNT_ID) {
    return { stars: (starCounts ?? countVisibleStars(db, nowIso)).get(session.id) ?? 0, as_of: asOf }
  }

  const publishMs = event.catalogPublishedAt
    ? new Date(event.catalogPublishedAt).getTime()
    : new Date(session.startTime).getTime() - 28 * 86400_000
  const startMs = Date.parse(session.id === 'EV-26258-S043' ? '2026-10-14T04:45:00.000Z' : session.startTime)
  const asOfMs = new Date(asOf).getTime()

  let baseline = 0
  if (asOfMs >= startMs || startMs <= publishMs) {
    baseline = session.finalInterestTarget
  } else if (asOfMs > publishMs) {
    const progress = Math.min(1, Math.max(0, (asOfMs - publishMs) / (startMs - publishMs)))
    // Concave ramp: at progress = 0.5 (2 weeks out), 0.5^0.73 ≈ 0.603 (~60% of final count!)
    const factor = Math.pow(progress, 0.73)
    baseline = Math.floor(session.finalInterestTarget * factor)
  }

  const delta = (db.interestDeltas[session.id] ?? []).reduce(
    (total, update) => total + (update.at <= asOf ? update.change : 0), 0,
  )
  const stars = Math.max(0, baseline + delta)
  return { stars, as_of: asOf }
}

function eligibleAttendees(db: MockDatabase, eventId: string, at: string) {
  return Object.values(db.registrations).filter((attendee) => attendee.eventId === eventId &&
    attendee.registeredAt <= at && attendee.status !== 'cancelled' && attendee.status !== 'refunded')
}

export function countVisibleStars(db: MockDatabase, nowIso: string) {
  const counts = new Map<string, number>()
  const asOf = floorTo15MinUtc(nowIso)
  for (const star of Object.values(db.stars)) {
    const attendee = db.registrations[star.attendeeId]
    if (isStarActiveAt(star, asOf) && attendee && attendee.registeredAt <= asOf &&
        attendee.status !== 'cancelled' && attendee.status !== 'refunded') {
      counts.set(star.sessionId, (counts.get(star.sessionId) ?? 0) + 1)
    }
  }
  return counts
}

export function isStarActiveAt(star: StarRecord, at: string): boolean {
  return star.createdAt <= at && (!star.removedAt || star.removedAt > at)
}

export function recordInterestChange(db: MockDatabase, sessionId: string, at: string, change: 1 | -1) {
  (db.interestDeltas[sessionId] ??= []).push({ at, change })
}

/**
 * Reservations close exactly 1 hour before session start.
 */
export function areReservationsClosed(session: SessionRecord, nowIso: string): boolean {
  const closeMs = new Date(session.startTime).getTime() - 60 * 60 * 1000
  return new Date(nowIso).getTime() >= closeMs
}

/**
 * Queue or coalesce a change alert when an organizer modifies a session's time or room.
 * Editing title, abstract, speakers, etc. MUST NOT call this.
 */
export function queueSessionChangeAlert(
  db: MockDatabase,
  prev: SessionRecord,
  next: SessionRecord,
  nowIso: string,
): PendingChangeAlertRecord | null {
  const timeChanged = prev.startTime !== next.startTime || prev.endTime !== next.endTime
  const roomChanged = prev.roomId !== next.roomId || prev.roomName !== next.roomName
  if (!timeChanged && !roomChanged) return null

  const existing = Object.values(db.pendingChangeAlerts).find(
    (p) => p.sessionId === next.id && new Date(p.flushAt).getTime() > new Date(nowIso).getTime(),
  )

  if (existing) {
    existing.sessionTitle = next.title
    existing.latestStartTime = next.startTime
    existing.latestEndTime = next.endTime
    existing.latestRoomName = next.roomName
    existing.changeCount += 1
    return existing
  }

  const id = `pca-${next.id}-${new Date(nowIso).getTime()}`
  const pending: PendingChangeAlertRecord = {
    id,
    eventId: next.eventId,
    sessionId: next.id,
    sessionTitle: next.title,
    firstQueuedAt: nowIso,
    flushAt: nextTopOfHourUtc(nowIso),
    previousStartTime: prev.startTime,
    previousEndTime: prev.endTime,
    previousRoomName: prev.roomName,
    latestStartTime: next.startTime,
    latestEndTime: next.endTime,
    latestRoomName: next.roomName,
    changeCount: 1,
  }
  db.pendingChangeAlerts[id] = pending
  return pending
}

/**
 * Flush all time-based jobs due at or before `nowIso`:
 * 1. Hourly batched change alerts -> Outbox (email + web_push)
 * 2. Scheduled announcements -> sent + Outbox
 * 3. 15-minute session reminders for starred sessions -> Outbox
 */
export function flushTimeBasedJobs(db: MockDatabase, nowIso: string): boolean {
  const nowMs = new Date(nowIso).getTime()
  let mutated = false

  // 1. Hourly change-alert batches
  for (const pending of Object.values(db.pendingChangeAlerts)) {
    if (new Date(pending.flushAt).getTime() <= nowMs) {
      const event = db.events[pending.eventId]
      const session = db.sessions[pending.sessionId]
      if (event && session) {
        const starred = new Set(Object.values(db.stars).filter((s) =>
          s.sessionId === session.id && isStarActiveAt(s, pending.flushAt)).map((star) => star.attendeeId))
        const recipients = eligibleAttendees(db, event.id, pending.flushAt).filter((attendee) => starred.has(attendee.id))
        const recipientCount = recipients.length

        const whenStr = `${formatEventDayLong(pending.latestStartTime, event.timeZone)}, ${formatEventTimeRange(
          pending.latestStartTime,
          pending.latestEndTime,
          event.timeZone,
        )} (${tzShortLabel(event.timeZone)})`

        const changes: string[] = []
        if (pending.previousRoomName !== pending.latestRoomName) {
          changes.push(`Room moved from ${pending.previousRoomName} to ${pending.latestRoomName}`)
        }
        if (
          pending.previousStartTime !== pending.latestStartTime ||
          pending.previousEndTime !== pending.latestEndTime
        ) {
          changes.push(`Time updated to ${whenStr}`)
        }
        const changeSummary = changes.join('. ') || `Updated schedule: ${whenStr}, ${pending.latestRoomName}`

        const subject = `Session change: ${pending.sessionTitle}`
        const body = `A session on your agenda has been updated.\n\n${pending.sessionTitle}\n${changeSummary}.\nCurrent details: ${whenStr} · ${pending.latestRoomName}.${
          pending.changeCount > 1
            ? `\n(${pending.changeCount} updates combined into this hourly alert.)`
            : ''
        }`

        const emailId = `out-chg-email-${pending.id}`
        const emailMsg: OutboxMessageRecord = {
          id: emailId,
          eventId: event.id,
          eventName: event.name,
          category: 'change_alert',
          channel: 'email',
          sentAt: pending.flushAt,
          recipientCount,
          recipientSummary:
            recipientCount === 0
              ? '0 attendees starred this session'
              : `${recipientCount} ${recipientCount === 1 ? 'attendee' : 'attendees'} who starred this session`,
          subject,
          body,
          includesAttendeeIds: recipients.map((attendee) => attendee.id),
        }
        db.outbox[emailId] = emailMsg

        const pushRecipients = recipients.filter((attendee) => attendee.webPushOptIn)
        const pushCount = pushRecipients.length
        if (pushCount > 0) {
          const pushId = `out-chg-push-${pending.id}`
          db.outbox[pushId] = {
            id: pushId,
            eventId: event.id,
            eventName: event.name,
            category: 'change_alert',
            channel: 'web_push',
            sentAt: pending.flushAt,
            recipientCount: pushCount,
            recipientSummary: `${pushCount} push-enabled ${pushCount === 1 ? 'attendee' : 'attendees'} who starred this session`,
            subject,
            body: `${pending.sessionTitle}: ${changeSummary}.`,
            includesAttendeeIds: pushRecipients.map((attendee) => attendee.id),
          }
        }
      }
      delete db.pendingChangeAlerts[pending.id]
      mutated = true
    }
  }

  // 2. Scheduled announcements
  for (const ann of Object.values(db.announcements)) {
    if (ann.status === 'scheduled' && ann.scheduledFor && new Date(ann.scheduledFor).getTime() <= nowMs) {
      ann.status = 'sent'
      ann.sentAt = ann.scheduledFor
      const event = db.events[ann.eventId]
      if (event) {
        const recipients = eligibleAttendees(db, event.id, ann.sentAt).filter((attendee) =>
          ann.audience === 'everyone' || attendee.ticketTypeId === ann.audience)
        ann.recipientCount = recipients.length
        for (const ch of ann.channels) {
          const outId = `out-ann-${ann.id}-${ch}`
          const delivered = ch === 'web_push' ? recipients.filter((attendee) => attendee.webPushOptIn) : recipients
          const count = delivered.length
          db.outbox[outId] = {
            id: outId,
            eventId: event.id,
            eventName: event.name,
            category: 'announcement',
            channel: ch,
            sentAt: ann.sentAt,
            recipientCount: count,
            recipientSummary: `${ann.audienceLabel} (${count})`,
            subject: ann.subject,
            body: ann.body,
            includesAttendeeIds: delivered.map((attendee) => attendee.id),
          }
        }
      }
      mutated = true
    }
  }

  // 3. 15-minute reminders for starred sessions with reminders on
  for (const star of Object.values(db.stars)) {
    if (!star.reminderEnabled) continue
    const attendee = db.registrations[star.attendeeId]
    if (!attendee || !attendee.remindersEnabled || attendee.status === 'cancelled' || attendee.status === 'refunded') continue
    const session = db.sessions[star.sessionId]
    if (!session) continue
    const event = db.events[session.eventId]
    if (!event) continue

    const reminderTimeMs = new Date(session.startTime).getTime() - 15 * 60 * 1000
    const key = `rem-${star.attendeeId}-${session.id}`
    if (nowMs >= reminderTimeMs && isStarActiveAt(star, new Date(reminderTimeMs).toISOString()) &&
        Date.parse(attendee.registeredAt) <= reminderTimeMs && !db.firedReminderKeys[key]) {
      db.firedReminderKeys[key] = true
      const reminderIso = new Date(reminderTimeMs).toISOString()
      const channel = attendee.webPushOptIn ? 'web_push' : 'email'
      const outId = `out-${key}`
      db.outbox[outId] = {
        id: outId,
        eventId: event.id,
        eventName: event.name,
        category: 'reminder',
        channel,
        sentAt: reminderIso,
        recipientCount: 1,
        recipientSummary: `${attendee.firstName} ${attendee.lastName} (${attendee.email})`,
        subject: `Starting in 15 min: ${session.title}`,
        body: `${session.title} starts at ${formatEventTimeRange(
          session.startTime,
          session.endTime,
          event.timeZone,
        )} (${tzShortLabel(event.timeZone)}) in ${session.roomName} (${session.roomLevel}).`,
        includesAttendeeIds: [attendee.id],
        dedupeKey: key,
      }
      mutated = true
    }
  }

  return mutated
}

/**
 * Compute Session Scan attendance for a completed session.
 * Returns null until the nightly 02:00 UTC processing run AFTER the session ends!
 * Utilization is NOT capped (values >100% are returned as-is).
 */
export function computeSessionAttendance(
  db: MockDatabase,
  session: SessionRecord,
  nowIso: string,
): {
  session_id: string
  room_capacity: number | null
  scanned_attendance: number
  utilization_pct: number | null
  as_of: string
} | null {
  const nightlyRunIso = nextNightlyRun0200Utc(session.endTime)
  if (new Date(nowIso).getTime() < new Date(nightlyRunIso).getTime()) {
    return null
  }

  // Deduplicate uploaded device scans for this session processed by any 02:00 UTC run <= now
  const uniqueScannedAttendees = new Set<string>()
  let asOf = nightlyRunIso
  for (const scan of Object.values(db.scans)) {
    if (scan.sessionId !== session.id) continue
    if (!scan.uploadedAt) continue
    const scanNightlyIso = nextNightlyRun0200Utc(scan.uploadedAt)
    if (new Date(scanNightlyIso).getTime() <= new Date(nowIso).getTime()) {
      uniqueScannedAttendees.add(scan.attendeeId)
      if (scanNightlyIso > asOf) asOf = scanNightlyIso
    }
  }

  const scannedAttendance = session.seededScannedAttendance + uniqueScannedAttendees.size
  const utilizationPct =
    session.roomCapacity && session.roomCapacity > 0
      ? Math.round((scannedAttendance / session.roomCapacity) * 100)
      : null

  return {
    session_id: session.id,
    room_capacity: session.roomCapacity,
    scanned_attendance: scannedAttendance,
    utilization_pct: utilizationPct,
    as_of: asOf,
  }
}

/**
 * Registrations visible as of `nowIso` (drives registrations-over-time & KPI counts as clock moves).
 */
export function isRegistrationVisibleAt(registeredAtIso: string, nowIso: string): boolean {
  return new Date(registeredAtIso).getTime() <= new Date(nowIso).getTime()
}

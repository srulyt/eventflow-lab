import { http, HttpResponse } from 'msw'
import { exportDbJson, getDb, importDbJson, persistDb, resetDb } from '@/mocks/db'
import { SCENARIOS, type ScenarioId } from '@/mocks/scenarios'
import {
  areReservationsClosed,
  computeSessionAttendance,
  computeSessionInterest,
  countVisibleStars,
  flushTimeBasedJobs,
  isCatalogPublishedAt,
  isRegistrationVisibleAt,
  isStarActiveAt,
  queueSessionChangeAlert,
  recordInterestChange,
} from '@/mocks/db/rules'
import { ensureLazyCatalogGenerated } from '@/mocks/seed/portfolio'
import { applyNetworkSimulation } from '@/mocks/network'
import { checkoutPrice, ticketsAsOf } from '@/mocks/db/checkout'
import { demoEmail, demoPhone } from '@/lib/demo-contact'
import { getDemoNowIso } from '@/prototype/clock'
import { ideaHandlers } from '@/ideas/handlers'
import { formatEventDayKey, isSessionOverlap } from '@/lib/time'
import type {
  AnnouncementRecord,
  ApiKeyRecord,
  EventRecord,
  OutboxChannel,
  RegistrationRecord,
  ReservationRecord,
  SessionFormat,
  SessionLevel,
  SessionRecord,
  Speaker,
  WaitlistEntryRecord,
  WebhookRecord,
} from '@/mocks/db/schema'

function api(path: string): string {
  return `*/api/v2${path}`
}

function apiError(status: number, error: string, message: string) {
  return HttpResponse.json({ error, message }, { status })
}

function eventAsOf(event: EventRecord, nowIso: string): EventRecord {
  const day = formatEventDayKey(nowIso, event.timeZone)
  return {
    ...event,
    status: event.status === 'draft' ? 'draft' : day > event.endDate ? 'completed' : day >= event.startDate ? 'live' : 'upcoming',
    catalogStatus: isCatalogPublishedAt(event, nowIso) ? 'published' : event.catalogStatus === 'draft' ? 'draft' : 'scheduled',
  }
}

async function getReadyDb(bypassFailure = false) {
  const err = await applyNetworkSimulation(bypassFailure)
  if (err) return { err, db: null as never, nowIso: '' }
  const db = await getDb()
  const nowIso = getDemoNowIso()
  const flushed = flushTimeBasedJobs(db, nowIso)
  if (flushed) {
    await persistDb(db)
  }
  return { err: null, db, nowIso }
}

const coreHandlers = [
  // ---- ACCOUNTS & EVENTS ----
  http.get(api('/accounts'), async () => {
    const { err, db } = await getReadyDb()
    if (err) return err
    return HttpResponse.json(Object.values(db.accounts))
  }),

  http.get(api('/accounts/:accountId'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const account = db.accounts[String(params.accountId)]
    if (!account) {
      return HttpResponse.json({ error: 'not_found', message: 'Account not found' }, { status: 404 })
    }
    const events = Object.values(db.events)
      .filter((e) => e.accountId === account.id)
      .map((e) => {
        const regCount =
          e.lazyCatalog && !e.catalogGenerated
            ? (e.summaryRegistrationCount ?? 0)
            : Object.values(db.registrations).filter(
                (r) =>
                  r.eventId === e.id &&
                  r.status !== 'cancelled' &&
                  isRegistrationVisibleAt(r.registeredAt, nowIso),
              ).length
        return { ...eventAsOf(e, nowIso), registrationCount: regCount }
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate))

    return HttpResponse.json({ account, events })
  }),

  http.get(api('/events/:eventId'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const eventId = String(params.eventId)
    // Match by id or slug
    const event =
      db.events[eventId] ?? Object.values(db.events).find((e) => e.slug === eventId)
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    if (ensureLazyCatalogGenerated(db, event.id)) {
      await persistDb(db)
    }
    const account = db.accounts[event.accountId]
    const rooms = Object.values(db.rooms).filter((r) => r.eventId === event.id)
    const catalogVisible = isCatalogPublishedAt(event, nowIso)
    return HttpResponse.json({ event: eventAsOf(event, nowIso), account, rooms, catalogVisible })
  }),

  http.patch(api('/events/:eventId'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    const patch = (await request.json()) as Partial<typeof event>
    if (patch.name !== undefined) event.name = patch.name
    if (patch.city !== undefined) event.city = patch.city
    if (patch.venueName !== undefined) event.venueName = patch.venueName
    if (patch.timeZone !== undefined) event.timeZone = patch.timeZone
    if (patch.emailSenderName !== undefined) event.emailSenderName = patch.emailSenderName
    if (patch.brandingAccentColor !== undefined) event.brandingAccentColor = patch.brandingAccentColor
    if (patch.brandingLogoText !== undefined) event.brandingLogoText = patch.brandingLogoText
    if (patch.catalogStatus !== undefined) {
      event.catalogStatus = patch.catalogStatus
      if (patch.catalogStatus === 'published' && !event.catalogPublishedAt) {
        event.catalogPublishedAt = nowIso
      }
      if (patch.catalogStatus === 'published' && patch.catalogPublishedAt === undefined) {
        event.catalogPublishedAt = nowIso
      }
    }
    if (patch.catalogPublishedAt !== undefined) {
      event.catalogPublishedAt = patch.catalogPublishedAt
    }
    await persistDb(db)
    return HttpResponse.json(event)
  }),

  // ---- OVERVIEW ----
  http.get(api('/events/:eventId/overview'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    if (ensureLazyCatalogGenerated(db, event.id)) {
      await persistDb(db)
    }

    const visibleRegs = Object.values(db.registrations).filter(
      (r) =>
        r.eventId === event.id &&
        r.status !== 'cancelled' &&
        isRegistrationVisibleAt(r.registeredAt, nowIso),
    )

    const grossRevenueCents = visibleRegs.reduce((sum, r) => sum + r.amountPaidCents, 0)
    const checkedInCount = visibleRegs.filter(
      (r) => r.checkedInAt && isRegistrationVisibleAt(r.checkedInAt, nowIso),
    ).length

    const nowDate = new Date(nowIso)
    const eventStart = new Date(`${event.startDate}T12:00:00Z`)
    const daysToEvent = Math.max(
      0,
      Math.ceil((eventStart.getTime() - nowDate.getTime()) / 86400_000),
    )

    // Registrations over time grouped by week/day
    const byDate = new Map<string, number>()
    for (const r of visibleRegs) {
      const day = r.registeredAt.slice(0, 10)
      byDate.set(day, (byDate.get(day) ?? 0) + 1)
    }
    const sortedDates = Array.from(byDate.keys()).sort()
    let cumulative = 0
    const registrationsOverTime = sortedDates.map((date) => {
      const daily = byDate.get(date) ?? 0
      cumulative += daily
      return { date, daily, cumulative }
    })

    const tickets = Object.values(db.ticketTypes).filter((t) => t.eventId === event.id)
    const ticketBreakdown = tickets.map((t) => {
      const matching = visibleRegs.filter((r) => r.ticketTypeId === t.id)
      return {
        ticketTypeId: t.id,
        name: t.name,
        sold: matching.length,
        quantity: t.quantity,
        revenueCents: matching.reduce((s, r) => s + r.amountPaidCents, 0),
      }
    })

    const recentRegistrations = [...visibleRegs]
      .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))
      .slice(0, 8)

    return HttpResponse.json({
      event: eventAsOf(event, nowIso),
      totalRegistrations: visibleRegs.length,
      expectedAttendees: event.expectedAttendees,
      grossRevenueCents,
      checkedInCount,
      daysToEvent,
      registrationsOverTime,
      ticketBreakdown,
      recentRegistrations,
    })
  }),

  // ---- SESSIONS & INTEREST (PUBLIC API SPEC + ORGANIZER/PORTAL) ----
  http.get(api('/events/:eventId/sessions'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    if (ensureLazyCatalogGenerated(db, event.id)) {
      await persistDb(db)
    }

    const url = new URL(request.url)
    const track = url.searchParams.get('track')?.trim() || ''
    const tag = url.searchParams.get('tag')?.trim() || ''
    const day = url.searchParams.get('day')?.trim() || ''
    const q = url.searchParams.get('q')?.trim().toLowerCase() || ''
    const view = url.searchParams.get('view') || 'organizer'
    const attendeeId = url.searchParams.get('attendeeId') || ''

    // CRITICAL PRODUCT RULE (Section 3.5):
    // Catalog search matches SESSION TITLES ONLY, case-insensitive!
    let list = Object.values(db.sessions).filter((s) => s.eventId === event.id)
    if (track && track !== 'all') {
      list = list.filter((s) => s.track === track)
    }
    if (tag && tag !== 'all') {
      list = list.filter((s) => s.tags.some((t) => t.toLowerCase() === tag.toLowerCase()))
    }
    if (day && day !== 'all') {
      list = list.filter((s) => formatEventDayKey(s.startTime, event.timeZone) === day)
    }
    if (q) {
      list = list.filter((s) => s.title.toLowerCase().includes(q))
    }

    list.sort((a, b) => a.startTime.localeCompare(b.startTime) || a.title.localeCompare(b.title))

    if (view === 'portal') {
      const catalogVisible = isCatalogPublishedAt(event, nowIso)
      if (!catalogVisible) {
        return HttpResponse.json({
          catalogVisible: false,
          catalogPublishedAt: event.catalogPublishedAt,
          sessions: [],
        })
      }

      const myStars = new Map(
        Object.values(db.stars)
          .filter((st) => st.eventId === event.id && st.attendeeId === attendeeId && isStarActiveAt(st, nowIso))
          .map((st) => [st.sessionId, st]),
      )
      const myReservations = new Map(
        Object.values(db.reservations)
          .filter((res) => res.eventId === event.id && res.attendeeId === attendeeId)
          .map((res) => [res.sessionId, res]),
      )

      const portalSessions = list.map((s) => {
        const star = myStars.get(s.id)
        const myRes = myReservations.get(s.id)
        const reservedCount = s.reservationRequired
          ? Object.values(db.reservations).filter((r) => r.sessionId === s.id).length
          : 0
        // Strip capacity, interest, and scan counts from attendee portal payload
        const {
          finalInterestTarget: _fi,
          seededScannedAttendance: _sa,
          roomCapacity: cap,
          ...publicSession
        } = s
        return {
          ...publicSession,
          isStarred: Boolean(star),
          reminderEnabled: star?.reminderEnabled ?? false,
          reservationStatus: s.reservationRequired
            ? {
                required: true,
                isReservedByMe: Boolean(myRes),
                myReservationId: myRes?.id,
                isFull: cap !== null ? reservedCount >= cap : false,
                isClosed: areReservationsClosed(s, nowIso),
              }
            : undefined,
        }
      })

      return HttpResponse.json({
        catalogVisible: true,
        catalogPublishedAt: event.catalogPublishedAt,
        sessions: portalSessions,
      })
    }

    // Organizer view
    const starCounts = countVisibleStars(db, nowIso)
    const organizerSessions = list.map((s) => {
      const { stars, as_of } = computeSessionInterest(db, s, nowIso, starCounts)
      const reservedCount = Object.values(db.reservations).filter((r) => r.sessionId === s.id).length
      return {
        ...s,
        interestStars: stars,
        interestAsOf: as_of,
        reservedCount,
      }
    })

    return HttpResponse.json(organizerSessions)
  }),

  http.get(api('/sessions/:sessionId'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const session = db.sessions[String(params.sessionId)]
    if (!session) {
      return HttpResponse.json({ error: 'not_found', message: 'Session not found' }, { status: 404 })
    }
    const url = new URL(request.url)
    const attendeeId = url.searchParams.get('attendeeId') || ''
    const view = url.searchParams.get('view') || 'portal'

    if (view === 'portal') {
      if (!isCatalogPublishedAt(db.events[session.eventId], nowIso)) {
        return apiError(404, 'catalog_not_published', 'The session catalog is not open yet.')
      }
      const star = Object.values(db.stars).find(
        (st) => st.sessionId === session.id && st.attendeeId === attendeeId && isStarActiveAt(st, nowIso),
      )
      const myRes = Object.values(db.reservations).find(
        (r) => r.sessionId === session.id && r.attendeeId === attendeeId,
      )
      const reservedCount = session.reservationRequired
        ? Object.values(db.reservations).filter((r) => r.sessionId === session.id).length
        : 0
      const {
        finalInterestTarget: _fi,
        seededScannedAttendance: _sa,
        roomCapacity: cap,
        ...publicSession
      } = session
      return HttpResponse.json({
        ...publicSession,
        isStarred: Boolean(star),
        reminderEnabled: star?.reminderEnabled ?? false,
        reservationStatus: session.reservationRequired
          ? {
              required: true,
              isReservedByMe: Boolean(myRes),
              myReservationId: myRes?.id,
              isFull: cap !== null ? reservedCount >= cap : false,
              isClosed: areReservationsClosed(session, nowIso),
            }
          : undefined,
      })
    }

    const { stars, as_of } = computeSessionInterest(db, session, nowIso)
    const reservedCount = Object.values(db.reservations).filter((r) => r.sessionId === session.id).length
    return HttpResponse.json({
      ...session,
      interestStars: stars,
      interestAsOf: as_of,
      reservedCount,
    })
  }),

  http.post(api('/events/:eventId/sessions'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    const account = db.accounts[event.accountId]
    const body = (await request.json()) as {
      title: string
      abstract: string
      speakers: Speaker[]
      track: string
      tags: string[]
      format: SessionFormat
      level: SessionLevel
      roomId: string
      startTime: string
      endTime: string
      roomCapacity: number | null
      reservationRequired?: boolean
    }
    const room = db.rooms[body.roomId]
    const id = `${event.id.toUpperCase().slice(4, 8)}-${Object.keys(db.sessions).length + 1}`
    const capacity = body.roomCapacity
    const reservationRequired =
      Boolean(body.reservationRequired) &&
      Boolean(account?.hasReservationsAddon) &&
      capacity !== null &&
      capacity > 0

    const created: SessionRecord = {
      id,
      eventId: event.id,
      title: body.title,
      abstract: body.abstract,
      speakers: body.speakers,
      track: body.track,
      tags: body.tags,
      format: body.format,
      level: body.level,
      roomId: room?.id ?? body.roomId,
      roomName: room?.name ?? 'TBD',
      roomLevel: room?.level ?? 'L1',
      roomCapacity: capacity,
      startTime: body.startTime,
      endTime: body.endTime,
      reservationRequired,
      finalInterestTarget: 0,
      seededScannedAttendance: 0,
    }
    db.sessions[id] = created
    if (!event.tracks.includes(created.track)) {
      event.tracks.push(created.track)
      event.trackCount = event.tracks.length
    }
    await persistDb(db)
    const { stars, as_of } = computeSessionInterest(db, created, nowIso)
    return HttpResponse.json(
      { ...created, interestStars: stars, interestAsOf: as_of, reservedCount: 0 },
      { status: 201 },
    )
  }),

  http.post(api('/events/:eventId/sessions/import'), async ({ params, request }) => {
    const { err, db } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    const body = (await request.json()) as {
      rows: {
        sessionId?: string
        title: string
        track: string
        format: SessionFormat
        level: SessionLevel
        roomName: string
        roomCapacity: number | null
        startTime: string
        endTime: string
        speakerCompany?: string
        abstract?: string
      }[]
    }

    const existingRooms = Object.values(db.rooms).filter((r) => r.eventId === event.id)
    const importedIds: string[] = []

    for (let i = 0; i < body.rows.length; i++) {
      const row = body.rows[i]
      let room = existingRooms.find((r) => r.name.toLowerCase() === row.roomName.toLowerCase())
      if (!room) {
        room = {
          id: `room-${event.id}-imp-${existingRooms.length + 1}`,
          eventId: event.id,
          name: row.roomName,
          level: 'L1',
          capacity: row.roomCapacity ?? 100,
        }
        db.rooms[room.id] = room
        existingRooms.push(room)
      }
      const id =
        row.sessionId && !db.sessions[row.sessionId]
          ? row.sessionId
          : `IMP-${event.id.slice(4, 8).toUpperCase()}-${Object.keys(db.sessions).length + 1}`

      const session: SessionRecord = {
        id,
        eventId: event.id,
        title: row.title,
        abstract:
          row.abstract ||
          `Imported session on ${row.title} (${row.track}).`,
        speakers: row.speakerCompany
          ? [{ name: 'Speaker TBD', role: 'Presenter', company: row.speakerCompany }]
          : [],
        track: row.track,
        tags: [row.level.toLowerCase()],
        format: row.format,
        level: row.level,
        roomId: room.id,
        roomName: room.name,
        roomLevel: room.level,
        roomCapacity: row.roomCapacity ?? room.capacity,
        startTime: row.startTime,
        endTime: row.endTime,
        reservationRequired: false,
        finalInterestTarget: 0,
        seededScannedAttendance: 0,
      }
      db.sessions[id] = session
      if (!event.tracks.includes(row.track)) {
        event.tracks.push(row.track)
        event.trackCount = event.tracks.length
      }
      importedIds.push(id)
    }

    await persistDb(db)
    return HttpResponse.json({ importedCount: importedIds.length, sessionIds: importedIds }, { status: 201 })
  }),

  http.patch(api('/sessions/:sessionId'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const existing = db.sessions[String(params.sessionId)]
    if (!existing) {
      return HttpResponse.json({ error: 'not_found', message: 'Session not found' }, { status: 404 })
    }
    const event = db.events[existing.eventId]
    const account = event ? db.accounts[event.accountId] : undefined
    const prev = { ...existing }
    const patch = (await request.json()) as Partial<SessionRecord>

    if (patch.title !== undefined) existing.title = patch.title
    if (patch.abstract !== undefined) existing.abstract = patch.abstract
    if (patch.speakers !== undefined) existing.speakers = patch.speakers
    if (patch.track !== undefined) existing.track = patch.track
    if (patch.tags !== undefined) existing.tags = patch.tags
    if (patch.format !== undefined) existing.format = patch.format
    if (patch.level !== undefined) existing.level = patch.level
    if (patch.startTime !== undefined) existing.startTime = patch.startTime
    if (patch.endTime !== undefined) existing.endTime = patch.endTime
    if (patch.roomId !== undefined) {
      const room = db.rooms[patch.roomId]
      if (room) {
        existing.roomId = room.id
        existing.roomName = room.name
        existing.roomLevel = room.level
        if (patch.roomCapacity === undefined) {
          existing.roomCapacity = room.capacity
        }
      }
    }
    if (patch.roomCapacity !== undefined) {
      existing.roomCapacity = patch.roomCapacity
    }
    if (patch.reservationRequired !== undefined) {
      existing.reservationRequired =
        Boolean(patch.reservationRequired) &&
        Boolean(account?.hasReservationsAddon) &&
        existing.roomCapacity !== null &&
        existing.roomCapacity > 0
    }
    if (existing.roomCapacity === null || existing.roomCapacity <= 0) {
      existing.reservationRequired = false
    }

    // Queue hourly change alert ONLY if time or room changed!
    queueSessionChangeAlert(db, prev, existing, nowIso)

    await persistDb(db)
    const { stars, as_of } = computeSessionInterest(db, existing, nowIso)
    const reservedCount = Object.values(db.reservations).filter((r) => r.sessionId === existing.id).length
    return HttpResponse.json({
      ...existing,
      interestStars: stars,
      interestAsOf: as_of,
      reservedCount,
    })
  }),

  // Documented public Interest endpoints
  http.get(api('/events/:eventId/interest'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    if (ensureLazyCatalogGenerated(db, event.id)) await persistDb(db)
    const starCounts = countVisibleStars(db, nowIso)
    const items = Object.values(db.sessions)
      .filter((s) => s.eventId === event.id)
      .map((s) => {
        const { stars, as_of } = computeSessionInterest(db, s, nowIso, starCounts)
        return { session_id: s.id, stars, as_of }
      })
    return HttpResponse.json(items)
  }),

  http.get(api('/sessions/:sessionId/interest'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const session = db.sessions[String(params.sessionId)]
    if (!session) {
      return HttpResponse.json({ error: 'not_found', message: 'Session not found' }, { status: 404 })
    }
    const { stars, as_of } = computeSessionInterest(db, session, nowIso)
    return HttpResponse.json({ session_id: session.id, stars, as_of })
  }),

  // ---- STARS & MY AGENDA ----
  http.get(api('/events/:eventId/attendees/:attendeeId/agenda'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const eventId = String(params.eventId)
    const attendeeId = String(params.attendeeId)
    const attendee = db.registrations[attendeeId]
    const event = db.events[eventId]
    if (!event) return apiError(404, 'not_found', 'Event not found.')
    const matchingAttendee = attendee?.eventId === eventId && attendee.registeredAt <= nowIso
      ? attendee : undefined
    if (!isCatalogPublishedAt(event, nowIso)) {
      return HttpResponse.json({ attendee: matchingAttendee, sessions: [] })
    }
    const stars = Object.values(db.stars).filter(
      (st) => matchingAttendee && st.eventId === eventId && st.attendeeId === attendeeId && isStarActiveAt(st, nowIso),
    )
    const myReservations = new Map(
      Object.values(db.reservations)
        .filter((r) => r.eventId === eventId && r.attendeeId === attendeeId)
        .map((r) => [r.sessionId, r]),
    )

    const sessions = stars
      .map((st) => {
        const s = db.sessions[st.sessionId]
        if (!s) return null
        const myRes = myReservations.get(s.id)
        const reservedCount = s.reservationRequired
          ? Object.values(db.reservations).filter((r) => r.sessionId === s.id).length
          : 0
        const {
          finalInterestTarget: _fi,
          seededScannedAttendance: _sa,
          roomCapacity: cap,
          ...publicSession
        } = s
        return {
          ...publicSession,
          isStarred: true,
          reminderEnabled: st.reminderEnabled,
          reservationStatus: s.reservationRequired
            ? {
                required: true,
                isReservedByMe: Boolean(myRes),
                myReservationId: myRes?.id,
                isFull: cap !== null ? reservedCount >= cap : false,
                isClosed: areReservationsClosed(s, nowIso),
              }
            : undefined,
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))

    return HttpResponse.json({
      attendee: matchingAttendee,
      sessions,
    })
  }),

  http.post(api('/sessions/:sessionId/star'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const session = db.sessions[String(params.sessionId)]
    if (!session) {
      return HttpResponse.json({ error: 'not_found', message: 'Session not found' }, { status: 404 })
    }
    const body = (await request.json()) as { attendee_id: string }
    const attendee = db.registrations[body.attendee_id]
    if (!attendee || attendee.eventId !== session.eventId || attendee.registeredAt > nowIso) {
      return apiError(404, 'not_found', 'Attendee registration not found for this event.')
    }
    if (!isCatalogPublishedAt(db.events[session.eventId], nowIso)) {
      return apiError(422, 'catalog_not_published', 'The session catalog is not open yet.')
    }
    const matching = Object.values(db.stars).filter((st) => st.sessionId === session.id && st.attendeeId === body.attendee_id)
    if (!matching.some((st) => isStarActiveAt(st, nowIso))) {
      const future = matching.find((st) => st.createdAt > nowIso && !st.removedAt)
      const id = future?.id ?? `star-${body.attendee_id}-${session.id}-${Object.keys(db.stars).length + 1}`
      db.stars[id] = {
        id,
        eventId: session.eventId,
        sessionId: session.id,
        attendeeId: body.attendee_id,
        createdAt: nowIso,
        reminderEnabled: attendee?.remindersEnabled ?? true,
      }
      if (!future) recordInterestChange(db, session.id, nowIso, 1)
      await persistDb(db)
    }
    return HttpResponse.json({ starred: true }, { status: 201 })
  }),

  http.delete(api('/sessions/:sessionId/star'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const sessionId = String(params.sessionId)
    const attendeeId = new URL(request.url).searchParams.get('attendee_id') || ''
    const existing = Object.values(db.stars).find(
      (st) => st.sessionId === sessionId && st.attendeeId === attendeeId && isStarActiveAt(st, nowIso),
    )
    if (existing) {
      existing.removedAt = nowIso
      recordInterestChange(db, sessionId, nowIso, -1)
      await persistDb(db)
    }
    return HttpResponse.json({ starred: false })
  }),

  http.patch(api('/sessions/:sessionId/reminder'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const sessionId = String(params.sessionId)
    const body = (await request.json()) as { attendee_id: string; enabled: boolean }
    const star = Object.values(db.stars).find(
      (st) => st.sessionId === sessionId && st.attendeeId === body.attendee_id && isStarActiveAt(st, nowIso),
    )
    if (star) {
      star.reminderEnabled = body.enabled
      await persistDb(db)
    }
    return HttpResponse.json({ enabled: body.enabled })
  }),

  http.patch(api('/attendees/:attendeeId/preferences'), async ({ params, request }) => {
    const { err, db } = await getReadyDb()
    if (err) return err
    const reg = db.registrations[String(params.attendeeId)]
    if (!reg) {
      return HttpResponse.json({ error: 'not_found', message: 'Attendee not found' }, { status: 404 })
    }
    const body = (await request.json()) as {
      remindersEnabled?: boolean
      webPushOptIn?: boolean
    }
    if (body.remindersEnabled !== undefined) {
      reg.remindersEnabled = body.remindersEnabled
    }
    if (body.webPushOptIn !== undefined) {
      reg.webPushOptIn = body.webPushOptIn
    }
    await persistDb(db)
    return HttpResponse.json(reg)
  }),

  // ---- RESERVATIONS (EXACT PUBLIC API SPEC) ----
  http.get(api('/events/:eventId/reservations'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    const account = db.accounts[event.accountId]
    if (!account?.hasReservationsAddon) {
      return HttpResponse.json(
        { error: 'addon_not_enabled', message: 'Session Reservations add-on is not enabled for this account.' },
        { status: 403 },
      )
    }
    const sessions = Object.values(db.sessions)
      .filter((s) => s.eventId === event.id && s.reservationRequired)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((s) => {
        const attendees = Object.values(db.reservations)
          .filter((r) => r.sessionId === s.id)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        const capacity = s.roomCapacity ?? 0
        const reserved = attendees.length
        return {
          session: s,
          session_id: s.id,
          room_capacity: s.roomCapacity,
          reserved,
          seats_remaining: Math.max(0, capacity - reserved),
          is_full: capacity > 0 && reserved >= capacity,
          is_closed: areReservationsClosed(s, nowIso),
          attendees,
        }
      })
    return HttpResponse.json(sessions)
  }),

  http.get(api('/sessions/:sessionId/reservations'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const session = db.sessions[String(params.sessionId)]
    if (!session) {
      return HttpResponse.json({ error: 'not_found', message: 'Session not found' }, { status: 404 })
    }
    const attendees = Object.values(db.reservations)
      .filter((r) => r.sessionId === session.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    const capacity = session.roomCapacity ?? 0
    const reserved = attendees.length
    return HttpResponse.json({
      session_id: session.id,
      room_capacity: session.roomCapacity,
      reserved,
      seats_remaining: Math.max(0, capacity - reserved),
      is_full: capacity > 0 && reserved >= capacity,
      is_closed: areReservationsClosed(session, nowIso),
      attendees,
    })
  }),

  http.post(api('/reservations'), async ({ request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const body = (await request.json()) as { session_id: string; attendee_id: string }
    const session = db.sessions[body.session_id]
    if (!session) {
      return HttpResponse.json({ error: 'not_found', message: 'Session not found' }, { status: 404 })
    }
    const event = db.events[session.eventId]
    const account = event ? db.accounts[event.accountId] : undefined

    if (!account?.hasReservationsAddon) {
      return HttpResponse.json(
        {
          error: 'addon_not_enabled',
          message: 'Session Reservations is an Enterprise add-on and is not enabled for this account.',
        },
        { status: 403 },
      )
    }

    if (!session.reservationRequired || !session.roomCapacity) {
      return apiError(422, 'reservation_not_required', 'This session does not take reservations.')
    }
    const attendee = db.registrations[body.attendee_id]
    if (!attendee || attendee.eventId !== session.eventId || attendee.registeredAt > nowIso ||
        attendee.status === 'cancelled' || attendee.status === 'refunded') {
      return apiError(404, 'not_found', 'Attendee registration not found for this event.')
    }

    if (areReservationsClosed(session, nowIso)) {
      return HttpResponse.json(
        {
          error: 'reservations_closed',
          message: 'Reservations close 1 hour before the session starts.',
        },
        { status: 422 },
      )
    }

    const existingForSession = Object.values(db.reservations).filter((r) => r.sessionId === session.id)
    const alreadyMine = existingForSession.find((r) => r.attendeeId === body.attendee_id)
    if (alreadyMine) {
      const cap = session.roomCapacity ?? 0
      return HttpResponse.json(
        {
          reservation_id: alreadyMine.id,
          seats_remaining: Math.max(0, cap - existingForSession.length),
        },
        { status: 201 },
      )
    }

    // Check overlap with attendee's other reservations in the same event
    const attendeeReservations = Object.values(db.reservations).filter(
      (r) => r.attendeeId === body.attendee_id && r.eventId === session.eventId,
    )
    for (const res of attendeeReservations) {
      const other = db.sessions[res.sessionId]
      if (other && isSessionOverlap(session.startTime, session.endTime, other.startTime, other.endTime)) {
        return HttpResponse.json(
          {
            error: 'conflict',
            message: `This session overlaps with your existing reservation for "${other.title}". Cancel that reservation first.`,
          },
          { status: 409 },
        )
      }
    }

    // Check capacity
    const capacity = session.roomCapacity ?? 0
    if (capacity > 0 && existingForSession.length >= capacity) {
      return HttpResponse.json(
        {
          error: 'session_full',
          message: 'This session is fully reserved. There is no waitlist.',
        },
        { status: 409 },
      )
    }

    const reservationId = `res-${session.id}-${body.attendee_id}`
    const created: ReservationRecord = {
      id: reservationId,
      eventId: session.eventId,
      sessionId: session.id,
      attendeeId: body.attendee_id,
      attendeeName: attendee ? `${attendee.firstName} ${attendee.lastName}` : 'Registered Attendee',
      attendeeEmail: attendee?.email ?? 'attendee@example.com',
      attendeeCompany: attendee?.company ?? '',
      createdAt: nowIso,
    }
    db.reservations[reservationId] = created

    // Reserved sessions are automatically added to My Agenda!
    const hasStar = Object.values(db.stars).some(
      (st) => st.sessionId === session.id && st.attendeeId === body.attendee_id && isStarActiveAt(st, nowIso),
    )
    if (!hasStar) {
      const starId = `star-${body.attendee_id}-${session.id}-${Object.keys(db.stars).length + 1}`
      db.stars[starId] = {
        id: starId,
        eventId: session.eventId,
        sessionId: session.id,
        attendeeId: body.attendee_id,
        createdAt: nowIso,
        reminderEnabled: attendee?.remindersEnabled ?? true,
      }
      recordInterestChange(db, session.id, nowIso, 1)
    }

    await persistDb(db)
    return HttpResponse.json(
      {
        reservation_id: reservationId,
        seats_remaining: Math.max(0, capacity - (existingForSession.length + 1)),
      },
      { status: 201 },
    )
  }),

  http.delete(api('/reservations/:reservationId'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const res = db.reservations[String(params.reservationId)]
    if (!res) {
      return HttpResponse.json({ error: 'not_found', message: 'Reservation not found' }, { status: 404 })
    }
    const session = db.sessions[res.sessionId]
    if (session && areReservationsClosed(session, nowIso)) {
      return HttpResponse.json(
        {
          error: 'reservations_closed',
          message: 'Reservations close 1 hour before the session starts and can no longer be cancelled.',
        },
        { status: 422 },
      )
    }
    delete db.reservations[res.id]
    await persistDb(db)
    return HttpResponse.json({ cancelled: true })
  }),

  // ---- REGISTRATIONS, TICKETS, WAITLIST & PUBLIC CHECKOUT ----
  http.get(api('/events/:eventId/registrations'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    if (ensureLazyCatalogGenerated(db, event.id)) {
      await persistDb(db)
    }
    const url = new URL(request.url)
    const q = url.searchParams.get('q')?.trim().toLowerCase() || ''
    const ticketTypeId = url.searchParams.get('ticketTypeId') || 'all'
    const status = url.searchParams.get('status') || 'all'
    const page = Math.max(1, Number(url.searchParams.get('page') || 1))
    const pageSize = Math.min(200, Math.max(10, Number(url.searchParams.get('pageSize') || 25)))
    const includeAll = url.searchParams.get('all') === '1'

    let regs = Object.values(db.registrations)
      .filter((r) => r.eventId === event.id && isRegistrationVisibleAt(r.registeredAt, nowIso))
      .map((r) => ({
        ...r,
        checkedInAt: r.checkedInAt && r.checkedInAt <= nowIso ? r.checkedInAt : undefined,
        badgePrinted: !!(r.badgePrinted && r.checkedInAt && r.checkedInAt <= nowIso),
        // Derive live checked_in status as of demo clock
        status:
          r.status === 'confirmed' || r.status === 'checked_in'
            ? (r.checkedInAt && r.checkedInAt <= nowIso ? 'checked_in' as const : 'confirmed' as const)
            : r.status,
      }))

    if (ticketTypeId && ticketTypeId !== 'all') {
      regs = regs.filter((r) => r.ticketTypeId === ticketTypeId)
    }
    if (status && status !== 'all') {
      regs = regs.filter((r) => r.status === status)
    }
    if (q) {
      regs = regs.filter((r) => {
        const hay = `${r.firstName} ${r.lastName} ${r.email} ${r.company} ${r.jobTitle} ${r.badgeCode}`.toLowerCase()
        return hay.includes(q)
      })
    }

    regs.sort(url.searchParams.get('sort') === 'checked_in'
      ? (a, b) => (b.checkedInAt ?? '').localeCompare(a.checkedInAt ?? '')
      : (a, b) => b.registeredAt.localeCompare(a.registeredAt))
    const total = regs.length
    const items = includeAll ? regs : regs.slice((page - 1) * pageSize, page * pageSize)

    const ticketTypes = ticketsAsOf(db, event.id, nowIso)
    const addons = Object.values(db.addons).filter((a) => a.eventId === event.id)
    const discountCodes = Object.values(db.discountCodes).filter((d) => d.eventId === event.id)
    const waitlist = Object.values(db.waitlist)
      .filter((w) => w.eventId === event.id && w.joinedAt <= nowIso)
      .sort((a, b) => a.joinedAt.localeCompare(b.joinedAt))
    const questions = Object.values(db.registrationQuestions).filter((qs) => qs.eventId === event.id)

    return HttpResponse.json({
      items,
      total,
      page,
      pageSize,
      ticketTypes,
      addons,
      discountCodes,
      waitlist,
      questions,
    })
  }),

  http.get(api('/events/:eventId/checkout'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const eventId = String(params.eventId)
    if (!db.events[eventId]) return apiError(404, 'not_found', 'Event not found.')
    if (ensureLazyCatalogGenerated(db, eventId)) await persistDb(db)
    return HttpResponse.json({
      ticketTypes: ticketsAsOf(db, eventId, nowIso),
      addons: Object.values(db.addons).filter((a) => a.eventId === eventId),
      questions: Object.values(db.registrationQuestions).filter((q) => q.eventId === eventId),
    })
  }),

  http.post(api('/events/:eventId/checkout/quote'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const { ticketTypeId, addonIds, discountCode } = (await request.json()) as {
      ticketTypeId: string; addonIds: string[]; discountCode?: string
    }
    const ticket = ticketsAsOf(db, String(params.eventId), nowIso).find((t) => t.id === ticketTypeId)
    if (!ticket || ticket.salesEnd <= nowIso || ticket.sold >= ticket.quantity) {
      return apiError(409, 'ticket_unavailable', 'This ticket type is no longer available.')
    }
    const price = checkoutPrice(db, ticket, addonIds, discountCode)
    if (!price.ok) return apiError(422, 'invalid_checkout', price.error)
    return HttpResponse.json({
      ticketCents: price.ticketCents, totalCents: price.totalCents,
      discount: price.discount ? { code: price.discount.code, percentOff: price.discount.percentOff } : null,
    })
  }),

  http.post(api('/events/:eventId/registrations'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    const body = (await request.json()) as {
      firstName: string
      lastName: string
      email: string
      phone?: string
      company: string
      jobTitle: string
      ticketTypeId: string
      addonIds?: string[]
      dietaryRequirements?: string
      discountCode?: string
      answers?: Record<string, string>
    }
    const ticket = ticketsAsOf(db, event.id, nowIso).find((t) => t.id === body.ticketTypeId)
    if (!ticket) {
      return HttpResponse.json({ error: 'invalid_ticket', message: 'Ticket type not found' }, { status: 400 })
    }
    if (ticket.sold >= ticket.quantity) {
      return HttpResponse.json(
        { error: 'ticket_sold_out', message: 'This ticket type is sold out. Join the waitlist instead.' },
        { status: 409 },
      )
    }
    if (ticket.salesEnd <= nowIso) return apiError(422, 'sales_closed', 'Sales have ended for this ticket.')
    if (!demoEmail.safeParse(body.email).success || (body.phone && !demoPhone.safeParse(body.phone).success)) {
      return apiError(422, 'invalid_contact', 'Use an example.com email address and a fictional 555-01xx phone number.')
    }
    const addonIds = [...new Set(body.addonIds ?? [])]
    const price = checkoutPrice(db, ticket, addonIds, body.discountCode)
    if (!price.ok) return apiError(422, 'invalid_checkout', price.error)
    const answers: Record<string, string> = {}
    for (const question of Object.values(db.registrationQuestions).filter((q) => q.eventId === event.id)) {
      if (question.showIfAnyAddonIds && !question.showIfAnyAddonIds.some((id) => addonIds.includes(id))) continue
      const answer = body.answers?.[question.id]?.trim()
      if ((question.required && !answer) || (answer && question.options && !question.options.includes(answer))) {
        return apiError(422, 'invalid_answer', `Answer this registration question: ${question.label}.`)
      }
      if (answer) answers[question.id] = answer
    }
    if (price.discount) price.discount.usedCount += 1
    const num = Object.keys(db.registrations).length + 2001
    const id = `reg-${event.id}-${num}`
    const badgeCode = `${event.slug.slice(0, 4).toUpperCase()}-${num}`

    const reg: RegistrationRecord = {
      id,
      eventId: event.id,
      firstName: body.firstName.trim(),
      lastName: body.lastName.trim(),
      email: body.email.trim(),
      phone: body.phone?.trim() || '555-0199',
      company: body.company.trim(),
      jobTitle: body.jobTitle.trim(),
      ticketTypeId: ticket.id,
      ticketTypeName: ticket.name,
      addonIds,
      dietaryRequirements: body.dietaryRequirements?.trim() || undefined,
      answers,
      discountCode: price.discount?.code,
      amountPaidCents: price.totalCents,
      status: 'confirmed',
      registeredAt: nowIso,
      badgeCode,
      webPushOptIn: false,
      remindersEnabled: true,
    }
    db.registrations[id] = reg

    const outId = `out-conf-${id}`
    db.outbox[outId] = {
      id: outId,
      eventId: event.id,
      eventName: event.name,
      category: 'confirmation',
      channel: 'email',
      sentAt: nowIso,
      recipientCount: 1,
      recipientSummary: `${reg.firstName} ${reg.lastName} (${reg.email})`,
      subject: `Registration confirmed: ${event.name}`,
      body: `Hi ${reg.firstName},\n\nYou're registered for ${event.name} (${event.city}).\nTicket: ${ticket.name}\nBadge code: ${badgeCode}\nTotal paid (Test mode): $${(price.totalCents / 100).toFixed(2)}\n\nBring your confirmation QR code for quick badge pickup.`,
      includesAttendeeIds: [reg.id],
    }

    await persistDb(db)
    return HttpResponse.json(reg, { status: 201 })
  }),

  http.patch(api('/registrations/:registrationId'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const reg = db.registrations[String(params.registrationId)]
    if (!reg) {
      return HttpResponse.json({ error: 'not_found', message: 'Registration not found' }, { status: 404 })
    }
    const event = db.events[reg.eventId]
    const body = (await request.json()) as {
      action: 'checkin' | 'print_badge' | 'resend_confirmation' | 'cancel' | 'refund'
    }

    if (body.action === 'checkin') {
      if (reg.status === 'cancelled' || reg.status === 'refunded' || reg.registeredAt > nowIso) {
        return apiError(422, 'registration_not_active', 'Only an active registration can be checked in.')
      }
      if (!reg.checkedInAt || reg.checkedInAt > nowIso) reg.checkedInAt = nowIso
      reg.status = 'checked_in'
    } else if (body.action === 'print_badge') {
      if (reg.status === 'cancelled' || reg.status === 'refunded' || !reg.checkedInAt || reg.checkedInAt > nowIso) {
        return apiError(422, 'not_checked_in', 'Check in this attendee before printing their badge.')
      }
      reg.badgePrinted = true
    } else if (body.action === 'resend_confirmation') {
      const outId = `out-resend-${reg.id}-${new Date(nowIso).getTime()}`
      db.outbox[outId] = {
        id: outId,
        eventId: reg.eventId,
        eventName: event?.name ?? 'Event',
        category: 'confirmation',
        channel: 'email',
        sentAt: nowIso,
        recipientCount: 1,
        recipientSummary: `${reg.firstName} ${reg.lastName} (${reg.email})`,
        subject: `Confirmation resent: ${event?.name ?? 'Event'}`,
        body: `Hi ${reg.firstName},\n\nHere is a fresh copy of your confirmation for ${event?.name ?? 'Event'}.\nTicket: ${reg.ticketTypeName}\nBadge code: ${reg.badgeCode}`,
        includesAttendeeIds: [reg.id],
      }
    } else if (body.action === 'cancel') {
      if (reg.status !== 'cancelled' && reg.status !== 'refunded') {
        const ticket = db.ticketTypes[reg.ticketTypeId]
        if (ticket && ticket.sold > 0) ticket.sold -= 1
      }
      reg.status = 'cancelled'
    } else if (body.action === 'refund') {
      if (reg.status !== 'cancelled' && reg.status !== 'refunded') {
        const ticket = db.ticketTypes[reg.ticketTypeId]
        if (ticket && ticket.sold > 0) ticket.sold -= 1
      }
      reg.status = 'refunded'
      reg.amountPaidCents = 0
    }

    await persistDb(db)
    return HttpResponse.json(reg)
  }),

  // ---- TICKET WAITLIST ----
  http.post(api('/events/:eventId/waitlist'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    const body = (await request.json()) as {
      ticketTypeId: string
      name: string
      email: string
      company?: string
    }
    const ticket = db.ticketTypes[body.ticketTypeId]
    const visibleTicket = ticketsAsOf(db, event.id, nowIso).find((t) => t.id === body.ticketTypeId)
    if (!visibleTicket || visibleTicket.sold < visibleTicket.quantity) {
      return apiError(422, 'ticket_not_sold_out', 'Waitlists are only available for sold-out ticket types.')
    }
    if (!demoEmail.safeParse(body.email).success) {
      return apiError(422, 'invalid_contact', 'Use an example.com email address.')
    }
    const id = `wl-${event.id}-${Object.keys(db.waitlist).length + 1}`
    const entry: WaitlistEntryRecord = {
      id,
      eventId: event.id,
      ticketTypeId: body.ticketTypeId,
      ticketTypeName: ticket?.name ?? 'Ticket',
      name: body.name.trim(),
      email: body.email.trim(),
      company: body.company?.trim() || '',
      joinedAt: nowIso,
      status: 'waiting',
    }
    db.waitlist[id] = entry
    await persistDb(db)
    return HttpResponse.json(entry, { status: 201 })
  }),

  http.post(api('/waitlist/:entryId/offer'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const entry = db.waitlist[String(params.entryId)]
    if (!entry) {
      return HttpResponse.json({ error: 'not_found', message: 'Waitlist entry not found' }, { status: 404 })
    }
    const event = db.events[entry.eventId]
    entry.status = 'offered'
    entry.offeredAt = nowIso

    const outId = `out-wl-${entry.id}`
    db.outbox[outId] = {
      id: outId,
      eventId: entry.eventId,
      eventName: event?.name ?? 'Event',
      category: 'waitlist_offer',
      channel: 'email',
      sentAt: nowIso,
      recipientCount: 1,
      recipientSummary: `${entry.name} (${entry.email})`,
      subject: `A ticket is available for ${event?.name ?? 'Event'}`,
      body: `Hi ${entry.name},\n\nA spot has opened for ${entry.ticketTypeName} at ${event?.name ?? 'Event'}. Use your personal link within 48 hours to complete registration.`,
    }
    await persistDb(db)
    return HttpResponse.json(entry)
  }),

  // ---- ANNOUNCEMENTS ----
  http.get(api('/events/:eventId/announcements'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const eventId = String(params.eventId)
    const attendeeId = new URL(request.url).searchParams.get('attendee')
    const attendee = attendeeId && db.registrations[attendeeId]
    const list = Object.values(db.announcements)
      .filter((a) => a.eventId === eventId && a.createdAt <= nowIso &&
        (!attendeeId || (a.status === 'sent' && !!a.sentAt && a.sentAt <= nowIso &&
          (a.audience === 'everyone' || (!!attendee && attendee.eventId === eventId && attendee.ticketTypeId === a.audience)))))
      .sort((a, b) => (b.sentAt ?? b.createdAt).localeCompare(a.sentAt ?? a.createdAt))
    return HttpResponse.json(list)
  }),

  http.post(api('/events/:eventId/announcements'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    const body = (await request.json()) as {
      subject: string
      body: string
      audience: 'everyone' | string
      channels: OutboxChannel[]
      scheduledFor?: string
    }

    const activeRegs = Object.values(db.registrations).filter(
      (r) =>
        r.eventId === event.id &&
        r.status !== 'cancelled' &&
        isRegistrationVisibleAt(r.registeredAt, nowIso) &&
        (body.audience === 'everyone' || r.ticketTypeId === body.audience),
    )

    const ticket = body.audience === 'everyone' ? null : db.ticketTypes[body.audience]
    const audienceLabel = ticket ? ticket.name : 'Everyone'
    const isScheduled = Boolean(body.scheduledFor && new Date(body.scheduledFor).getTime() > new Date(nowIso).getTime())
    const id = `ann-${event.id}-${Object.keys(db.announcements).length + 1}`

    const record: AnnouncementRecord = {
      id,
      eventId: event.id,
      subject: body.subject.trim(),
      body: body.body.trim(),
      audience: body.audience,
      audienceLabel,
      channels: body.channels,
      status: isScheduled ? 'scheduled' : 'sent',
      createdAt: nowIso,
      scheduledFor: isScheduled ? body.scheduledFor : undefined,
      sentAt: isScheduled ? undefined : nowIso,
      recipientCount: activeRegs.length,
    }
    db.announcements[id] = record

    if (!isScheduled) {
      const includesIds = activeRegs.map((r) => r.id)
      for (const ch of body.channels) {
        const outId = `out-ann-${id}-${ch}`
        const count =
          ch === 'web_push' ? activeRegs.filter((r) => r.webPushOptIn).length : activeRegs.length
        db.outbox[outId] = {
          id: outId,
          eventId: event.id,
          eventName: event.name,
          category: 'announcement',
          channel: ch,
          sentAt: nowIso,
          recipientCount: count,
          recipientSummary: `${audienceLabel} (${count} ${ch === 'web_push' ? 'push-enabled' : 'recipients'})`,
          subject: record.subject,
          body: record.body,
          includesAttendeeIds:
            ch === 'web_push'
              ? activeRegs.filter((r) => r.webPushOptIn).map((r) => r.id)
              : includesIds,
        }
      }
    }

    await persistDb(db)
    return HttpResponse.json(record, { status: 201 })
  }),

  // ---- SESSION SCAN, STAFF APP & REPORTS ----
  http.get(api('/events/:eventId/devices'), async ({ params }) => {
    const { err, db } = await getReadyDb()
    if (err) return err
    const eventId = String(params.eventId)
    const devices = Object.values(db.devices).filter((d) => d.eventId === eventId)
    const rooms = Object.values(db.rooms).filter((r) => r.eventId === eventId)
    return HttpResponse.json({ devices, rooms })
  }),

  http.patch(api('/devices/:deviceId'), async ({ params, request }) => {
    const { err, db } = await getReadyDb()
    if (err) return err
    const device = db.devices[String(params.deviceId)]
    if (!device) {
      return HttpResponse.json({ error: 'not_found', message: 'Device not found' }, { status: 404 })
    }
    const body = (await request.json()) as { assignedRoomId?: string; unsentScans?: number }
    if (body.assignedRoomId) {
      const room = db.rooms[body.assignedRoomId]
      if (room) {
        device.assignedRoomId = room.id
        device.assignedRoomName = room.name
      }
    }
    if (body.unsentScans !== undefined) {
      device.unsentScans = body.unsentScans
    }
    await persistDb(db)
    return HttpResponse.json(device)
  }),

  http.post(api('/staff/signin'), async ({ request }) => {
    const { err, db } = await getReadyDb()
    if (err) return err
    const body = (await request.json()) as { staff_code: string }
    const normalized = body.staff_code.trim().toUpperCase()
    const device = Object.values(db.devices).find((d) => d.staffCode.toUpperCase() === normalized)
    if (!device) {
      return HttpResponse.json(
        { error: 'invalid_staff_code', message: 'Unrecognized staff code. Try DATAOPS-18A.' },
        { status: 401 },
      )
    }
    const event = db.events[device.eventId]
    return HttpResponse.json({ device, event })
  }),

  http.post(api('/staff/scans'), async ({ request }) => {
    const body = (await request.json()) as {
      device_id: string
      event_id: string
      session_id: string
      offline?: boolean
      scans: { badge_code: string; attendee_id?: string; scanned_at: string }[]
    }
    const { err, db, nowIso } = await getReadyDb(body.offline)
    if (err) return err
    const device = db.devices[body.device_id]
    const session = db.sessions[body.session_id]
    if (!device || !session || device.eventId !== body.event_id || session.eventId !== device.eventId || session.roomId !== device.assignedRoomId) {
      return apiError(422, 'invalid_session', 'Select a session in the room assigned to this device.')
    }
    const registrations = Object.values(db.registrations).filter((r) =>
      r.eventId === device.eventId && r.registeredAt <= nowIso &&
      r.status !== 'cancelled' && r.status !== 'refunded')
    if (!registrations.length) return apiError(422, 'no_attendees', 'No registered attendees to scan.')
    const scans = body.scans.map((scan) => {
      const code = scan.badge_code.trim().split(':').at(-1)?.toUpperCase()
      const reg = code
        ? registrations.find((r) => r.badgeCode.toUpperCase() === code)
        : registrations[Math.floor(Math.random() * registrations.length)]
      return { reg, scannedAt: scan.scanned_at }
    })
    if (scans.some(({ reg }) => !reg)) {
      return apiError(404, 'unknown_badge', 'No registered attendee matches that badge ID.')
    }
    const badgeCodes: string[] = []
    for (const { reg, scannedAt } of scans) {
      if (!reg) continue
      const id = `scan-${Object.keys(db.scans).length + 1}`
      db.scans[id] = {
        id,
        eventId: body.event_id,
        sessionId: body.session_id,
        deviceId: body.device_id,
        attendeeId: reg.id,
        badgeCode: reg.badgeCode,
        scannedAt,
        uploadedAt: body.offline ? null : nowIso,
      }
      badgeCodes.push(reg.badgeCode)
    }
    if (body.offline) device.unsentScans += badgeCodes.length
    else device.lastSyncAt = nowIso
    await persistDb(db)
    return HttpResponse.json({ uploaded: body.offline ? 0 : badgeCodes.length, queued: device.unsentScans, badgeCodes }, { status: 201 })
  }),

  http.post(api('/staff/devices/:deviceId/sync'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const device = db.devices[String(params.deviceId)]
    if (!device) return apiError(404, 'not_found', 'Device not found.')
    const queued = Object.values(db.scans).filter((scan) => scan.deviceId === device.id && !scan.uploadedAt)
    for (const scan of queued) scan.uploadedAt = nowIso
    device.lastSyncAt = nowIso
    device.unsentScans = 0
    await persistDb(db)
    return HttpResponse.json({ uploaded: queued.length, synced_at: nowIso })
  }),

  // Documented public Attendance endpoint (available ONLY after 02:00 UTC nightly run)
  http.get(api('/sessions/:sessionId/attendance'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const session = db.sessions[String(params.sessionId)]
    if (!session) {
      return HttpResponse.json({ error: 'not_found', message: 'Session not found' }, { status: 404 })
    }
    const attendance = computeSessionAttendance(db, session, nowIso)
    if (!attendance) {
      return HttpResponse.json(
        {
          error: 'not_yet_processed',
          message: 'Scan data appears in reports the next morning, after overnight 02:00 UTC processing.',
        },
        { status: 404 },
      )
    }
    return HttpResponse.json(attendance)
  }),

  http.get(api('/events/:eventId/reports/attendance'), async ({ params }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    if (ensureLazyCatalogGenerated(db, event.id)) {
      await persistDb(db)
    }
    const account = db.accounts[event.accountId]
    if (!account?.hasSessionScan) {
      return HttpResponse.json(
        { error: 'plan_required', message: 'Session Scan attendance reports require an Enterprise plan.' },
        { status: 403 },
      )
    }

    const rows = Object.values(db.sessions)
      .filter((s) => s.eventId === event.id)
      .map((s) => {
        const att = computeSessionAttendance(db, s, nowIso)
        if (!att) return null
        return {
          ...att,
          session_title: s.title,
          track: s.track,
          room_name: s.roomName,
          start_time: s.startTime,
          end_time: s.endTime,
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.start_time.localeCompare(b.start_time))

    return HttpResponse.json(rows)
  }),

  http.get(api('/events/:eventId/reports/payouts'), async ({ params }) => {
    const { err, db } = await getReadyDb()
    if (err) return err
    const event = db.events[String(params.eventId)]
    if (!event) {
      return HttpResponse.json({ error: 'not_found', message: 'Event not found' }, { status: 404 })
    }
    const payouts = Object.values(db.payouts)
      .filter((p) => p.accountId === event.accountId)
      .sort((a, b) => b.payoutDate.localeCompare(a.payoutDate))
    return HttpResponse.json(payouts)
  }),

  // ---- INTEGRATIONS, API KEYS & WEBHOOKS ----
  http.get(api('/accounts/:accountId/integrations'), async ({ params }) => {
    const { err, db } = await getReadyDb()
    if (err) return err
    const accountId = String(params.accountId)
    return HttpResponse.json({
      integrations: Object.values(db.integrations).filter((i) => i.accountId === accountId),
      apiKeys: Object.values(db.apiKeys)
        .filter((k) => k.accountId === accountId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      webhooks: Object.values(db.webhooks).filter((w) => w.accountId === accountId),
    })
  }),

  http.patch(api('/integrations/:integrationId'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const intg = db.integrations[String(params.integrationId)]
    if (!intg) {
      return HttpResponse.json({ error: 'not_found', message: 'Integration not found' }, { status: 404 })
    }
    const patch = (await request.json()) as {
      connected?: boolean
      propertyMappings?: { source: string; target: string }[]
    }
    if (patch.connected !== undefined) {
      intg.connected = patch.connected
      if (patch.connected) intg.lastSyncAt = nowIso
    }
    if (patch.propertyMappings !== undefined) {
      intg.propertyMappings = patch.propertyMappings
    }
    await persistDb(db)
    return HttpResponse.json(intg)
  }),

  http.post(api('/accounts/:accountId/api-keys'), async ({ params, request }) => {
    const { err, db, nowIso } = await getReadyDb()
    if (err) return err
    const accountId = String(params.accountId)
    const body = (await request.json()) as { name: string }
    const suffix = Math.abs(new Date(nowIso).getTime() % 100000)
      .toString(16)
      .padStart(4, '0')
    const fullKey = `ef_demo_${suffix}a8c1f09e${suffix}`
    const key: ApiKeyRecord = {
      id: `key-${accountId}-${Object.keys(db.apiKeys).length + 1}`,
      accountId,
      name: body.name.trim() || 'Demo API Key',
      prefix: 'ef_demo_',
      maskedKey: `ef_demo_${suffix}••••••••${suffix}`,
      createdAt: nowIso,
      revoked: false,
    }
    db.apiKeys[key.id] = key
    await persistDb(db)
    return HttpResponse.json({ ...key, plaintextOnce: fullKey }, { status: 201 })
  }),

  http.delete(api('/api-keys/:keyId'), async ({ params }) => {
    const { err, db } = await getReadyDb()
    if (err) return err
    const key = db.apiKeys[String(params.keyId)]
    if (key) {
      key.revoked = true
      await persistDb(db)
    }
    return HttpResponse.json({ revoked: true })
  }),

  http.post(api('/accounts/:accountId/webhooks'), async ({ params, request }) => {
    const { err, db } = await getReadyDb()
    if (err) return err
    const accountId = String(params.accountId)
    const body = (await request.json()) as {
      url: string
      events: ('session.changed' | 'reservation.created' | 'reservation.cancelled')[]
    }
    const wh: WebhookRecord = {
      id: `wh-${accountId}-${Object.keys(db.webhooks).length + 1}`,
      accountId,
      url: body.url.trim(),
      events: body.events,
      active: true,
    }
    db.webhooks[wh.id] = wh
    await persistDb(db)
    return HttpResponse.json(wh, { status: 201 })
  }),

  http.patch(api('/webhooks/:webhookId'), async ({ params, request }) => {
    const { err, db } = await getReadyDb()
    if (err) return err
    const wh = db.webhooks[String(params.webhookId)]
    if (!wh) {
      return HttpResponse.json({ error: 'not_found', message: 'Webhook not found' }, { status: 404 })
    }
    const body = (await request.json()) as { active?: boolean }
    if (body.active !== undefined) wh.active = body.active
    await persistDb(db)
    return HttpResponse.json(wh)
  }),

  // ---- PROTOTYPE OUTBOX & FLUSH (bypasses error injection so prototype chrome stays reliable) ----
  http.get(api('/prototype/state'), async () => HttpResponse.json(JSON.parse(await exportDbJson()))),

  http.put(api('/prototype/state'), async ({ request }) => {
    try {
      await importDbJson(await request.text())
      return HttpResponse.json({ imported: true })
    } catch (error) {
      if (error instanceof SyntaxError || error instanceof TypeError) {
        return apiError(422, 'invalid_state', 'Choose an EventFlow state JSON exported from this version.')
      }
      throw error
    }
  }),

  http.post(api('/prototype/reset'), async ({ request }) => {
    const { scenarioId } = (await request.json()) as { scenarioId?: ScenarioId }
    if (scenarioId && !Object.hasOwn(SCENARIOS, scenarioId)) {
      return apiError(422, 'invalid_scenario', 'Scenario not found.')
    }
    await resetDb(scenarioId ? SCENARIOS[scenarioId].patchDb : undefined)
    return HttpResponse.json({ reset: true })
  }),

  http.get(api('/prototype/outbox'), async () => {
    const { err, db } = await getReadyDb(true)
    if (err) return err
    const nowIso = getDemoNowIso()
    const messages = Object.values(db.outbox).filter((message) => message.sentAt <= nowIso)
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt))
    const pendingChangeAlerts = Object.values(db.pendingChangeAlerts)
    return HttpResponse.json({ messages, pendingChangeAlerts })
  }),

  http.post(api('/prototype/flush'), async () => {
    const { err, db } = await getReadyDb(true)
    if (err) return err
    return HttpResponse.json({
      outboxCount: Object.keys(db.outbox).length,
      pendingAlertsCount: Object.keys(db.pendingChangeAlerts).length,
    })
  }),
]

/** Baseline handlers first, then idea handlers auto-discovered from src/ideas/<idea-id>/handlers.ts. */
export const handlers = [...coreHandlers, ...ideaHandlers]

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { server } from '@/mocks/server'
import { createSeededDatabase } from '@/mocks/seed'
import { getDb, persistDb, resetDb, setDbStorageAdapter } from '@/mocks/db'
import { MemoryStorage } from '@/mocks/db/storage'
import { disableNetworkSimulationForTests } from '@/mocks/network'
import { resetDemoClock, setDemoNowIso } from '@/prototype/clock'
import { localToUtcIso } from '@/lib/time'
import {
  DATAOPS_EVENT_ID,
  PRIYANKA_ATTENDEE_ID,
  PRIYANKA_STARRED_SESSION_IDS,
} from '@/mocks/seed/dataops2027'
import { HEALTHTECH_EVENT_ID } from '@/mocks/seed/healthtech2026'
import { RIVERBEND_ANNUAL_EVENT_ID, RIVERBEND_GOLF_EVENT_ID } from '@/mocks/seed/riverbend'

const BASE = 'http://localhost:3000/api/v2'

beforeAll(() => {
  setDbStorageAdapter(new MemoryStorage())
  disableNetworkSimulationForTests()
  server.listen({ onUnhandledRequest: 'error' })
})

afterAll(() => {
  server.close()
})

beforeEach(async () => {
  resetDemoClock()
  disableNetworkSimulationForTests()
  await resetDb()
})

afterEach(() => {
  server.resetHandlers()
})

describe('Seed determinism & fixture accuracy', () => {
  it('produces identical databases across repeated runs', () => {
    const dbA = createSeededDatabase()
    const dbB = createSeededDatabase()
    expect(dbA).toEqual(dbB)
  })

  it('seeds DataOps 2027, HealthTech 2026, and Riverbend exact fixtures', () => {
    const db = createSeededDatabase()

    // DataOps 2027
    const doSessions = Object.values(db.sessions).filter((s) => s.eventId === DATAOPS_EVENT_ID)
    const doRooms = Object.values(db.rooms).filter((r) => r.eventId === DATAOPS_EVENT_ID)
    expect(doSessions).toHaveLength(96)
    expect(doRooms).toHaveLength(14)
    expect(doSessions.reduce((sum, s) => sum + s.finalInterestTarget, 0) / doSessions.length).toBeCloseTo(75, -1)
    expect(doSessions.filter((s) => s.roomCapacity && s.finalInterestTarget > s.roomCapacity)).toHaveLength(14)
    expect(doSessions.filter((s) => s.roomCapacity && s.finalInterestTarget < 0.4 * s.roomCapacity)).toHaveLength(19)
    expect(new Set(Object.values(db.stars).filter((s) => s.eventId === DATAOPS_EVENT_ID).map((s) => s.attendeeId)).size).toBe(614)

    const priyankaStars = Object.values(db.stars)
      .filter((st) => st.attendeeId === PRIYANKA_ATTENDEE_ID)
      .map((st) => st.sessionId)
      .sort()
    expect(priyankaStars).toEqual([...PRIYANKA_STARRED_SESSION_IDS].sort())

    // HealthTech 2026 exact hero session EV-26258-S043 + Cumberland A counterpart
    const htSessions = Object.values(db.sessions).filter((s) => s.eventId === HEALTHTECH_EVENT_ID)
    expect(htSessions).toHaveLength(104)
    const hero = db.sessions['EV-26258-S043']
    expect(hero.title).toBe('AI in Clinical Operations: What Actually Works')
    expect(hero.roomName).toBe('Cumberland B')
    expect(hero.roomCapacity).toBe(180)
    expect(hero.finalInterestTarget).toBe(268)
    expect(hero.seededScannedAttendance).toBe(214)

    const counterpart = db.sessions['EV-26258-S044']
    expect(counterpart.roomName).toBe('Cumberland A')
    expect(counterpart.roomCapacity).toBe(400)
    expect(counterpart.seededScannedAttendance).toBe(128)

    // Riverbend: 178 registrations on Annual Meeting, 3 unique starring attendees, 12 Golf waitlist entries
    const rbRegs = Object.values(db.registrations).filter((r) => r.eventId === RIVERBEND_ANNUAL_EVENT_ID)
    expect(rbRegs).toHaveLength(178)
    const rbStarAttendees = new Set(
      Object.values(db.stars)
        .filter((st) => st.eventId === RIVERBEND_ANNUAL_EVENT_ID)
        .map((st) => st.attendeeId),
    )
    expect(rbStarAttendees.size).toBe(3)

    const golfWaitlist = Object.values(db.waitlist).filter((w) => w.eventId === RIVERBEND_GOLF_EVENT_ID)
    expect(golfWaitlist).toHaveLength(12)
  })
})

describe('Title-only search', () => {
  it('matches session titles case-insensitively and ignores speaker names and abstract-only words', async () => {
    // Title word match ("AI cost control" -> DO27-051)
    const titleRes = await fetch(`${BASE}/events/${DATAOPS_EVENT_ID}/sessions?q=ai%20cost`)
    expect(titleRes.status).toBe(200)
    const titleData = (await titleRes.json()) as { id: string }[]
    expect(titleData.map((s) => s.id)).toEqual(['DO27-051'])

    // Speaker name only ("Hannah Lindholm" speaks on DO27-001, not in title)
    const speakerRes = await fetch(`${BASE}/events/${DATAOPS_EVENT_ID}/sessions?q=Hannah%20Lindholm`)
    expect(speakerRes.status).toBe(200)
    expect(await speakerRes.json()).toEqual([])

    // Abstract-only word ("tombstone" is in DO27-061 abstract, not in any title)
    const abstractRes = await fetch(`${BASE}/events/${DATAOPS_EVENT_ID}/sessions?q=tombstone`)
    expect(abstractRes.status).toBe(200)
    expect(await abstractRes.json()).toEqual([])
  })
})

describe('Session Reservation rules', () => {
  it('enforces addon check, closing 1 hour before start, full capacity, overlap conflict, and cancellation', async () => {
    const db = await getDb()
    // Enable reservations on DO27-001 (Tue 16 Mar 10:30, 180 seats), DO27-002 (Tue 16 Mar 10:30, 80 seats),
    // and DO27-012 (Tue 16 Mar 11:45, 80 seats)
    db.sessions['DO27-001'].reservationRequired = true
    db.sessions['DO27-002'].reservationRequired = true
    db.sessions['DO27-012'].reservationRequired = true
    db.sessions['DO27-012'].roomCapacity = 1 // 1 seat to test session_full cleanly
    await persistDb(db)

    // 1. Account without add-on (Riverbend) -> 403 addon_not_enabled
    const r403 = await fetch(`${BASE}/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: 'RB27-001', attendee_id: 'reg-rb27-1' }),
    })
    expect(r403.status).toBe(403)
    expect((await r403.json()).error).toBe('addon_not_enabled')

    // 2. Normal reservation -> 201 + auto-adds to My Agenda
    setDemoNowIso(localToUtcIso('2027-03-10', '10:00', 'America/Chicago'))
    const r201 = await fetch(`${BASE}/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: 'DO27-002', attendee_id: PRIYANKA_ATTENDEE_ID }),
    })
    expect(r201.status).toBe(201)
    const created = (await r201.json()) as { reservation_id: string; seats_remaining: number }
    expect(created.seats_remaining).toBe(79)

    // Verify DO27-002 was auto-starred in Priyanka's agenda
    const agendaRes = await fetch(
      `${BASE}/events/${DATAOPS_EVENT_ID}/attendees/${PRIYANKA_ATTENDEE_ID}/agenda`,
    )
    const agendaJson = (await agendaRes.json()) as { sessions: { id: string }[] }
    expect(agendaJson.sessions.some((s) => s.id === 'DO27-002')).toBe(true)

    // 3. Overlapping reservation (DO27-001 is also Tue 16 Mar 10:30) -> 409 conflict
    const rConflict = await fetch(`${BASE}/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: 'DO27-001', attendee_id: PRIYANKA_ATTENDEE_ID }),
    })
    expect(rConflict.status).toBe(409)
    expect((await rConflict.json()).error).toBe('conflict')

    // 4. Full session -> 409 session_full
    const firstSeat = await fetch(`${BASE}/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: 'DO27-012', attendee_id: 'reg-do27-1002' }),
    })
    expect(firstSeat.status).toBe(201)

    const rFull = await fetch(`${BASE}/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: 'DO27-012', attendee_id: PRIYANKA_ATTENDEE_ID }),
    })
    expect(rFull.status).toBe(409)
    expect((await rFull.json()).error).toBe('session_full')

    // 5. Cancel reservation frees seat
    const delRes = await fetch(`${BASE}/reservations/${created.reservation_id}`, {
      method: 'DELETE',
    })
    expect(delRes.status).toBe(200)
    const statusRes = await fetch(`${BASE}/sessions/DO27-002/reservations`)
    const statusJson = (await statusRes.json()) as { reserved: number; seats_remaining: number }
    expect(statusJson.reserved).toBe(0)
    expect(statusJson.seats_remaining).toBe(80)

    // 6. Within 1 hour of session start -> 422 reservations_closed (DO27-002 starts 10:30 CT; at 09:45 CT it is closed)
    setDemoNowIso(localToUtcIso('2027-03-16', '09:45', 'America/Chicago'))
    const rClosed = await fetch(`${BASE}/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: 'DO27-002', attendee_id: PRIYANKA_ATTENDEE_ID }),
    })
    expect(rClosed.status).toBe(422)
    expect((await rClosed.json()).error).toBe('reservations_closed')
  })
})

describe('Change alerts: time/room only, hourly batching & coalescing', () => {
  it('sends nothing for title/abstract edits and coalesces multiple room/time edits into one hourly batch', async () => {
    setDemoNowIso(localToUtcIso('2027-03-17', '10:05', 'America/Chicago'))

    // Edit title & abstract only -> NO change alert queued
    await fetch(`${BASE}/sessions/DO27-051`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'AI cost control (updated)', abstract: 'Updated abstract copy.' }),
    })

    let outboxRes = await fetch(`${BASE}/prototype/outbox`)
    let outbox = (await outboxRes.json()) as {
      messages: { category: string; subject: string; body: string }[]
      pendingChangeAlerts: { sessionId: string; changeCount: number; latestRoomName: string }[]
    }
    expect(outbox.pendingChangeAlerts).toHaveLength(0)

    // Edit room at 10:05 -> queued for 11:00
    await fetch(`${BASE}/sessions/DO27-051`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId: 'room-do27-19a' }),
    })

    // Second edit within the same hour (10:25) combines the room and time changes.
    setDemoNowIso(localToUtcIso('2027-03-17', '10:25', 'America/Chicago'))
    await fetch(`${BASE}/sessions/DO27-051`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId: 'room-do27-19b', startTime: '2027-03-17T19:15:00.000Z', endTime: '2027-03-17T20:20:00.000Z' }),
    })

    outboxRes = await fetch(`${BASE}/prototype/outbox`)
    outbox = await outboxRes.json()
    expect(outbox.pendingChangeAlerts).toHaveLength(1)
    expect(outbox.pendingChangeAlerts[0].changeCount).toBe(2)
    expect(outbox.pendingChangeAlerts[0].latestRoomName).toBe('Room 19B')
    expect(outbox.messages.filter((m) => m.category === 'change_alert')).toHaveLength(0)

    // Advance past 11:00 CT -> flushes into ONE coalesced email alert (+ web_push) with Room 19B
    setDemoNowIso(localToUtcIso('2027-03-17', '11:00', 'America/Chicago'))
    outboxRes = await fetch(`${BASE}/prototype/outbox`)
    outbox = await outboxRes.json()
    expect(outbox.pendingChangeAlerts).toHaveLength(0)
    const changeEmails = outbox.messages.filter(
      (m) => m.category === 'change_alert' && m.subject.includes('AI cost control'),
    )
    // 1 email + 1 web_push = 2 channel deliveries from 1 coalesced batch
    expect(changeEmails).toHaveLength(2)
    expect(changeEmails[0].body).toContain('Room 19B')
    expect(changeEmails[0].body).toContain('14:15')
  })
})

describe('Interest ramp: zero before publish, monotonically non-decreasing', () => {
  it('updates My Agenda immediately but only changes Interest at a quarter-hour tick', async () => {
    const sessionId = 'DO27-002'
    const url = `${BASE}/sessions/${sessionId}`
    const interest = async () => (await (await fetch(`${url}/interest`)).json() as { stars: number }).stars
    setDemoNowIso('2027-03-19T13:05:00.000Z')
    const originalCount = await interest()
    const star = await fetch(`${url}/star`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ attendee_id: PRIYANKA_ATTENDEE_ID }),
    })
    expect(star.status).toBe(201)
    const detail = await fetch(`${url}?attendeeId=${PRIYANKA_ATTENDEE_ID}`)
    expect(await detail.json()).toMatchObject({ isStarred: true })
    expect(await interest()).toBe(originalCount)
    setDemoNowIso('2027-03-19T13:15:00.000Z')
    expect(await interest()).toBe(originalCount + 1)
    setDemoNowIso('2027-03-19T13:20:00.000Z')
    await fetch(`${url}/star?attendee_id=${PRIYANKA_ATTENDEE_ID}`, { method: 'DELETE' })
    expect(await interest()).toBe(originalCount + 1)
    setDemoNowIso('2027-03-19T13:30:00.000Z')
    expect(await interest()).toBe(originalCount)
  })

  it('returns 0 before 15 Feb 2027 09:00 CT and never decreases as the clock advances', async () => {
    const timestamps = [
      localToUtcIso('2027-02-14', '12:00', 'America/Chicago'), // before publish -> 0
      localToUtcIso('2027-02-15', '08:59', 'America/Chicago'), // 1 min before publish -> 0
      localToUtcIso('2027-02-15', '09:30', 'America/Chicago'), // just opened
      localToUtcIso('2027-02-22', '09:00', 'America/Chicago'),
      localToUtcIso('2027-03-02', '09:00', 'America/Chicago'), // 2 weeks out (~60%)
      localToUtcIso('2027-03-10', '09:00', 'America/Chicago'),
      localToUtcIso('2027-03-17', '14:00', 'America/Chicago'), // session start -> 100%
    ]

    const values: number[] = []
    for (const ts of timestamps) {
      setDemoNowIso(ts)
      const res = await fetch(`${BASE}/sessions/DO27-051/interest`)
      expect(res.status).toBe(200)
      const json = (await res.json()) as { stars: number }
      values.push(json.stars)
    }

    expect(values[0]).toBe(0)
    expect(values[1]).toBe(0)
    expect(values[values.length - 1]).toBe(134)
    // Strictly non-decreasing across all points
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThanOrEqual(values[i - 1])
    }
    // Two weeks out (~60% of 134 ≈ 80)
    expect(values[4]).toBeGreaterThanOrEqual(70)
    expect(values[4]).toBeLessThanOrEqual(90)
  })
})

describe('Session Scan 02:00 UTC nightly processing & uncapped utilization', () => {
  it('withholds attendance until 02:00 UTC after session end and preserves >100% utilization', async () => {
    // DO27-051 is Wed 17 Mar 2027, 14:00-15:05 CDT (19:00-20:05 UTC).
    // Its first 02:00 UTC nightly run is Thu 18 Mar 2027 at 02:00:00 UTC!
    setDemoNowIso('2027-03-18T01:59:00.000Z')
    const beforeRun = await fetch(`${BASE}/sessions/DO27-051/attendance`)
    expect(beforeRun.status).toBe(404)

    // Upload 2 duplicate scans for same attendee at 20:10 UTC on Mar 17
    setDemoNowIso('2027-03-17T20:10:00.000Z')
    await fetch(`${BASE}/staff/scans`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        device_id: 'dev-room-10b',
        event_id: DATAOPS_EVENT_ID,
        session_id: 'DO27-051',
        scans: [
          { badge_code: 'DO27-1001', attendee_id: PRIYANKA_ATTENDEE_ID, scanned_at: '2027-03-17T19:05:00.000Z' },
          { badge_code: 'DO27-1001', attendee_id: PRIYANKA_ATTENDEE_ID, scanned_at: '2027-03-17T19:08:00.000Z' },
        ],
      }),
    })

    // At 02:00 UTC on Mar 18 -> available, deduplicated (+1 not +2), and uncapped (>100%)
    setDemoNowIso('2027-03-18T02:00:00.000Z')
    const afterRun = await fetch(`${BASE}/sessions/DO27-051/attendance`)
    expect(afterRun.status).toBe(200)
    const json = (await afterRun.json()) as {
      room_capacity: number
      scanned_attendance: number
      utilization_pct: number
    }
    expect(json.room_capacity).toBe(80)
    expect(json.scanned_attendance).toBe(119) // 118 seeded + 1 deduplicated attendee
    expect(json.utilization_pct).toBe(149) // uncapped > 100%!
  })

  it('serves HealthTech 2026 EV-26258-S043 at 119% and Cumberland A at 32%', async () => {
    const res = await fetch(`${BASE}/events/${HEALTHTECH_EVENT_ID}/reports/attendance`)
    expect(res.status).toBe(200)
    const rows = (await res.json()) as {
      session_id: string
      scanned_attendance: number
      utilization_pct: number
    }[]
    const hero = rows.find((r) => r.session_id === 'EV-26258-S043')
    const counterpart = rows.find((r) => r.session_id === 'EV-26258-S044')
    expect(hero?.scanned_attendance).toBe(214)
    expect(hero?.utilization_pct).toBe(119)
    expect(counterpart?.scanned_attendance).toBe(128)
    expect(counterpart?.utilization_pct).toBe(32)
  })
})

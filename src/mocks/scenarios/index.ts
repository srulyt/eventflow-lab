import { localToUtcIso } from '@/lib/time'
import { DEFAULT_CLOCK_ISO } from '@/prototype/clock'
import type { PersonaId } from '@/prototype/personas'
import type { MockDatabase, VenueRoom } from '@/mocks/db/schema'
import { queueSessionChangeAlert } from '@/mocks/db/rules'
import { DATAOPS_EVENT_ID, PRIYANKA_ATTENDEE_ID, SUMMITWORKS_ACCOUNT_ID } from '@/mocks/seed/dataops2027'
import { HEALTHTECH_EVENT_ID } from '@/mocks/seed/healthtech2026'
import { RIVERBEND_ANNUAL_EVENT_ID } from '@/mocks/seed/riverbend'

export type ScenarioId =
  | 'two-weeks-before'
  | 'agenda-just-opened'
  | 'event-day'
  | 'morning-after'
  | 'reservations-on'
  | 'riverbend-eve'
  | 'healthtech-lookback'
  | 'brand-new-event'
  | 'slow-and-flaky'

export interface ScenarioDefinition {
  id: ScenarioId
  name: string
  shortDescription: string
  persona: PersonaId
  eventId: string
  route: string
  clockIso: string
  network?: { latencyMs: number; errorRate: number; offline?: boolean }
  patchDb?: (db: MockDatabase) => void
}

export const DRAFT_NEW_EVENT_ID = 'evt-draft-new'

export const SCENARIOS: Record<ScenarioId, ScenarioDefinition> = {
  'two-weeks-before': {
    id: 'two-weeks-before',
    name: 'Two weeks before DataOps',
    shortDescription:
      'Default state. Nina reviews DataOps Summit 2027 sessions with ~60% of final Interest built up.',
    persona: 'organizer-enterprise',
    eventId: DATAOPS_EVENT_ID,
    route: `/organizer/${DATAOPS_EVENT_ID}/sessions`,
    clockIso: DEFAULT_CLOCK_ISO,
  },
  'agenda-just-opened': {
    id: 'agenda-just-opened',
    name: 'Agenda planning just opened',
    shortDescription:
      'Mon 15 Feb 2027, 09:30 CT — 30 minutes after the DataOps catalog opened to attendees.',
    persona: 'organizer-enterprise',
    eventId: DATAOPS_EVENT_ID,
    route: `/organizer/${DATAOPS_EVENT_ID}/sessions`,
    clockIso: localToUtcIso('2027-02-15', '09:30', 'America/Chicago'),
  },
  'event-day': {
    id: 'event-day',
    name: 'Event day',
    shortDescription:
      'Priyanka at Wed 17 Mar 10:10 CT. Nina moved DO27-051 to Room 19A at 10:05; alert waits for the 11:00 batch.',
    persona: 'attendee',
    eventId: DATAOPS_EVENT_ID,
    route: `/portal/${DATAOPS_EVENT_ID}`,
    clockIso: localToUtcIso('2027-03-17', '10:10', 'America/Chicago'),
    patchDb: (db) => {
      const session = db.sessions['DO27-051']
      const room19a = db.rooms['room-do27-19a']
      if (session && room19a) {
        const prev = { ...session }
        session.roomId = room19a.id
        session.roomName = room19a.name
        session.roomLevel = room19a.level
        session.roomCapacity = room19a.capacity
        queueSessionChangeAlert(
          db,
          prev,
          session,
          localToUtcIso('2027-03-17', '10:05', 'America/Chicago'),
        )
      }
    },
  },
  'morning-after': {
    id: 'morning-after',
    name: 'Morning after',
    shortDescription:
      'Nina at Fri 19 Mar 2027, 08:00 CT after the 02:00 UTC nightly run filled the Session Attendance report.',
    persona: 'organizer-enterprise',
    eventId: DATAOPS_EVENT_ID,
    route: `/organizer/${DATAOPS_EVENT_ID}/reports`,
    clockIso: localToUtcIso('2027-03-19', '08:00', 'America/Chicago'),
    patchDb: (db) => {
      const ev = db.events[DATAOPS_EVENT_ID]
      if (ev) ev.status = 'completed'
    },
  },
  'reservations-on': {
    id: 'reservations-on',
    name: 'Reservations on',
    shortDescription:
      'Workshops in rooms ≤120 seats require reservations. One closes within the hour; Priyanka holds one and hits a full starred session.',
    persona: 'attendee',
    eventId: DATAOPS_EVENT_ID,
    route: `/portal/${DATAOPS_EVENT_ID}/sessions`,
    // Tue 16 Mar 10:15 CT: DO27-012 (11:45, Room 10B, 80 seats) closes at 10:45 (within 30 min!),
    // DO27-051 (Wed 14:00, Room 10B, 80 seats, starred by Priyanka) is fully reserved (80/80),
    // and Priyanka holds a reservation on DO27-067 (Thu 09:30, Room 10B, 80 seats).
    clockIso: localToUtcIso('2027-03-16', '10:15', 'America/Chicago'),
    patchDb: (db) => {
      const regs = Object.values(db.registrations).filter(
        (r) => r.eventId === DATAOPS_EVENT_ID && r.id !== PRIYANKA_ATTENDEE_ID && r.status !== 'cancelled',
      )
      for (const s of Object.values(db.sessions)) {
        if (
          s.eventId === DATAOPS_EVENT_ID &&
          s.format === 'Workshop' &&
          s.roomCapacity !== null &&
          s.roomCapacity <= 120
        ) {
          s.reservationRequired = true
        }
      }

      // Fill DO27-051 ("AI cost control", 80 seats, starred by Priyanka) completely to 80/80
      const fullSession = db.sessions['DO27-051']
      if (fullSession && fullSession.roomCapacity) {
        for (let i = 0; i < fullSession.roomCapacity && i < regs.length; i++) {
          const r = regs[i]
          const resId = `res-do27-051-${i + 1}`
          db.reservations[resId] = {
            id: resId,
            eventId: DATAOPS_EVENT_ID,
            sessionId: fullSession.id,
            attendeeId: r.id,
            attendeeName: `${r.firstName} ${r.lastName}`,
            attendeeEmail: r.email,
            attendeeCompany: r.company,
            createdAt: localToUtcIso('2027-03-04', '14:00', 'America/Chicago'),
          }
        }
      }

      // Partially fill DO27-012 (closes at 10:45 CT — within the hour!)
      const closingSoon = db.sessions['DO27-012']
      if (closingSoon) {
        for (let i = 0; i < 62 && i < regs.length; i++) {
          const r = regs[i + 100]
          if (!r) break
          const resId = `res-do27-012-${i + 1}`
          db.reservations[resId] = {
            id: resId,
            eventId: DATAOPS_EVENT_ID,
            sessionId: closingSoon.id,
            attendeeId: r.id,
            attendeeName: `${r.firstName} ${r.lastName}`,
            attendeeEmail: r.email,
            attendeeCompany: r.company,
            createdAt: localToUtcIso('2027-03-08', '11:00', 'America/Chicago'),
          }
        }
      }

      // Priyanka holds a reservation on DO27-067 ("Data quality gates in CI", 80 seats)
      const priyanka = db.registrations[PRIYANKA_ATTENDEE_ID]
      if (priyanka) {
        db.reservations['res-priyanka-do27-067'] = {
          id: 'res-priyanka-do27-067',
          eventId: DATAOPS_EVENT_ID,
          sessionId: 'DO27-067',
          attendeeId: priyanka.id,
          attendeeName: `${priyanka.firstName} ${priyanka.lastName}`,
          attendeeEmail: priyanka.email,
          attendeeCompany: priyanka.company,
          createdAt: localToUtcIso('2027-03-05', '16:20', 'America/Chicago'),
        }
        for (let i = 0; i < 48 && i < regs.length; i++) {
          const r = regs[i + 200]
          if (!r) break
          const resId = `res-do27-067-${i + 1}`
          db.reservations[resId] = {
            id: resId,
            eventId: DATAOPS_EVENT_ID,
            sessionId: 'DO27-067',
            attendeeId: r.id,
            attendeeName: `${r.firstName} ${r.lastName}`,
            attendeeEmail: r.email,
            attendeeCompany: r.company,
            createdAt: localToUtcIso('2027-03-06', '10:00', 'America/Chicago'),
          }
        }
      }
    },
  },
  'riverbend-eve': {
    id: 'riverbend-eve',
    name: 'Night before the Annual Meeting',
    shortDescription:
      'Tom Becker at Wed 21 Apr 2027, 23:00 CT. Workforce panel moderator cancelled; only 3 of 178 attendees starred sessions.',
    persona: 'organizer-small',
    eventId: RIVERBEND_ANNUAL_EVENT_ID,
    route: `/organizer/${RIVERBEND_ANNUAL_EVENT_ID}/sessions`,
    clockIso: localToUtcIso('2027-04-21', '23:00', 'America/Chicago'),
    patchDb: (db) => {
      const panel = db.sessions['RB27-004']
      if (panel) {
        panel.speakers = panel.speakers.filter((s) => !s.isModerator)
        panel.abstract =
          '[Update 21 Apr 23:00: Moderator Carol Jenkins cancelled due to illness — Tom Becker stepping in or rescheduling.] ' +
          panel.abstract
      }
    },
  },
  'healthtech-lookback': {
    id: 'healthtech-lookback',
    name: 'HealthTech look-back',
    shortDescription:
      'Nina explores completed HealthTech Forward 2026 Session Attendance reports (including EV-26258-S043 at 119%).',
    persona: 'organizer-enterprise',
    eventId: HEALTHTECH_EVENT_ID,
    route: `/organizer/${HEALTHTECH_EVENT_ID}/reports`,
    clockIso: DEFAULT_CLOCK_ISO,
  },
  'brand-new-event': {
    id: 'brand-new-event',
    name: 'Brand-new event',
    shortDescription:
      'An empty draft event with no sessions or registrations to demonstrate empty states and CSV import.',
    persona: 'organizer-enterprise',
    eventId: DRAFT_NEW_EVENT_ID,
    route: `/organizer/${DRAFT_NEW_EVENT_ID}/sessions`,
    clockIso: DEFAULT_CLOCK_ISO,
    patchDb: (db) => {
      const room: VenueRoom = {
        id: 'room-draft-main',
        eventId: DRAFT_NEW_EVENT_ID,
        name: 'Main Hall',
        level: 'L1',
        capacity: 200,
      }
      db.rooms[room.id] = room
      db.events[DRAFT_NEW_EVENT_ID] = {
        id: DRAFT_NEW_EVENT_ID,
        accountId: SUMMITWORKS_ACCOUNT_ID,
        slug: 'spring-data-workshop-2027',
        name: 'Spring Data Workshop 2027',
        city: 'Denver, CO',
        venueName: 'Denver Union Conference Center',
        timeZone: 'America/Denver',
        startDate: '2027-05-18',
        endDate: '2027-05-19',
        expectedAttendees: 250,
        trackCount: 3,
        tracks: ['Data Engineering', 'Analytics & BI', 'AI & ML in Production'],
        status: 'draft',
        catalogStatus: 'draft',
        catalogPublishedAt: null,
        emailSenderName: 'SummitWorks Events',
        brandingAccentColor: '#2563EB',
        brandingLogoText: 'SPRING DATA WORKSHOP',
        seed: 20270518,
      }
    },
  },
  'slow-and-flaky': {
    id: 'slow-and-flaky',
    name: 'Slow and flaky',
    shortDescription:
      '1,500 ms simulated API latency and 10% random error rate to verify loading and error recovery states.',
    persona: 'organizer-enterprise',
    eventId: DATAOPS_EVENT_ID,
    route: `/organizer/${DATAOPS_EVENT_ID}/sessions`,
    clockIso: DEFAULT_CLOCK_ISO,
    network: { latencyMs: 1500, errorRate: 0.1, offline: false },
  },
}

export const SCENARIO_LIST: ScenarioDefinition[] = Object.values(SCENARIOS)

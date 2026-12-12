import { faker } from '@faker-js/faker/locale/en'
import { addMinutesUtc, localToUtcIso } from '@/lib/time'
import { SUMMITWORKS_ACCOUNT_ID } from './dataops2027'
import type {
  EventRecord,
  MockDatabase,
  RegistrationRecord,
  SessionFormat,
  SessionLevel,
  SessionRecord,
  TicketTypeRecord,
  VenueRoom,
} from '@/mocks/db/schema'

export const HEALTHTECH_EVENT_ID = 'evt-healthtech-2026'

const HEALTHTECH_TRACKS = [
  'Clinical Ops',
  'Care Delivery',
  'Interoperability',
  'Revenue Cycle',
  'Digital Front Door',
  'Compliance & Privacy',
  'Health Systems Strategy',
]

const HEALTHTECH_ROOMS: Omit<VenueRoom, 'eventId'>[] = [
  { id: 'room-ht26-cumberland-a', name: 'Cumberland A', level: 'L2', capacity: 400 },
  { id: 'room-ht26-cumberland-b', name: 'Cumberland B', level: 'L2', capacity: 180 },
  { id: 'room-ht26-music-city', name: 'Music City Hall', level: 'L3', capacity: 350 },
  { id: 'room-ht26-shelby-a', name: 'Shelby A', level: 'L2', capacity: 200 },
  { id: 'room-ht26-shelby-b', name: 'Shelby B', level: 'L2', capacity: 150 },
  { id: 'room-ht26-broadway-1', name: 'Broadway 1', level: 'L1', capacity: 120 },
  { id: 'room-ht26-broadway-2', name: 'Broadway 2', level: 'L1', capacity: 100 },
  { id: 'room-ht26-harpeth', name: 'Harpeth Room', level: 'L1', capacity: 90 },
]

const HEALTHTECH_COMPANIES = [
  'MidSouth Health Network',
  'Pebble Health',
  'Clearview Medical Group',
  'Vanderbilt-Area Clinics',
  'Heartland Care Partners',
  'BlueRidge Diagnostics',
  'Summit Clinical Systems',
  'Oakwood Hospital System',
]

const HEALTHTECH_TOPICS = [
  'EHR workflow modernization',
  'Prior authorization automation',
  'Nurse scheduling optimization',
  'FHIR API adoption in regional hospitals',
  'Ambient clinical documentation rollout',
  'Patient intake conversion benchmarks',
  'Rural telehealth reimbursement',
  'Hospital-at-home command centers',
  'Sepsis alert fatigue reduction',
  'Supply chain resilience in surgical suites',
  'HIPAA cloud security controls',
  'Pharmacy inventory forecasting',
  'Revenue integrity auditing',
  'Care coordination across post-acute sites',
  'Radiology triage latency reduction',
  'Value-based care attribution models',
]

export function seedHealthTech2026(db: MockDatabase): void {
  faker.seed(20261013)

  const timeZone = 'America/Chicago'
  const event: EventRecord = {
    id: HEALTHTECH_EVENT_ID,
    accountId: SUMMITWORKS_ACCOUNT_ID,
    slug: 'healthtech-forward-2026',
    name: 'HealthTech Forward 2026',
    city: 'Nashville, TN',
    venueName: 'Nashville Music City Center',
    timeZone,
    startDate: '2026-10-13',
    endDate: '2026-10-15',
    expectedAttendees: 1200,
    trackCount: 7,
    tracks: HEALTHTECH_TRACKS,
    status: 'completed',
    catalogStatus: 'published',
    catalogPublishedAt: localToUtcIso('2026-09-14', '09:00', timeZone),
    emailSenderName: 'HealthTech Forward Team (SummitWorks)',
    brandingAccentColor: '#0D9488',
    brandingLogoText: 'HEALTHTECH FORWARD 2026',
    seed: 20261013,
  }
  db.events[event.id] = event

  const rooms: VenueRoom[] = HEALTHTECH_ROOMS.map((r) => ({ ...r, eventId: event.id }))
  for (const r of rooms) db.rooms[r.id] = r

  const days = ['2026-10-13', '2026-10-14', '2026-10-15']
  const slots = ['09:00', '10:00', '11:15', '13:30', '14:45', '16:00']

  // Generate 104 sessions: 16 of the 18 slots have 6 sessions (=96) + 2 slots have 4 sessions (=8) -> 104 total
  // Ensure exact EV-26258-S043 on Wed 14 Oct 2026, 10:00-10:50 CT in Cumberland B (180 seats, 268 interest, 214 scanned = 119%)
  // and Cumberland A (400 seats) in the same slot has 128 scanned (32%)
  let seq = 1
  const totalSessions = 104

  // Pre-build exact session slots
  for (let dIdx = 0; dIdx < days.length; dIdx++) {
    for (let sIdx = 0; sIdx < slots.length; sIdx++) {
      const countInSlot = dIdx === 2 && sIdx >= 4 ? 4 : 6
      for (let k = 0; k < countInSlot && seq <= totalSessions; k++) {
        const id = `EV-26258-S${String(seq).padStart(3, '0')}`
        const isHero = id === 'EV-26258-S043'
        const isHeroCounterpart = id === 'EV-26258-S044'

        // Force EV-26258-S043 and EV-26258-S044 into Wed 14 Oct 10:00 CT
        const date = isHero || isHeroCounterpart ? '2026-10-14' : days[dIdx]
        const startClock = isHero || isHeroCounterpart ? '10:00' : slots[sIdx]
        const startTime = localToUtcIso(date, startClock, timeZone)
        const format: SessionFormat = isHero || isHeroCounterpart
          ? 'Talk'
          : faker.helpers.arrayElement(['Talk', 'Talk', 'Workshop', 'Panel'])
        const durationMin = format === 'Workshop' ? 65 : 50
        const endTime = addMinutesUtc(startTime, durationMin)

        let room: VenueRoom
        let track: string
        let title: string
        let tags: string[]
        let finalInterestTarget: number
        let seededScannedAttendance: number

        if (isHero) {
          room = rooms[1] // Cumberland B (180)
          track = 'Clinical Ops'
          title = 'AI in Clinical Operations: What Actually Works'
          tags = ['AI', 'operations', 'intermediate']
          finalInterestTarget = 268
          seededScannedAttendance = 214 // 118.9% -> 119%
        } else if (isHeroCounterpart) {
          room = rooms[0] // Cumberland A (400)
          track = 'Health Systems Strategy'
          title = 'Multi-Hospital Governance in 2027'
          tags = ['governance', 'strategy', 'intermediate']
          finalInterestTarget = 154
          seededScannedAttendance = 128 // 32%
        } else if (seq === 17) {
          // Max utilization ~166% (166 scanned in 100-seat Broadway 2)
          room = rooms[6] // Broadway 2 (100)
          track = 'Clinical Ops'
          title = 'Deploying Ambient Scribes Across 40 Outpatient Clinics'
          tags = ['AI', 'clinical-ops', 'advanced']
          finalInterestTarget = 198
          seededScannedAttendance = 166 // 166%
        } else {
          if (dIdx === 1 && sIdx === 1) {
            room = rooms[k]
          } else if (dIdx === 0 && sIdx === 2) {
            room = rooms.filter((candidate) => candidate.id !== rooms[6].id)[k]
          } else {
            room = rooms[(sIdx + dIdx + k) % rooms.length]
          }
          track = HEALTHTECH_TRACKS[(seq - 1) % HEALTHTECH_TRACKS.length]
          const baseTopic = HEALTHTECH_TOPICS[(seq - 1) % HEALTHTECH_TOPICS.length]
          title =
            seq <= HEALTHTECH_TOPICS.length
              ? baseTopic
              : `${baseTopic}: ${faker.helpers.arrayElement(['Field Report', 'Architecture Deep Dive', 'Lessons from 2026', 'Implementation Playbook', 'Case Study', 'Panel Discussion'])}`
          tags = [
            track.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            faker.helpers.arrayElement(['operations', 'AI', 'workflow', 'compliance', 'patient-experience']),
          ]

          // Maintain ~15% over capacity (16 sessions) and ~20% under 40% (21 sessions)
          if (seq % 7 === 0) {
            const mult = faker.number.float({ min: 1.05, max: 1.45 })
            seededScannedAttendance = Math.round(room.capacity * mult)
            finalInterestTarget = Math.round(seededScannedAttendance * faker.number.float({ min: 1.1, max: 1.25 }))
          } else if (seq % 5 === 0 || seq === 3 || seq === 9) {
            const mult = faker.number.float({ min: 0.22, max: 0.38 })
            seededScannedAttendance = Math.round(room.capacity * mult)
            finalInterestTarget = Math.round(seededScannedAttendance * faker.number.float({ min: 1.08, max: 1.22 }))
          } else {
            const mult = faker.number.float({ min: 0.45, max: 0.92 })
            seededScannedAttendance = Math.round(room.capacity * mult)
            finalInterestTarget = Math.round(seededScannedAttendance * faker.number.float({ min: 1.05, max: 1.2 }))
          }
        }

        const company = faker.helpers.arrayElement(HEALTHTECH_COMPANIES)
        const level: SessionLevel = faker.helpers.arrayElement(['Intro', 'Intermediate', 'Advanced'])

        const session: SessionRecord = {
          id,
          eventId: event.id,
          title,
          abstract: isHero
            ? 'Hospital operations leaders share audited outcomes from twelve months of deploying AI triage, staffing forecasts, and discharge coordination across regional health systems. Includes concrete metrics on clinician adoption, error rates, and ROI.'
            : `Practitioners from ${company} share real deployment outcomes, operational bottlenecks, and measurable lessons on ${title.toLowerCase()} across health systems.`,
          speakers: [
            {
              name: faker.person.fullName(),
              role: faker.helpers.arrayElement([
                'Chief Medical Information Officer',
                'VP of Clinical Operations',
                'Director of Health IT',
                'Principal Clinical Engineer',
              ]),
              company,
            },
          ],
          track,
          tags,
          format,
          level,
          roomId: room.id,
          roomName: room.name,
          roomLevel: room.level,
          roomCapacity: room.capacity,
          startTime,
          endTime,
          reservationRequired: false,
          finalInterestTarget,
          seededScannedAttendance,
        }
        db.sessions[id] = session
        seq++
      }
    }
  }

  // Tickets for HealthTech Forward 2026
  const tickets: TicketTypeRecord[] = [
    {
      id: 'tkt-ht26-full',
      eventId: event.id,
      name: 'Full Conference Pass',
      priceCents: 139500,
      quantity: 1100,
      sold: 980,
      salesEnd: localToUtcIso('2026-10-13', '09:00', timeZone),
      description: '3-day full pass for HealthTech Forward 2026.',
    },
    {
      id: 'tkt-ht26-day',
      eventId: event.id,
      name: 'Single Day Pass',
      priceCents: 59500,
      quantity: 250,
      sold: 224,
      salesEnd: localToUtcIso('2026-10-15', '12:00', timeZone),
      description: 'One-day conference access.',
    },
  ]
  for (const t of tickets) db.ticketTypes[t.id] = t

  // Seed 1,204 registrations for HealthTech Forward 2026
  for (let i = 1; i <= 1204; i++) {
    const firstName = faker.person.firstName()
    const lastName = faker.person.lastName()
    const company = faker.helpers.arrayElement(HEALTHTECH_COMPANIES)
    const ticket = i <= 980 ? tickets[0] : tickets[1]
    const reg: RegistrationRecord = {
      id: `reg-ht26-${i}`,
      eventId: event.id,
      firstName,
      lastName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@healthtech-attendee.example.com`,
      phone: `555-01${String(i % 100).padStart(2, '0')}`,
      company,
      jobTitle: faker.helpers.arrayElement([
        'VP Clinical Ops',
        'CMIO',
        'Health IT Director',
        'Care Delivery Manager',
        'Data Analyst',
      ]),
      ticketTypeId: ticket.id,
      ticketTypeName: ticket.name,
      addonIds: [],
      amountPaidCents: ticket.priceCents,
      status: 'checked_in',
      registeredAt: localToUtcIso('2026-08-20', '12:00', timeZone),
      checkedInAt: localToUtcIso('2026-10-13', '08:30', timeZone),
      badgeCode: `HT26-${1000 + i}`,
      badgePrinted: true,
      webPushOptIn: i % 5 === 0,
      remindersEnabled: true,
    }
    db.registrations[reg.id] = reg
  }
}

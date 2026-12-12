import { Faker, en } from '@faker-js/faker'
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

interface PortfolioSpec {
  id: string
  slug: string
  name: string
  startDate: string
  days: number
  city: string
  timeZone: string
  expectedAttendees: number
  trackCount: number
  accentColor: string
  seed: number
}

const PORTFOLIO_SPECS: PortfolioSpec[] = [
  { id: 'evt-sw-data-leaders', slug: 'data-leaders-exchange-2027', name: 'Data Leaders Exchange', startDate: '2027-01-26', days: 2, city: 'Denver, CO', timeZone: 'America/Denver', expectedAttendees: 450, trackCount: 3, accentColor: '#2563EB', seed: 20270126 },
  { id: 'evt-sw-retail-ops', slug: 'retail-ops-exchange-2027', name: 'Retail Ops Exchange', startDate: '2027-02-09', days: 2, city: 'Dallas, TX', timeZone: 'America/Chicago', expectedAttendees: 500, trackCount: 4, accentColor: '#EA580C', seed: 20270209 },
  { id: 'evt-sw-payments', slug: 'payments-innovation-day-2027', name: 'Payments Innovation Day', startDate: '2027-02-23', days: 2, city: 'Charlotte, NC', timeZone: 'America/New_York', expectedAttendees: 340, trackCount: 3, accentColor: '#0284C7', seed: 20270223 },
  { id: 'evt-sw-hr-tech', slug: 'hr-tech-roundtable-2027', name: 'HR Tech Roundtable', startDate: '2027-03-30', days: 2, city: 'Minneapolis, MN', timeZone: 'America/Chicago', expectedAttendees: 320, trackCount: 3, accentColor: '#7C3AED', seed: 20270330 },
  { id: 'evt-sw-cx-leaders', slug: 'cx-leaders-forum-2027', name: 'CX Leaders Forum', startDate: '2027-04-20', days: 2, city: 'Atlanta, GA', timeZone: 'America/New_York', expectedAttendees: 560, trackCount: 4, accentColor: '#0F766E', seed: 20270420 },
  { id: 'evt-sw-supply-chain', slug: 'supply-chain-live-2027', name: 'Supply Chain Live', startDate: '2027-05-04', days: 3, city: 'Chicago, IL', timeZone: 'America/Chicago', expectedAttendees: 800, trackCount: 5, accentColor: '#B45309', seed: 20270504 },
  { id: 'evt-sw-fintech', slug: 'fintech-frontier-2027', name: 'FinTech Frontier', startDate: '2027-06-08', days: 3, city: 'New York, NY', timeZone: 'America/New_York', expectedAttendees: 850, trackCount: 5, accentColor: '#1E40AF', seed: 20270608 },
  { id: 'evt-sw-clinical-ai', slug: 'clinical-ai-forum-2027', name: 'Clinical AI Forum', startDate: '2027-06-22', days: 2, city: 'Boston, MA', timeZone: 'America/New_York', expectedAttendees: 650, trackCount: 4, accentColor: '#0D9488', seed: 20270622 },
  { id: 'evt-sw-insurtech', slug: 'insurtech-forward-2027', name: 'InsurTech Forward', startDate: '2027-07-13', days: 2, city: 'Hartford, CT', timeZone: 'America/New_York', expectedAttendees: 520, trackCount: 4, accentColor: '#4338CA', seed: 20270713 },
  { id: 'evt-sw-manufacturing', slug: 'manufacturing-digital-2027', name: 'Manufacturing Digital', startDate: '2027-08-17', days: 2, city: 'Detroit, MI', timeZone: 'America/New_York', expectedAttendees: 580, trackCount: 4, accentColor: '#334155', seed: 20270817 },
  { id: 'evt-sw-cloud-sec', slug: 'cloud-security-summit-2027', name: 'Cloud Security Summit', startDate: '2027-09-14', days: 3, city: 'San Jose, CA', timeZone: 'America/Los_Angeles', expectedAttendees: 950, trackCount: 6, accentColor: '#1D4ED8', seed: 20270914 },
  { id: 'evt-sw-energy', slug: 'energy-transition-forum-2027', name: 'Energy Transition Forum', startDate: '2027-09-28', days: 2, city: 'Houston, TX', timeZone: 'America/Chicago', expectedAttendees: 400, trackCount: 3, accentColor: '#15803D', seed: 20270928 },
  { id: 'evt-sw-healthtech-2027', slug: 'healthtech-forward-2027', name: 'HealthTech Forward 2027', startDate: '2027-10-12', days: 3, city: 'Nashville, TN', timeZone: 'America/Chicago', expectedAttendees: 1250, trackCount: 7, accentColor: '#0D9488', seed: 20271012 },
  { id: 'evt-sw-govtech', slug: 'govtech-connect-2027', name: 'GovTech Connect', startDate: '2027-11-02', days: 2, city: 'Washington, DC', timeZone: 'America/New_York', expectedAttendees: 700, trackCount: 5, accentColor: '#1E3A8A', seed: 20271102 },
  { id: 'evt-sw-martech', slug: 'marketing-ops-summit-2027', name: 'Marketing Ops Summit', startDate: '2027-12-07', days: 2, city: 'San Diego, CA', timeZone: 'America/Los_Angeles', expectedAttendees: 460, trackCount: 4, accentColor: '#BE123C', seed: 20271207 },
]

function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12))
  return dt.toISOString().slice(0, 10)
}

export function seedSummitWorksPortfolio(db: MockDatabase): void {
  for (const spec of PORTFOLIO_SPECS) {
    const endDate = addDaysYmd(spec.startDate, spec.days - 1)
    const isCompleted = spec.startDate < '2027-03-01'
    const isDraft = spec.startDate >= '2027-09-01'
    const tracks = Array.from({ length: spec.trackCount }, (_, i) => `Track ${i + 1}: ${['Strategy', 'Operations', 'Architecture', 'Compliance', 'AI & Automation', 'Platform', 'Leadership'][i % 7]}`)

    const event: EventRecord = {
      id: spec.id,
      accountId: SUMMITWORKS_ACCOUNT_ID,
      slug: spec.slug,
      name: spec.name,
      city: spec.city,
      venueName: `${spec.city.split(',')[0]} Convention Center`,
      timeZone: spec.timeZone,
      startDate: spec.startDate,
      endDate,
      expectedAttendees: spec.expectedAttendees,
      trackCount: spec.trackCount,
      tracks,
      status: isCompleted ? 'completed' : isDraft ? 'draft' : 'upcoming',
      catalogStatus: isCompleted ? 'published' : isDraft ? 'draft' : 'scheduled',
      catalogPublishedAt: isDraft
        ? null
        : localToUtcIso(addDaysYmd(spec.startDate, -28), '09:00', spec.timeZone),
      emailSenderName: `${spec.name} Team (SummitWorks)`,
      brandingAccentColor: spec.accentColor,
      brandingLogoText: spec.name.toUpperCase(),
      lazyCatalog: true,
      catalogGenerated: false,
      summaryRegistrationCount: isCompleted
        ? Math.round(spec.expectedAttendees * 1.04)
        : isDraft
          ? Math.round(spec.expectedAttendees * 0.14)
          : Math.round(spec.expectedAttendees * 0.58),
      seed: spec.seed,
    }
    db.events[event.id] = event
  }
}

/**
 * Generates a deterministic catalog (rooms, sessions, tickets, sample registrations)
 * the first time a portfolio event is opened.
 */
export function ensureLazyCatalogGenerated(db: MockDatabase, eventId: string): boolean {
  const event = db.events[eventId]
  if (!event || !event.lazyCatalog || event.catalogGenerated) {
    return false
  }

  const faker = new Faker({ locale: [en] })
  faker.seed(event.seed)

  const roomCapacities = [320, 220, 160, 120, 100, 90, 80]
  const rooms: VenueRoom[] = Array.from({ length: Math.max(3, event.trackCount) }, (_, i) => {
    const room: VenueRoom = {
      id: `room-${event.id}-${i + 1}`,
      eventId: event.id,
      name: i === 0 ? 'Main Ballroom' : `Room ${200 + i}`,
      level: i === 0 ? 'L2' : 'L1',
      capacity: roomCapacities[i % roomCapacities.length],
    }
    db.rooms[room.id] = room
    return room
  })

  const start = new Date(`${event.startDate}T12:00:00Z`)
  const end = new Date(`${event.endDate}T12:00:00Z`)
  const dayCount = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400_000) + 1)
  const slots = ['09:30', '11:00', '13:30', '15:00']
  const topicWords = [
    'Operationalizing',
    'Scaling',
    'Modernizing',
    'Benchmarking',
    'Governing',
    'Simplifying',
    'Automating',
  ]
  const nouns = [
    'Enterprise Workflows',
    'Platform Reliability',
    'Team Operating Models',
    'Cross-Functional Metrics',
    'Risk & Compliance Controls',
    'Customer Experience',
    'Cost Discipline',
  ]

  let seq = 1
  for (let d = 0; d < dayCount; d++) {
    const dayStr = addDaysYmd(event.startDate, d)
    for (const slot of slots) {
      for (let tIdx = 0; tIdx < event.tracks.length; tIdx++) {
        const room = rooms[tIdx % rooms.length]
        const format: SessionFormat = faker.helpers.arrayElement(['Talk', 'Talk', 'Workshop', 'Panel'])
        const level: SessionLevel = faker.helpers.arrayElement(['Intro', 'Intermediate', 'Advanced'])
        const startTime = localToUtcIso(dayStr, slot, event.timeZone)
        const endTime = addMinutesUtc(startTime, format === 'Workshop' ? 65 : 50)
        const title = `${faker.helpers.arrayElement(topicWords)} ${faker.helpers.arrayElement(nouns)} in ${event.name.split(' ')[0]}`
        const company = faker.company.name()
        const target = faker.number.int({ min: 18, max: Math.min(room.capacity + 25, 160) })

        const session: SessionRecord = {
          id: `${event.id.toUpperCase().slice(4, 10)}-S${String(seq).padStart(3, '0')}`,
          eventId: event.id,
          title,
          abstract: `Practitioners from ${company} share field-tested approaches, architecture trade-offs, and metrics for ${title.toLowerCase()}.`,
          speakers: [
            {
              name: faker.person.fullName(),
              role: faker.person.jobTitle(),
              company,
            },
          ],
          track: event.tracks[tIdx],
          tags: [level.toLowerCase(), event.tracks[tIdx].toLowerCase().split(':')[0].trim()],
          format,
          level,
          roomId: room.id,
          roomName: room.name,
          roomLevel: room.level,
          roomCapacity: room.capacity,
          startTime,
          endTime,
          reservationRequired: false,
          finalInterestTarget: target,
          seededScannedAttendance: Math.round(target * faker.number.float({ min: 0.8, max: 1.02 })),
        }
        db.sessions[session.id] = session
        seq++
      }
    }
  }

  const ticket: TicketTypeRecord = {
    id: `tkt-${event.id}-full`,
    eventId: event.id,
    name: 'Full Conference Pass',
    priceCents: 129500,
    quantity: Math.round(event.expectedAttendees * 1.15),
    sold: event.summaryRegistrationCount ?? Math.round(event.expectedAttendees * 0.5),
    salesEnd: localToUtcIso(event.startDate, '09:00', event.timeZone),
    description: `Full access pass to ${event.name}.`,
  }
  db.ticketTypes[ticket.id] = ticket

  // Seed deterministic registrations (capped at 120 records for crisp browser memory while matching summary count)
  const regCount = Math.min(event.summaryRegistrationCount ?? 60, 120)
  for (let i = 1; i <= regCount; i++) {
    const firstName = faker.person.firstName()
    const lastName = faker.person.lastName()
    const reg: RegistrationRecord = {
      id: `reg-${event.id}-${i}`,
      eventId: event.id,
      firstName,
      lastName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@portfolio-attendee.example.com`,
      phone: `555-01${String(i % 100).padStart(2, '0')}`,
      company: faker.company.name(),
      jobTitle: faker.person.jobTitle(),
      ticketTypeId: ticket.id,
      ticketTypeName: ticket.name,
      addonIds: [],
      amountPaidCents: ticket.priceCents,
      status: event.status === 'completed' ? 'checked_in' : 'confirmed',
      registeredAt: localToUtcIso(addDaysYmd(event.startDate, -35 + (i % 25)), '13:00', event.timeZone),
      checkedInAt:
        event.status === 'completed'
          ? localToUtcIso(event.startDate, '08:30', event.timeZone)
          : undefined,
      badgeCode: `${event.id.slice(4, 8).toUpperCase()}-${1000 + i}`,
      webPushOptIn: i % 5 === 0,
      remindersEnabled: true,
    }
    db.registrations[reg.id] = reg
  }

  event.catalogGenerated = true
  return true
}

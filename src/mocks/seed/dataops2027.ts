import { faker } from '@faker-js/faker/locale/en'
import type { Faker } from '@faker-js/faker'
import Papa from 'papaparse'
import draftAgendaCsv from '@/mocks/fixtures/dataops-summit-2027-draft-agenda.csv?raw'
import { DATAOPS_2027_SESSION_DETAILS } from '@/mocks/fixtures/dataops-summit-2027-details'
import { addMinutesUtc, floorTo15MinUtc, localToUtcIso } from '@/lib/time'
import { PRIYANKA_ATTENDEE_ID } from '@/prototype/personas'
import type {
  AnnouncementRecord,
  DiscountCodeRecord,
  EventRecord,
  MockDatabase,
  OutboxMessageRecord,
  PayoutRecord,
  RegistrationQuestionRecord,
  RegistrationRecord,
  SessionFormat,
  SessionLevel,
  SessionRecord,
  StaffDeviceRecord,
  StarRecord,
  TicketAddonRecord,
  TicketTypeRecord,
  VenueRoom,
} from '@/mocks/db/schema'

export const DATAOPS_EVENT_ID = 'evt-dataops-2027'
export const SUMMITWORKS_ACCOUNT_ID = 'acct-summitworks'
export { PRIYANKA_ATTENDEE_ID } from '@/prototype/personas'

export const PRIYANKA_STARRED_SESSION_IDS = [
  'DO27-001',
  'DO27-003',
  'DO27-007',
  'DO27-013',
  'DO27-019',
  'DO27-037',
  'DO27-043',
  'DO27-051',
  'DO27-061',
  'DO27-067',
  'DO27-085',
  'DO27-091',
] as const

interface CsvRow {
  session_id: string
  date: string
  start_time: string
  track: string
  title: string
  format: string
  level: string
  speaker_company: string
  room: string
  room_capacity: string
}

const DATAOPS_ROOMS: Omit<VenueRoom, 'eventId'>[] = [
  { id: 'room-do27-ballroom-d', name: 'Ballroom D', level: 'L4', capacity: 450 },
  { id: 'room-do27-ballroom-e', name: 'Ballroom E', level: 'L4', capacity: 350 },
  { id: 'room-do27-18a', name: 'Room 18A', level: 'L3', capacity: 220 },
  { id: 'room-do27-18b', name: 'Room 18B', level: 'L3', capacity: 180 },
  { id: 'room-do27-17', name: 'Room 17', level: 'L3', capacity: 150 },
  { id: 'room-do27-16a', name: 'Room 16A', level: 'L3', capacity: 120 },
  { id: 'room-do27-16b', name: 'Room 16B', level: 'L3', capacity: 120 },
  { id: 'room-do27-12', name: 'Room 12', level: 'L1', capacity: 100 },
  { id: 'room-do27-10a', name: 'Room 10A', level: 'L1', capacity: 80 },
  { id: 'room-do27-10b', name: 'Room 10B', level: 'L1', capacity: 80 },
  // Four free rooms for room moves
  { id: 'room-do27-19a', name: 'Room 19A', level: 'L3', capacity: 250 },
  { id: 'room-do27-19b', name: 'Room 19B', level: 'L3', capacity: 250 },
  { id: 'room-do27-14', name: 'Room 14', level: 'L1', capacity: 150 },
  { id: 'room-do27-11', name: 'Room 11', level: 'L1', capacity: 100 },
]

const DATAOPS_JOB_TITLES = [
  'Senior Data Engineer',
  'Staff Data Engineer',
  'Analytics Lead',
  'Data Platform Manager',
  'Chief Data Officer',
  'Head of Data Engineering',
  'Principal Analytics Engineer',
  'ML Platform Engineer',
  'VP of Data & Analytics',
  'Director of Business Intelligence',
  'Data Governance Lead',
  'Cloud Data Architect',
]

const DATAOPS_COMPANIES = [
  'Halvorsen Freight',
  'Meridian Logistics',
  'Redwood Financial',
  'Clearwater Health',
  'Ironbridge Manufacturing',
  'Canyon Retail Group',
  'Silverline Insurance',
  'Harborview Bio',
  'Summit Energy Partners',
  'Cedar Creek Media',
  'Alderbrook Bank',
  'Beacon Mobility',
  'Cobalt Telecom',
  'Linden Commerce',
  'Westwind Aerospace',
  'Northstar Foods',
  'Copperfield Rail',
  'Marigold Pharma',
]

/**
 * Compute deterministic final Interest targets across the 96 DataOps sessions:
 * - Average ~75 per session
 * - ~15% end above room capacity (mostly AI & ML in Production and Data Engineering in 80-150 seat rooms)
 * - ~20% end below 40% of capacity (mostly Ballroom D & E)
 */
function computeFinalInterestTarget(
  row: CsvRow,
  capacity: number,
  faker: Faker,
  hotSessions: Set<string>,
  quietSessions: Set<string>,
): { finalInterest: number; scanned: number } {
  // Explicitly ensure hero session DO27-051 ("AI cost control", Room 10B, 80 seats) is clearly over capacity
  if (row.session_id === 'DO27-051') {
    return { finalInterest: 134, scanned: 118 }
  }
  if (row.session_id === 'DO27-003') {
    return { finalInterest: 152, scanned: 138 }
  }
  if (row.session_id === 'DO27-007') {
    return { finalInterest: 108, scanned: 96 }
  }
  if (row.session_id === 'DO27-067') {
    return { finalInterest: 114, scanned: 104 }
  }

  let finalInterest: number
  const isHot = hotSessions.has(row.session_id)
  const isQuiet = quietSessions.has(row.session_id)
  if (isHot) {
    const mult = faker.number.float({ min: 1.12, max: 1.32 })
    finalInterest = Math.round(capacity * mult)
  } else if (isQuiet) {
    const mult = faker.number.float({ min: 0.12, max: 0.29 })
    finalInterest = Math.round(capacity * mult)
  } else {
    const minimum = Math.max(35, Math.ceil(capacity * 0.4))
    finalInterest = faker.number.int({ min: minimum, max: Math.min(capacity - 3, minimum + 17) })
  }

  const noise = faker.number.float({ min: 0.92, max: 1.05 })
  const expected = Math.round(finalInterest * noise)
  const scanned = isHot || isQuiet ? expected : Math.max(Math.ceil(capacity * 0.4), Math.min(capacity, expected))

  return { finalInterest, scanned }
}

export function seedDataOps2027(db: MockDatabase): void {
  faker.seed(20270316)

  const timeZone = 'America/Chicago'
  const catalogPublishedAt = localToUtcIso('2027-02-15', '09:00', timeZone)

  const event: EventRecord = {
    id: DATAOPS_EVENT_ID,
    accountId: SUMMITWORKS_ACCOUNT_ID,
    slug: 'dataops-summit-2027',
    name: 'DataOps Summit 2027',
    city: 'Austin, TX',
    venueName: 'Austin Convention Center',
    timeZone,
    startDate: '2027-03-16',
    endDate: '2027-03-18',
    expectedAttendees: 1100,
    trackCount: 6,
    tracks: [
      'Data Engineering',
      'Analytics & BI',
      'AI & ML in Production',
      'Governance & Privacy',
      'Data Leadership',
      'Platform & Cost',
    ],
    status: 'upcoming',
    catalogStatus: 'published',
    catalogPublishedAt,
    emailSenderName: 'DataOps Summit Team (SummitWorks)',
    brandingAccentColor: '#1D4ED8',
    brandingLogoText: 'DATAOPS SUMMIT 2027',
    seed: 20270316,
  }
  db.events[event.id] = event

  const roomByName = new Map<string, VenueRoom>()
  for (const r of DATAOPS_ROOMS) {
    const room: VenueRoom = { ...r, eventId: event.id }
    db.rooms[room.id] = room
    roomByName.set(room.name, room)
  }

  // Parse verbatim CSV
  const parsed = Papa.parse<CsvRow>(draftAgendaCsv.trim(), {
    header: true,
    skipEmptyLines: true,
  })
  if (parsed.errors.length || parsed.data.length !== 96) throw new Error('Invalid DataOps draft agenda fixture.')
  const fixedHot = new Set(['DO27-003', 'DO27-007', 'DO27-051', 'DO27-067'])
  const hotCandidates = parsed.data.filter((row) =>
    !fixedHot.has(row.session_id) && Number(row.room_capacity) <= 150 &&
    (row.track === 'AI & ML in Production' || row.track === 'Data Engineering'))
  const hotSessions = new Set([...fixedHot, ...faker.helpers.arrayElements(hotCandidates, 10).map((row) => row.session_id)])
  const ballrooms = parsed.data.filter((row) => row.room.startsWith('Ballroom'))
  const quietSessions = new Set([
    ...ballrooms,
    ...faker.helpers.arrayElements(parsed.data.filter((row) => row.room === 'Room 18A'), 19 - ballrooms.length),
  ].map((row) => row.session_id))

  for (const row of parsed.data) {
    const room = roomByName.get(row.room)
    const capacity = Number(row.room_capacity)
    const durationMin = row.format === 'Workshop' ? 65 : 50
    const startTime = localToUtcIso(row.date, row.start_time, timeZone)
    const endTime = addMinutesUtc(startTime, durationMin)
    const detail = DATAOPS_2027_SESSION_DETAILS[row.session_id]
    if (!room || !capacity || !detail) throw new Error(`Missing DataOps fixture details for ${row.session_id}.`)
    const { finalInterest, scanned } = computeFinalInterestTarget(row, capacity, faker, hotSessions, quietSessions)

    const session: SessionRecord = {
      id: row.session_id,
      eventId: event.id,
      title: row.title,
      abstract: detail.abstract,
      speakers: detail.speakers,
      track: row.track,
      tags: detail.tags,
      format: row.format as SessionFormat,
      level: row.level as SessionLevel,
      roomId: room.id,
      roomName: row.room,
      roomLevel: room.level,
      roomCapacity: capacity,
      startTime,
      endTime,
      reservationRequired: false,
      finalInterestTarget: finalInterest,
      seededScannedAttendance: scanned,
    }
    db.sessions[session.id] = session
  }

  // Ticket types
  const tickets: TicketTypeRecord[] = [
    {
      id: 'tkt-do27-early',
      eventId: event.id,
      name: 'Early Bird Full Pass',
      priceCents: 129500,
      quantity: 500,
      sold: 468,
      salesEnd: localToUtcIso('2027-01-15', '23:59', timeZone),
      description: 'All 3 conference days, keynotes, sessions, and expo hall.',
    },
    {
      id: 'tkt-do27-full',
      eventId: event.id,
      name: 'Full Conference Pass',
      priceCents: 159500,
      quantity: 650,
      sold: 512,
      salesEnd: localToUtcIso('2027-03-16', '09:00', timeZone),
      description: 'Full access to all 6 tracks, workshops, and networking receptions.',
    },
    {
      id: 'tkt-do27-day',
      eventId: event.id,
      name: 'Day Pass',
      priceCents: 69500,
      quantity: 200,
      sold: 102,
      salesEnd: localToUtcIso('2027-03-18', '12:00', timeZone),
      description: 'Single-day pass valid for Tuesday, Wednesday, or Thursday.',
    },
    {
      id: 'tkt-do27-speaker',
      eventId: event.id,
      name: 'Speaker',
      priceCents: 0,
      quantity: 120,
      sold: 58,
      salesEnd: localToUtcIso('2027-03-16', '09:00', timeZone),
      description: 'Complimentary pass for confirmed DataOps Summit 2027 speakers.',
    },
    {
      id: 'tkt-do27-sponsor',
      eventId: event.id,
      name: 'Sponsor Staff',
      priceCents: 0,
      quantity: 80,
      sold: 40,
      salesEnd: localToUtcIso('2027-03-16', '09:00', timeZone),
      description: 'Complimentary exhibitor and booth staff badge.',
    },
  ]
  for (const t of tickets) db.ticketTypes[t.id] = t

  // Add-ons
  const addons: TicketAddonRecord[] = [
    {
      id: 'addon-do27-dinner',
      eventId: event.id,
      name: 'Networking Dinner',
      priceCents: 9500,
      isMeal: true,
    },
    {
      id: 'addon-do27-lunch',
      eventId: event.id,
      name: 'Workshop Lunch',
      priceCents: 3500,
      isMeal: true,
    },
  ]
  for (const a of addons) db.addons[a.id] = a

  // Discount codes
  const codes: DiscountCodeRecord[] = [
    {
      id: 'disc-do27-alumni',
      eventId: event.id,
      code: 'SWALUMNI15',
      percentOff: 15,
      appliesToTicketTypeIds: ['tkt-do27-full'],
      usageLimit: 200,
      usedCount: 118,
    },
    {
      id: 'disc-do27-team5',
      eventId: event.id,
      code: 'TEAM5',
      percentOff: 10,
      appliesToTicketTypeIds: ['tkt-do27-early', 'tkt-do27-full', 'tkt-do27-day'],
      usageLimit: 300,
      usedCount: 84,
      minQuantity: 5,
    },
    {
      id: 'disc-do27-speaker',
      eventId: event.id,
      code: 'SPEAKERCOMP',
      percentOff: 100,
      appliesToTicketTypeIds: ['tkt-do27-speaker'],
      usageLimit: 120,
      usedCount: 58,
    },
  ]
  for (const c of codes) db.discountCodes[c.id] = c

  // Registration questions
  const questions: RegistrationQuestionRecord[] = [
    {
      id: 'q-do27-role',
      eventId: event.id,
      label: 'Primary functional area',
      type: 'select',
      required: true,
      options: ['Data Engineering', 'Analytics & BI', 'AI / ML', 'Governance', 'Leadership', 'Platform'],
    },
    {
      id: 'q-do27-dietary',
      eventId: event.id,
      label: 'Dietary requirements',
      type: 'text',
      required: false,
      showIfAnyAddonIds: ['addon-do27-dinner', 'addon-do27-lunch'],
    },
    {
      id: 'q-do27-accessibility',
      eventId: event.id,
      label: 'Accessibility accommodations (optional)',
      type: 'text',
      required: false,
    },
  ]
  for (const q of questions) db.registrationQuestions[q.id] = q

  // Seed Priyanka Shah first
  const priyankaReg: RegistrationRecord = {
    id: PRIYANKA_ATTENDEE_ID,
    eventId: event.id,
    firstName: 'Priyanka',
    lastName: 'Shah',
    email: 'priyanka.shah@halvorsen-freight.example.com',
    phone: '555-0142',
    company: 'Halvorsen Freight',
    jobTitle: 'Senior Data Engineer',
    ticketTypeId: 'tkt-do27-full',
    ticketTypeName: 'Full Conference Pass',
    addonIds: ['addon-do27-lunch'],
    dietaryRequirements: 'Vegetarian',
    amountPaidCents: 163000,
    status: 'confirmed',
    registeredAt: localToUtcIso('2027-01-22', '14:18', timeZone),
    checkedInAt: localToUtcIso('2027-03-16', '08:42', timeZone),
    badgeCode: 'DO27-1001',
    badgePrinted: true,
    webPushOptIn: true,
    remindersEnabled: true,
  }
  db.registrations[priyankaReg.id] = priyankaReg

  // Seed Priyanka's exact 12 stars
  for (let i = 0; i < PRIYANKA_STARRED_SESSION_IDS.length; i++) {
    const sid = PRIYANKA_STARRED_SESSION_IDS[i]
    const starId = `star-priyanka-${sid}`
    const star: StarRecord = {
      id: starId,
      eventId: event.id,
      sessionId: sid,
      attendeeId: PRIYANKA_ATTENDEE_ID,
      createdAt: addMinutesUtc(localToUtcIso('2027-02-18', '19:10', timeZone), i * 3),
      reminderEnabled: true,
    }
    db.stars[starId] = star
  }

  // Generate remaining 1,179 registrations between 2026-10-01 and 2027-03-15
  // Curve peaks before early-bird deadline (Jan 15) and again in the final 3 weeks (Feb 23 - Mar 15)
  const startWindowMs = new Date('2026-10-01T14:00:00Z').getTime()
  const earlyBirdEndMs = new Date('2027-01-15T23:59:00Z').getTime()
  const finalEndMs = new Date('2027-03-15T22:00:00Z').getTime()

  const ticketBuckets: { ticket: TicketTypeRecord; count: number; startMs: number; endMs: number; peakLate: boolean }[] = [
    { ticket: tickets[0], count: 468, startMs: startWindowMs, endMs: earlyBirdEndMs, peakLate: true },
    { ticket: tickets[1], count: 511, startMs: earlyBirdEndMs + 3600_000, endMs: finalEndMs, peakLate: true },
    { ticket: tickets[2], count: 102, startMs: new Date('2027-01-20T14:00:00Z').getTime(), endMs: finalEndMs, peakLate: true },
    { ticket: tickets[3], count: 58, startMs: new Date('2026-11-15T14:00:00Z').getTime(), endMs: new Date('2027-02-10T20:00:00Z').getTime(), peakLate: false },
    { ticket: tickets[4], count: 40, startMs: new Date('2026-12-01T14:00:00Z').getTime(), endMs: new Date('2027-03-01T20:00:00Z').getTime(), peakLate: false },
  ]

  let seq = 1002
  for (const bucket of ticketBuckets) {
    for (let i = 0; i < bucket.count; i++) {
      const firstName = faker.person.firstName()
      const lastName = faker.person.lastName()
      const company = faker.helpers.arrayElement(DATAOPS_COMPANIES)
      const domain = company.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      const id = `reg-do27-${seq}`
      const u = faker.number.float({ min: 0, max: 1 })
      // Bias toward end of each window to create early-bird peak and last-3-weeks peak
      const skewed = bucket.peakLate ? Math.pow(u, 0.55) : u
      const regMs = Math.round(bucket.startMs + skewed * (bucket.endMs - bucket.startMs))
      const registeredAt = new Date(regMs).toISOString()

      const willCancel = faker.number.float({ min: 0, max: 1 }) < 0.015
      const willCheckIn = !willCancel && faker.number.float({ min: 0, max: 1 }) < 0.945
      const checkInDay = faker.helpers.arrayElement(['2027-03-16', '2027-03-16', '2027-03-16', '2027-03-17'])
      const checkInMinOffset = faker.number.int({ min: 0, max: 145 })
      const checkedInAt = willCheckIn
        ? addMinutesUtc(localToUtcIso(checkInDay, '08:00', timeZone), checkInMinOffset)
        : undefined

      const hasDinner = faker.number.float({ min: 0, max: 1 }) < 0.28
      const hasLunch = faker.number.float({ min: 0, max: 1 }) < 0.42
      const addonIds: string[] = []
      if (hasDinner) addonIds.push('addon-do27-dinner')
      if (hasLunch) addonIds.push('addon-do27-lunch')

      const usedAlumni = bucket.ticket.id === 'tkt-do27-full' && i < 118
      const baseAmount = usedAlumni
        ? Math.round(bucket.ticket.priceCents * 0.85)
        : bucket.ticket.priceCents
      const addonAmount = (hasDinner ? 9500 : 0) + (hasLunch ? 3500 : 0)

      const reg: RegistrationRecord = {
        id,
        eventId: event.id,
        firstName,
        lastName,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${seq}@${domain}.example.com`,
        phone: `555-01${String(seq % 100).padStart(2, '0')}`,
        company,
        jobTitle: faker.helpers.arrayElement(DATAOPS_JOB_TITLES),
        ticketTypeId: bucket.ticket.id,
        ticketTypeName: bucket.ticket.name,
        addonIds,
        dietaryRequirements:
          addonIds.length > 0 && faker.number.float({ min: 0, max: 1 }) < 0.22
            ? faker.helpers.arrayElement(['Vegetarian', 'Gluten-free', 'Dairy-free', 'Vegan', 'Nut allergy'])
            : undefined,
        discountCode: usedAlumni ? 'SWALUMNI15' : undefined,
        amountPaidCents: willCancel ? 0 : baseAmount + addonAmount,
        status: willCancel ? 'cancelled' : 'confirmed',
        registeredAt,
        checkedInAt,
        badgeCode: `DO27-${seq}`,
        badgePrinted: willCheckIn,
        webPushOptIn: faker.number.float({ min: 0, max: 1 }) < 0.2,
        remindersEnabled: faker.number.float({ min: 0, max: 1 }) < 0.65,
      }
      db.registrations[id] = reg
      seq++
    }
  }

  const agendaUsers = Object.values(db.registrations)
    .filter((reg) => reg.eventId === event.id && reg.id !== PRIYANKA_ATTENDEE_ID && reg.status === 'confirmed')
    .sort((a, b) => a.registeredAt.localeCompare(b.registeredAt))
    .slice(0, 613)
  const publishAt = Date.parse(catalogPublishedAt)
  for (const [index, session] of Object.values(db.sessions).entries()) {
    const eligibleCount = session.finalInterestTarget - Number(PRIYANKA_STARRED_SESSION_IDS.some((id) => id === session.id))
    const duration = Date.parse(floorTo15MinUtc(session.startTime)) - publishAt
    for (let i = 0; i < eligibleCount; i++) {
      const attendee = agendaUsers[(index * 53 + i) % agendaUsers.length]
      const rampTime = new Date(publishAt + duration * Math.pow((i + 1) / eligibleCount, 1 / 0.73)).toISOString()
      const id = `star-${attendee.id}-${session.id}`
      db.stars[id] = {
        id, eventId: event.id, sessionId: session.id, attendeeId: attendee.id,
        createdAt: rampTime < attendee.registeredAt ? attendee.registeredAt : rampTime,
        reminderEnabled: false,
      }
    }
  }

  // Staff devices (App v6.4)
  const devices: StaffDeviceRecord[] = [
    {
      id: 'dev-room-18a',
      eventId: event.id,
      name: 'Scanner-18A-01',
      staffName: 'Chris Novak',
      staffCode: 'DATAOPS-18A',
      assignedRoomId: 'room-do27-18a',
      assignedRoomName: 'Room 18A',
      appVersion: '6.4',
      lastSyncAt: localToUtcIso('2027-03-01', '16:40', timeZone),
      unsentScans: 0,
    },
    {
      id: 'dev-room-18b',
      eventId: event.id,
      name: 'Scanner-18B-01',
      staffName: 'Morgan Ellis',
      staffCode: 'DATAOPS-18B',
      assignedRoomId: 'room-do27-18b',
      assignedRoomName: 'Room 18B',
      appVersion: '6.4',
      lastSyncAt: localToUtcIso('2027-03-01', '16:38', timeZone),
      unsentScans: 0,
    },
    {
      id: 'dev-ballroom-d',
      eventId: event.id,
      name: 'Scanner-BallroomD-01',
      staffName: 'Devon Ortiz',
      staffCode: 'DATAOPS-BLD',
      assignedRoomId: 'room-do27-ballroom-d',
      assignedRoomName: 'Ballroom D',
      appVersion: '6.4',
      lastSyncAt: localToUtcIso('2027-03-01', '16:35', timeZone),
      unsentScans: 0,
    },
    {
      id: 'dev-room-10b',
      eventId: event.id,
      name: 'Scanner-10B-01',
      staffName: 'Taylor Kim',
      staffCode: 'DATAOPS-10B',
      assignedRoomId: 'room-do27-10b',
      assignedRoomName: 'Room 10B',
      appVersion: '6.4',
      lastSyncAt: localToUtcIso('2027-03-01', '16:32', timeZone),
      unsentScans: 0,
    },
    {
      id: 'dev-room-16a',
      eventId: event.id,
      name: 'Scanner-16A-01',
      staffName: 'Samira Patel',
      staffCode: 'DATAOPS-16A',
      assignedRoomId: 'room-do27-16a',
      assignedRoomName: 'Room 16A',
      appVersion: '6.4',
      lastSyncAt: localToUtcIso('2027-03-01', '16:28', timeZone),
      unsentScans: 0,
    },
  ]
  for (const d of devices) db.devices[d.id] = d

  // Seed initial announcements
  const ann1: AnnouncementRecord = {
    id: 'ann-do27-1',
    eventId: event.id,
    subject: 'Agenda planning is now open for DataOps Summit 2027',
    body: 'All 96 sessions across 6 tracks are live in the Attendee Portal. Star the sessions you plan to attend to build My Agenda and export them to your calendar.',
    audience: 'everyone',
    audienceLabel: 'Everyone',
    channels: ['email', 'web_push'],
    status: 'sent',
    createdAt: localToUtcIso('2027-02-15', '09:05', timeZone),
    sentAt: localToUtcIso('2027-02-15', '09:05', timeZone),
    recipientCount: 842,
  }
  const ann2: AnnouncementRecord = {
    id: 'ann-do27-2',
    eventId: event.id,
    subject: 'Badge pickup & Austin Convention Center arrival info',
    body: 'Registration desks on Level 1 open Tuesday 16 March at 08:00 CT. Have your QR code ready in the Attendee Portal for quick badge printing.',
    audience: 'everyone',
    audienceLabel: 'Everyone',
    channels: ['email'],
    status: 'sent',
    createdAt: localToUtcIso('2027-03-01', '10:00', timeZone),
    sentAt: localToUtcIso('2027-03-01', '10:00', timeZone),
    recipientCount: 995,
  }
  db.announcements[ann1.id] = ann1
  db.announcements[ann2.id] = ann2

  // Seed initial Outbox messages matching past announcements
  const out1: OutboxMessageRecord = {
    id: 'out-do27-ann-1-email',
    eventId: event.id,
    eventName: event.name,
    category: 'announcement',
    channel: 'email',
    sentAt: ann1.sentAt!,
    recipientCount: 842,
    recipientSummary: 'All registered attendees (842)',
    subject: ann1.subject,
    body: ann1.body,
    includesAttendeeIds: [PRIYANKA_ATTENDEE_ID],
  }
  const out2: OutboxMessageRecord = {
    id: 'out-do27-ann-2-email',
    eventId: event.id,
    eventName: event.name,
    category: 'announcement',
    channel: 'email',
    sentAt: ann2.sentAt!,
    recipientCount: 995,
    recipientSummary: 'All registered attendees (995)',
    subject: ann2.subject,
    body: ann2.body,
    includesAttendeeIds: [PRIYANKA_ATTENDEE_ID],
  }
  db.outbox[out1.id] = out1
  db.outbox[out2.id] = out2

  // Payouts (spanning before and after 1 Oct 2026 to demonstrate the fee column split!)
  const payouts: PayoutRecord[] = [
    {
      id: 'pay-sw-2026-08',
      eventId: 'evt-healthtech-2026',
      eventName: 'HealthTech Forward 2026',
      accountId: SUMMITWORKS_ACCOUNT_ID,
      payoutDate: '2026-08-31',
      grossCents: 41200000,
      stripeFeesCents: 1194800,
      eventflowFeesCents: 618000,
      refundsCents: 520000,
      netCents: 38867200,
      status: 'paid',
    },
    {
      id: 'pay-sw-2026-09',
      eventId: 'evt-healthtech-2026',
      eventName: 'HealthTech Forward 2026',
      accountId: SUMMITWORKS_ACCOUNT_ID,
      payoutDate: '2026-09-28',
      grossCents: 58900000,
      stripeFeesCents: 1708100,
      eventflowFeesCents: 883500,
      refundsCents: 740000,
      netCents: 55568400,
      status: 'paid',
    },
    {
      id: 'pay-sw-2026-10',
      eventId: 'evt-healthtech-2026',
      eventName: 'HealthTech Forward 2026',
      accountId: SUMMITWORKS_ACCOUNT_ID,
      payoutDate: '2026-10-20',
      grossCents: 32600000,
      stripeFeesCents: 945400,
      eventflowFeesCents: 489000,
      refundsCents: 310000,
      netCents: 30855600,
      status: 'paid',
    },
    {
      id: 'pay-sw-2027-01',
      eventId: event.id,
      eventName: event.name,
      accountId: SUMMITWORKS_ACCOUNT_ID,
      payoutDate: '2027-01-20',
      grossCents: 62450000,
      stripeFeesCents: 1811050,
      eventflowFeesCents: 936750,
      refundsCents: 647500,
      netCents: 59054700,
      status: 'paid',
    },
    {
      id: 'pay-sw-2027-02',
      eventId: event.id,
      eventName: event.name,
      accountId: SUMMITWORKS_ACCOUNT_ID,
      payoutDate: '2027-02-22',
      grossCents: 48200000,
      stripeFeesCents: 1397800,
      eventflowFeesCents: 723000,
      refundsCents: 478500,
      netCents: 45600700,
      status: 'paid',
    },
  ]
  for (const p of payouts) db.payouts[p.id] = p
}

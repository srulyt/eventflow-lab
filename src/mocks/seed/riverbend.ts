import { Faker, en } from '@faker-js/faker'
import { addMinutesUtc, localToUtcIso } from '@/lib/time'
import type {
  AccountRecord,
  AnnouncementRecord,
  EventRecord,
  MockDatabase,
  PayoutRecord,
  RegistrationQuestionRecord,
  RegistrationRecord,
  SessionFormat,
  SessionRecord,
  StarRecord,
  TicketTypeRecord,
  VenueRoom,
  WaitlistEntryRecord,
} from '@/mocks/db/schema'

export const RIVERBEND_ACCOUNT_ID = 'acct-riverbend'
export const RIVERBEND_ANNUAL_EVENT_ID = 'evt-riverbend-annual-2027'
export const RIVERBEND_BREAKFAST_EVENT_ID = 'evt-riverbend-breakfast-2027'
export const RIVERBEND_GOLF_EVENT_ID = 'evt-riverbend-golf-2027'

const LOCAL_BUSINESSES = [
  'Riverbend Hardware & Supply',
  'Cedar Valley Credit Union',
  'Prairie Creek Bakery',
  'Heartland Printing Co.',
  'Oak Street Dental',
  'Valley View Realty',
  'Midwest Ag Equipment',
  'Clearwater Insurance Agency',
  'Riverfront Auto Group',
  'Benson & Cole CPAs',
  'Maple Grove Landscaping',
  'Fox Valley Logistics',
]

export function seedRiverbend(db: MockDatabase): void {
  const faker = new Faker({ locale: [en] })
  faker.seed(20270422)

  const timeZone = 'America/Chicago'

  const account: AccountRecord = {
    id: RIVERBEND_ACCOUNT_ID,
    name: 'Riverbend Chamber of Commerce',
    city: 'Riverbend, IL',
    segment: 'small',
    plan: 'pro',
    customerSince: 2019,
    hasSessionScan: false,
    hasReservationsAddon: false,
    team: [
      {
        id: 'usr-tom',
        name: 'Tom Becker',
        email: 'tom.becker@riverbendchamber.example.com',
        role: 'admin',
        title: 'Executive Director',
      },
      {
        id: 'usr-deb',
        name: 'Deb Miller',
        email: 'deb.miller@riverbendchamber.example.com',
        role: 'staff',
        title: 'Membership Coordinator (part-time)',
      },
    ],
  }
  db.accounts[account.id] = account

  // 1. Annual Meeting and Business Expo 2027
  const annualEvent: EventRecord = {
    id: RIVERBEND_ANNUAL_EVENT_ID,
    accountId: account.id,
    slug: 'riverbend-annual-meeting-2027',
    name: 'Annual Meeting and Business Expo 2027',
    city: 'Riverbend, IL',
    venueName: 'The Riverbend Hotel',
    timeZone,
    startDate: '2027-04-22',
    endDate: '2027-04-22',
    expectedAttendees: 180,
    trackCount: 1,
    tracks: ['Main Program'],
    status: 'upcoming',
    catalogStatus: 'published',
    catalogPublishedAt: localToUtcIso('2027-02-01', '09:00', timeZone),
    emailSenderName: 'Riverbend Chamber of Commerce',
    brandingAccentColor: '#15803D',
    brandingLogoText: 'RIVERBEND CHAMBER',
    seed: 20270422,
  }
  db.events[annualEvent.id] = annualEvent

  const ballroom: VenueRoom = {
    id: 'room-rb-ballroom',
    eventId: annualEvent.id,
    name: 'Grand Ballroom',
    level: 'L1',
    capacity: 250,
  }
  db.rooms[ballroom.id] = ballroom

  const agendaItems: {
    id: string
    start: string
    duration: number
    title: string
    format: SessionFormat
    abstract: string
    speakers: { name: string; role: string; company: string; isModerator?: boolean }[]
    tags: string[]
    stars: number
  }[] = [
    {
      id: 'RB27-001',
      start: '08:00',
      duration: 45,
      title: 'Registration & Continental Breakfast',
      format: 'Meal',
      abstract: 'Pick up your name badge, visit member expo booths around the Grand Ballroom perimeter, and enjoy coffee and pastries.',
      speakers: [{ name: 'Deb Miller', role: 'Membership Coordinator', company: 'Riverbend Chamber of Commerce' }],
      tags: ['breakfast', 'networking'],
      stars: 1,
    },
    {
      id: 'RB27-002',
      start: '08:45',
      duration: 20,
      title: 'Welcome & Chamber Year in Review',
      format: 'Keynote',
      abstract: 'Executive Director Tom Becker highlights membership milestones, downtown revitalization grants, and upcoming 2027 initiatives.',
      speakers: [{ name: 'Tom Becker', role: 'Executive Director', company: 'Riverbend Chamber of Commerce' }],
      tags: ['welcome', 'chamber'],
      stars: 2,
    },
    {
      id: 'RB27-003',
      start: '09:15',
      duration: 50,
      title: 'Keynote: Growing Main Street Businesses in a Digital Economy',
      format: 'Keynote',
      abstract: 'Practical strategies local retailers, service firms, and regional employers are using to retain loyal customers and expand regional reach.',
      speakers: [{ name: 'Diane Kowalski', role: 'President', company: 'Cedar Valley Credit Union' }],
      tags: ['keynote', 'growth'],
      stars: 3,
    },
    {
      id: 'RB27-004',
      start: '10:15',
      duration: 50,
      title: 'Local Workforce & Apprenticeship Panel',
      format: 'Panel',
      abstract: 'Area employers and community college leaders discuss recruiting skilled trades, high school apprenticeships, and employee retention.',
      speakers: [
        { name: 'Carol Jenkins', role: 'Workforce Director', company: 'Riverbend Community College', isModerator: true },
        { name: 'Ray Delgado', role: 'Plant Manager', company: 'Midwest Ag Equipment' },
        { name: 'Karen Holt', role: 'HR Director', company: 'Riverfront Auto Group' },
        { name: 'Steve Olson', role: 'Owner', company: 'Riverbend Hardware & Supply' },
      ],
      tags: ['workforce', 'hiring'],
      stars: 3,
    },
    {
      id: 'RB27-005',
      start: '11:15',
      duration: 45,
      title: "Mayor's Economic Update",
      format: 'Talk',
      abstract: 'Mayor Linda Chavez reviews municipal infrastructure projects, industrial park expansion, and small-business permitting improvements.',
      speakers: [{ name: 'Mayor Linda Chavez', role: 'Mayor', company: 'City of Riverbend' }],
      tags: ['economy', 'city'],
      stars: 2,
    },
    {
      id: 'RB27-006',
      start: '12:00',
      duration: 60,
      title: 'Plated Luncheon & Business of the Year Awards',
      format: 'Meal',
      abstract: 'Seated lunch at rounds (included with all registrations) celebrating outstanding Chamber members and community volunteers.',
      speakers: [{ name: 'Tom Becker', role: 'Executive Director', company: 'Riverbend Chamber of Commerce' }],
      tags: ['lunch', 'awards'],
      stars: 1,
    },
    {
      id: 'RB27-007',
      start: '13:15',
      duration: 50,
      title: 'Breakout 1: Practical Bookkeeping & Cash-Flow Planning',
      format: 'Workshop',
      abstract: 'Learn straightforward quarterly cash-flow forecasting and tax-readiness habits tailored to owner-operated businesses.',
      speakers: [{ name: 'Mark Benson', role: 'Managing Partner', company: 'Benson & Cole CPAs' }],
      tags: ['finance', 'small-business'],
      stars: 2,
    },
    {
      id: 'RB27-008',
      start: '14:15',
      duration: 50,
      title: 'Breakout 2: Local Marketing That Brings Foot Traffic',
      format: 'Workshop',
      abstract: 'Low-cost email newsletters, local search listings, and community sponsorships that actually bring repeat customers through the door.',
      speakers: [{ name: 'Janice Reed', role: 'Owner', company: 'Prairie Creek Bakery' }],
      tags: ['marketing', 'small-business'],
      stars: 1,
    },
    {
      id: 'RB27-009',
      start: '15:15',
      duration: 30,
      title: 'Closing Remarks & Expo Raffle',
      format: 'Networking',
      abstract: 'Final remarks from the Chamber Board Chair followed by exhibitor passport raffle prizes.',
      speakers: [{ name: 'Tom Becker', role: 'Executive Director', company: 'Riverbend Chamber of Commerce' }],
      tags: ['closing', 'networking'],
      stars: 1,
    },
  ]

  for (const item of agendaItems) {
    const startTime = localToUtcIso('2027-04-22', item.start, timeZone)
    const endTime = addMinutesUtc(startTime, item.duration)
    const session: SessionRecord = {
      id: item.id,
      eventId: annualEvent.id,
      title: item.title,
      abstract: item.abstract,
      speakers: item.speakers,
      track: 'Main Program',
      tags: item.tags,
      format: item.format,
      level: 'All',
      roomId: ballroom.id,
      roomName: ballroom.name,
      roomLevel: ballroom.level,
      roomCapacity: ballroom.capacity,
      startTime,
      endTime,
      reservationRequired: false,
      finalInterestTarget: item.stars,
      seededScannedAttendance: 0,
    }
    db.sessions[session.id] = session
  }

  // Tickets: Member & Non-member (lunch included)
  const annualTickets: TicketTypeRecord[] = [
    {
      id: 'tkt-rb-member',
      eventId: annualEvent.id,
      name: 'Member Ticket (Lunch Included)',
      priceCents: 8500,
      quantity: 180,
      sold: 132,
      salesEnd: localToUtcIso('2027-04-21', '17:00', timeZone),
      description: 'Full day admission and plated luncheon for Riverbend Chamber members.',
      includesMeal: true,
    },
    {
      id: 'tkt-rb-nonmember',
      eventId: annualEvent.id,
      name: 'Non-member Ticket (Lunch Included)',
      priceCents: 12500,
      quantity: 70,
      sold: 46,
      salesEnd: localToUtcIso('2027-04-21', '17:00', timeZone),
      description: 'Full day admission and plated luncheon for non-member guests.',
      includesMeal: true,
    },
  ]
  for (const t of annualTickets) db.ticketTypes[t.id] = t

  const rbQuestion: RegistrationQuestionRecord = {
    id: 'q-rb-dietary',
    eventId: annualEvent.id,
    label: 'Dietary requirements for luncheon',
    type: 'text',
    required: false,
  }
  db.registrationQuestions[rbQuestion.id] = rbQuestion

  // 178 registrations (~140 attend)
  for (let i = 1; i <= 178; i++) {
    const firstName = faker.person.firstName()
    const lastName = faker.person.lastName()
    const company = faker.helpers.arrayElement(LOCAL_BUSINESSES)
    const isMember = i <= 132
    const ticket = isMember ? annualTickets[0] : annualTickets[1]
    const regMs =
      new Date('2027-02-01T15:00:00Z').getTime() +
      Math.round(faker.number.float({ min: 0, max: 1 }) * 78 * 86400_000)
    const reg: RegistrationRecord = {
      id: `reg-rb27-${i}`,
      eventId: annualEvent.id,
      firstName,
      lastName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@riverbend-member.example.com`,
      phone: `555-01${String(i % 100).padStart(2, '0')}`,
      company,
      jobTitle: faker.helpers.arrayElement(['Owner', 'General Manager', 'Director', 'Office Manager', 'Partner']),
      ticketTypeId: ticket.id,
      ticketTypeName: ticket.name,
      addonIds: [],
      amountPaidCents: ticket.priceCents,
      status: 'confirmed',
      registeredAt: new Date(regMs).toISOString(),
      checkedInAt: i <= 140 ? localToUtcIso('2027-04-22', '08:15', timeZone) : undefined,
      badgeCode: `RB27-${100 + i}`,
      badgePrinted: i <= 140,
      webPushOptIn: i <= 12,
      remindersEnabled: i <= 3,
    }
    db.registrations[reg.id] = reg
  }

  // Only 3 of 178 attendees star sessions (makes change-alert reach limitation visible in Outbox!)
  const starPairs: [string, string][] = [
    ['reg-rb27-1', 'RB27-003'],
    ['reg-rb27-1', 'RB27-004'],
    ['reg-rb27-2', 'RB27-004'],
    ['reg-rb27-3', 'RB27-004'],
    ['reg-rb27-3', 'RB27-005'],
  ]
  for (const [attId, sessId] of starPairs) {
    const id = `star-${attId}-${sessId}`
    const s: StarRecord = {
      id,
      eventId: annualEvent.id,
      sessionId: sessId,
      attendeeId: attId,
      createdAt: localToUtcIso('2027-03-10', '11:00', timeZone),
      reminderEnabled: true,
    }
    db.stars[id] = s
  }

  const rbAnn: AnnouncementRecord = {
    id: 'ann-rb-1',
    eventId: annualEvent.id,
    subject: 'Parking & expo table setup at The Riverbend Hotel',
    body: 'Complimentary parking is available in the East Lot. Exhibitors may set up tables starting at 07:00 CT.',
    audience: 'everyone',
    audienceLabel: 'Everyone',
    channels: ['email'],
    status: 'sent',
    createdAt: localToUtcIso('2027-04-15', '09:30', timeZone),
    sentAt: localToUtcIso('2027-04-15', '09:30', timeZone),
    recipientCount: 178,
  }
  db.announcements[rbAnn.id] = rbAnn

  // 2. Business Before Hours (monthly breakfast, 40-50 people)
  const breakfastEvent: EventRecord = {
    id: RIVERBEND_BREAKFAST_EVENT_ID,
    accountId: account.id,
    slug: 'business-before-hours-mar-2027',
    name: 'Business Before Hours (March)',
    city: 'Riverbend, IL',
    venueName: 'Prairie Creek Bakery & Cafe',
    timeZone,
    startDate: '2027-03-18',
    endDate: '2027-03-18',
    expectedAttendees: 48,
    trackCount: 1,
    tracks: ['Networking'],
    status: 'upcoming',
    catalogStatus: 'published',
    catalogPublishedAt: localToUtcIso('2027-02-20', '09:00', timeZone),
    emailSenderName: 'Riverbend Chamber of Commerce',
    brandingAccentColor: '#15803D',
    brandingLogoText: 'RIVERBEND CHAMBER',
    seed: 20270318,
  }
  db.events[breakfastEvent.id] = breakfastEvent

  const cafeRoom: VenueRoom = {
    id: 'room-rb-cafe',
    eventId: breakfastEvent.id,
    name: 'Community Room',
    level: 'L1',
    capacity: 55,
  }
  db.rooms[cafeRoom.id] = cafeRoom

  db.sessions['BBH-001'] = {
    id: 'BBH-001',
    eventId: breakfastEvent.id,
    title: 'Coffee, Pastries & 60-Second Member Introductions',
    abstract: 'Monthly informal networking breakfast for Riverbend Chamber members and guests.',
    speakers: [{ name: 'Tom Becker', role: 'Executive Director', company: 'Riverbend Chamber of Commerce' }],
    track: 'Networking',
    tags: ['breakfast', 'networking'],
    format: 'Networking',
    level: 'All',
    roomId: cafeRoom.id,
    roomName: cafeRoom.name,
    roomLevel: cafeRoom.level,
    roomCapacity: cafeRoom.capacity,
    startTime: localToUtcIso('2027-03-18', '07:30', timeZone),
    endTime: localToUtcIso('2027-03-18', '09:00', timeZone),
    reservationRequired: false,
    finalInterestTarget: 2,
    seededScannedAttendance: 0,
  }

  db.ticketTypes['tkt-bbh-member'] = {
    id: 'tkt-bbh-member',
    eventId: breakfastEvent.id,
    name: 'Breakfast Registration',
    priceCents: 1500,
    quantity: 50,
    sold: 44,
    salesEnd: localToUtcIso('2027-03-17', '17:00', timeZone),
    description: 'Includes coffee and breakfast pastries.',
    includesMeal: true,
  }

  for (let i = 1; i <= 44; i++) {
    const firstName = faker.person.firstName()
    const lastName = faker.person.lastName()
    db.registrations[`reg-bbh-${i}`] = {
      id: `reg-bbh-${i}`,
      eventId: breakfastEvent.id,
      firstName,
      lastName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@riverbend-breakfast.example.com`,
      phone: `555-01${String(i % 100).padStart(2, '0')}`,
      company: faker.helpers.arrayElement(LOCAL_BUSINESSES),
      jobTitle: 'Member',
      ticketTypeId: 'tkt-bbh-member',
      ticketTypeName: 'Breakfast Registration',
      addonIds: [],
      amountPaidCents: 1500,
      status: 'confirmed',
      registeredAt: localToUtcIso('2027-02-26', '10:00', timeZone),
      badgeCode: `BBH-${100 + i}`,
      webPushOptIn: false,
      remindersEnabled: false,
    }
  }

  // 3. Golf Outing 2027 (Thu 12 Aug 2027, sold out, 12 people on ticket waitlist!)
  const golfEvent: EventRecord = {
    id: RIVERBEND_GOLF_EVENT_ID,
    accountId: account.id,
    slug: 'riverbend-golf-outing-2027',
    name: 'Golf Outing 2027',
    city: 'Riverbend, IL',
    venueName: 'Oak Hollow Country Club',
    timeZone,
    startDate: '2027-08-12',
    endDate: '2027-08-12',
    expectedAttendees: 144,
    trackCount: 1,
    tracks: ['Tournament'],
    status: 'upcoming',
    catalogStatus: 'published',
    catalogPublishedAt: localToUtcIso('2027-02-10', '09:00', timeZone),
    emailSenderName: 'Riverbend Chamber of Commerce',
    brandingAccentColor: '#15803D',
    brandingLogoText: 'RIVERBEND CHAMBER',
    seed: 20270812,
  }
  db.events[golfEvent.id] = golfEvent

  const clubhouse: VenueRoom = {
    id: 'room-rb-clubhouse',
    eventId: golfEvent.id,
    name: 'Clubhouse Pavilion',
    level: 'L1',
    capacity: 160,
  }
  db.rooms[clubhouse.id] = clubhouse

  db.sessions['GOLF-001'] = {
    id: 'GOLF-001',
    eventId: golfEvent.id,
    title: 'Shotgun Start & 18-Hole Scramble',
    abstract: 'Annual Chamber scramble tournament including cart, box lunch, and post-round awards dinner at Oak Hollow Country Club.',
    speakers: [{ name: 'Tom Becker', role: 'Executive Director', company: 'Riverbend Chamber of Commerce' }],
    track: 'Tournament',
    tags: ['golf', 'networking'],
    format: 'Networking',
    level: 'All',
    roomId: clubhouse.id,
    roomName: clubhouse.name,
    roomLevel: clubhouse.level,
    roomCapacity: clubhouse.capacity,
    startTime: localToUtcIso('2027-08-12', '09:00', timeZone),
    endTime: localToUtcIso('2027-08-12', '15:30', timeZone),
    reservationRequired: false,
    finalInterestTarget: 1,
    seededScannedAttendance: 0,
  }

  db.ticketTypes['tkt-golf-player'] = {
    id: 'tkt-golf-player',
    eventId: golfEvent.id,
    name: 'Golfer Registration (Sold Out)',
    priceCents: 16500,
    quantity: 144,
    sold: 144,
    salesEnd: localToUtcIso('2027-08-05', '17:00', timeZone),
    description: '18 holes, cart, lunch, and dinner banquet. Currently sold out — join the waitlist.',
    includesMeal: true,
  }

  // Seed 144 registrations (so sold === quantity)
  for (let i = 1; i <= 144; i++) {
    const firstName = faker.person.firstName()
    const lastName = faker.person.lastName()
    db.registrations[`reg-golf-${i}`] = {
      id: `reg-golf-${i}`,
      eventId: golfEvent.id,
      firstName,
      lastName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@riverbend-golf.example.com`,
      phone: `555-01${String(i % 100).padStart(2, '0')}`,
      company: faker.helpers.arrayElement(LOCAL_BUSINESSES),
      jobTitle: 'Member',
      ticketTypeId: 'tkt-golf-player',
      ticketTypeName: 'Golfer Registration (Sold Out)',
      addonIds: [],
      amountPaidCents: 16500,
      status: 'confirmed',
      registeredAt: localToUtcIso('2027-02-18', '11:00', timeZone),
      badgeCode: `GOLF-${100 + i}`,
      webPushOptIn: false,
      remindersEnabled: false,
    }
  }

  // 12 people on the ticket waitlist for Golf Outing 2027
  for (let i = 1; i <= 12; i++) {
    const name = faker.person.fullName()
    const company = faker.helpers.arrayElement(LOCAL_BUSINESSES)
    const entry: WaitlistEntryRecord = {
      id: `wl-golf-${i}`,
      eventId: golfEvent.id,
      ticketTypeId: 'tkt-golf-player',
      ticketTypeName: 'Golfer Registration (Sold Out)',
      name,
      email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@riverbend-waitlist.example.com`,
      company,
      joinedAt: addMinutesUtc(localToUtcIso('2027-02-24', '09:00', timeZone), i * 185),
      status: 'waiting',
    }
    db.waitlist[entry.id] = entry
  }

  // Riverbend payouts (before and after 1 Oct 2026)
  const payouts: PayoutRecord[] = [
    {
      id: 'pay-rb-2026-08',
      eventId: annualEvent.id,
      eventName: 'Golf Outing 2026',
      accountId: account.id,
      payoutDate: '2026-08-20',
      grossCents: 2376000,
      stripeFeesCents: 68904,
      eventflowFeesCents: 47520,
      refundsCents: 33000,
      netCents: 2226576,
      status: 'paid',
    },
    {
      id: 'pay-rb-2027-02',
      eventId: annualEvent.id,
      eventName: annualEvent.name,
      accountId: account.id,
      payoutDate: '2027-02-25',
      grossCents: 1697000,
      stripeFeesCents: 49213,
      eventflowFeesCents: 33940,
      refundsCents: 17000,
      netCents: 1596847,
      status: 'paid',
    },
  ]
  for (const p of payouts) db.payouts[p.id] = p
}

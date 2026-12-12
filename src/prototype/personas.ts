export type PersonaId = 'organizer-enterprise' | 'attendee' | 'staff' | 'organizer-small'

export const PRIYANKA_ATTENDEE_ID = 'reg-priyanka-shah'

export interface PersonaDefinition {
  id: PersonaId
  shortLabel: string
  name: string
  role: string
  organization: string
  email: string
  accountId: string
  defaultEventId: string
  defaultRoute: string
  attendeeId?: string
  staffDeviceId?: string
  staffCode?: string
  description: string
}

export const PERSONAS: Record<PersonaId, PersonaDefinition> = {
  'organizer-enterprise': {
    id: 'organizer-enterprise',
    shortLabel: 'Organizer (Enterprise)',
    name: 'Nina Petrova',
    role: 'Director of Event Operations',
    organization: 'SummitWorks',
    email: 'nina.petrova@summitworks.example.com',
    accountId: 'acct-summitworks',
    defaultEventId: 'evt-dataops-2027',
    defaultRoute: '/organizer/evt-dataops-2027/sessions',
    description:
      'Enterprise conference producer running DataOps Summit 2027 (6 tracks, 96 sessions, Session Scan & Reservations enabled).',
  },
  attendee: {
    id: 'attendee',
    shortLabel: 'Attendee',
    name: 'Priyanka Shah',
    role: 'Senior Data Engineer',
    organization: 'Halvorsen Freight',
    email: 'priyanka.shah@halvorsen-freight.example.com',
    accountId: 'acct-summitworks',
    defaultEventId: 'evt-dataops-2027',
    defaultRoute: '/portal/evt-dataops-2027',
    attendeeId: PRIYANKA_ATTENDEE_ID,
    description:
      'Registered for DataOps Summit 2027 with 12 starred sessions, reminders on, and web push enabled.',
  },
  staff: {
    id: 'staff',
    shortLabel: 'Door staff',
    name: 'Chris Novak',
    role: 'Door Staff (Room 18A)',
    organization: 'SummitWorks',
    email: 'chris.novak@summitworks.example.com',
    accountId: 'acct-summitworks',
    defaultEventId: 'evt-dataops-2027',
    defaultRoute: '/staff',
    staffDeviceId: 'dev-room-18a',
    staffCode: 'DATAOPS-18A',
    description: 'Door staff assigned to Room 18A using EventFlow Staff app v6.4 for check-in and Session Scan.',
  },
  'organizer-small': {
    id: 'organizer-small',
    shortLabel: 'Organizer (Small)',
    name: 'Tom Becker',
    role: 'Executive Director',
    organization: 'Riverbend Chamber of Commerce',
    email: 'tom.becker@riverbendchamber.example.com',
    accountId: 'acct-riverbend',
    defaultEventId: 'evt-riverbend-annual-2027',
    defaultRoute: '/organizer/evt-riverbend-annual-2027/overview',
    description:
      'Pro plan customer since 2019 running single-room local events without Session Scan or Reservations.',
  },
}

export const PERSONA_LIST: PersonaDefinition[] = Object.values(PERSONAS)

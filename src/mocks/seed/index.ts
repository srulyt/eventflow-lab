import type {
  AccountRecord,
  ApiKeyRecord,
  IntegrationRecord,
  MockDatabase,
  WebhookRecord,
} from '@/mocks/db/schema'
import { seedDataOps2027, SUMMITWORKS_ACCOUNT_ID } from './dataops2027'
import { seedHealthTech2026 } from './healthtech2026'
import { RIVERBEND_ACCOUNT_ID, seedRiverbend } from './riverbend'
import { seedSummitWorksPortfolio } from './portfolio'
import { seedIdeas } from '@/ideas/seeds'

export const DB_SCHEMA_VERSION = 3

export function createSeededDatabase(): MockDatabase {
  const db: MockDatabase = {
    version: DB_SCHEMA_VERSION,
    accounts: {},
    events: {},
    rooms: {},
    sessions: {},
    ticketTypes: {},
    addons: {},
    discountCodes: {},
    registrationQuestions: {},
    registrations: {},
    waitlist: {},
    stars: {},
    interestDeltas: {},
    reservations: {},
    pendingChangeAlerts: {},
    announcements: {},
    devices: {},
    scans: {},
    payouts: {},
    integrations: {},
    apiKeys: {},
    webhooks: {},
    outbox: {},
    firedReminderKeys: {},
    ideas: {},
  }

  // SummitWorks Enterprise account
  const summitWorks: AccountRecord = {
    id: SUMMITWORKS_ACCOUNT_ID,
    name: 'SummitWorks',
    city: 'Chicago, IL',
    segment: 'enterprise',
    plan: 'enterprise',
    customerSince: 2020,
    hasSessionScan: true,
    hasReservationsAddon: true,
    team: [
      {
        id: 'usr-nina',
        name: 'Nina Petrova',
        email: 'nina.petrova@summitworks.example.com',
        role: 'admin',
        title: 'Director of Event Operations',
      },
      {
        id: 'usr-jess',
        name: 'Jess Tan',
        email: 'jess.tan@summitworks.example.com',
        role: 'manager',
        title: 'Attendee Experience Manager',
      },
      {
        id: 'usr-omar',
        name: 'Omar Haddad',
        email: 'omar.haddad@summitworks.example.com',
        role: 'manager',
        title: 'Program Director, HealthTech Forward',
      },
    ],
  }
  db.accounts[summitWorks.id] = summitWorks

  // Seed all events and accounts deterministically
  seedDataOps2027(db)
  seedHealthTech2026(db)
  seedSummitWorksPortfolio(db)
  seedRiverbend(db)

  // Seed Integrations, REST API keys, and Webhooks for both accounts
  for (const accountId of [SUMMITWORKS_ACCOUNT_ID, RIVERBEND_ACCOUNT_ID]) {
    const isEnterprise = accountId === SUMMITWORKS_ACCOUNT_ID
    const integrations: IntegrationRecord[] = [
      {
        id: `int-${accountId}-stripe`,
        accountId,
        provider: 'stripe',
        name: 'Stripe',
        description: 'Payment processing and automated event payouts.',
        connected: true,
        modeLabel: 'Test mode',
        lastSyncAt: '2027-03-01T18:00:00.000Z',
      },
      {
        id: `int-${accountId}-hubspot`,
        accountId,
        provider: 'hubspot',
        name: 'HubSpot',
        description: 'Sync registrations and check-in activity to HubSpot contacts with custom property mapping.',
        connected: isEnterprise,
        lastSyncAt: isEnterprise ? '2027-03-02T14:10:00.000Z' : undefined,
        propertyMappings: [
          { source: 'registration.ticket_type', target: 'ef_last_ticket_tier' },
          { source: 'registration.company', target: 'company' },
          { source: 'registration.checked_in', target: 'ef_attended_event' },
        ],
      },
      {
        id: `int-${accountId}-salesforce`,
        accountId,
        provider: 'salesforce',
        name: 'Salesforce',
        description: 'Push attendees into Salesforce Campaigns and track event ROI.',
        connected: isEnterprise,
        lastSyncAt: isEnterprise ? '2027-03-02T13:30:00.000Z' : undefined,
      },
      {
        id: `int-${accountId}-zoom`,
        accountId,
        provider: 'zoom',
        name: 'Zoom',
        description: 'Attach webinar links to hybrid or virtual sessions.',
        connected: false,
      },
      {
        id: `int-${accountId}-teams`,
        accountId,
        provider: 'teams',
        name: 'Microsoft Teams',
        description: 'Post registration alerts and team updates to Microsoft Teams channels.',
        connected: false,
      },
    ]
    for (const intg of integrations) db.integrations[intg.id] = intg

    const apiKey: ApiKeyRecord = {
      id: `key-${accountId}-1`,
      accountId,
      name: isEnterprise ? 'SummitWorks BI Sync' : 'Chamber Website Export',
      prefix: 'ef_demo_',
      maskedKey: isEnterprise ? 'ef_demo_sw_9f4a••••••••71c2' : 'ef_demo_rb_3b1e••••••••84d9',
      createdAt: '2026-11-12T16:00:00.000Z',
      lastUsedAt: '2027-03-01T22:15:00.000Z',
      revoked: false,
    }
    db.apiKeys[apiKey.id] = apiKey

    if (isEnterprise) {
      const wh: WebhookRecord = {
        id: `wh-${accountId}-1`,
        accountId,
        url: 'https://ops-hooks.summitworks.example.com/eventflow',
        events: ['session.changed', 'reservation.created', 'reservation.cancelled'],
        active: true,
        lastDeliveryAt: '2027-03-01T19:42:00.000Z',
      }
      db.webhooks[wh.id] = wh
    }
  }

  // Idea-owned data (feature-flagged ideas in src/ideas/) is seeded last so it can reference baseline records.
  seedIdeas(db)

  return db
}

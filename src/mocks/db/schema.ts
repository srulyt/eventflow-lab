export type PlanTier = 'starter' | 'pro' | 'enterprise'
export type AccountSegment = 'small' | 'mid-market' | 'enterprise'
export type CatalogStatus = 'draft' | 'scheduled' | 'published'
export type EventStatus = 'draft' | 'upcoming' | 'live' | 'completed'
export type SessionFormat = 'Talk' | 'Workshop' | 'Panel' | 'Keynote' | 'Meal' | 'Networking'
export type SessionLevel = 'Intro' | 'Intermediate' | 'Advanced' | 'All'
export type RegistrationStatus = 'confirmed' | 'checked_in' | 'cancelled' | 'refunded'
export type OutboxChannel = 'email' | 'web_push'
export type OutboxCategory =
  | 'confirmation'
  | 'change_alert'
  | 'reminder'
  | 'announcement'
  | 'waitlist_offer'

export interface TeamMember {
  id: string
  name: string
  email: string
  role: 'admin' | 'manager' | 'staff'
  title: string
}

export interface AccountRecord {
  id: string
  name: string
  city: string
  segment: AccountSegment
  plan: PlanTier
  customerSince: number
  hasSessionScan: boolean
  hasReservationsAddon: boolean
  team: TeamMember[]
}

export interface VenueRoom {
  id: string
  eventId: string
  name: string
  level: string
  capacity: number
}

export interface Speaker {
  name: string
  role: string
  company: string
  isModerator?: boolean
}

export interface SessionRecord {
  id: string
  eventId: string
  title: string
  abstract: string
  speakers: Speaker[]
  track: string
  tags: string[]
  format: SessionFormat
  level: SessionLevel
  roomId: string
  roomName: string
  roomLevel: string
  roomCapacity: number | null
  startTime: string // UTC ISO
  endTime: string // UTC ISO
  reservationRequired: boolean
  /** Deterministic final interest target at session start (baseline seeded stars) */
  finalInterestTarget: number
  /** Deterministic seeded scanned attendance (post-event) */
  seededScannedAttendance: number
}

export interface TicketTypeRecord {
  id: string
  eventId: string
  name: string
  priceCents: number
  quantity: number
  sold: number
  salesEnd: string // UTC ISO
  description: string
  includesMeal?: boolean
}

export interface TicketAddonRecord {
  id: string
  eventId: string
  name: string
  priceCents: number
  isMeal: boolean
}

export interface DiscountCodeRecord {
  id: string
  eventId: string
  code: string
  percentOff: number
  appliesToTicketTypeIds: string[]
  usageLimit: number
  usedCount: number
  minQuantity?: number
}

export interface RegistrationQuestionRecord {
  id: string
  eventId: string
  label: string
  type: 'text' | 'select' | 'checkbox'
  required: boolean
  options?: string[]
  /** Conditional display: show if attendee picked any of these add-on IDs */
  showIfAnyAddonIds?: string[]
}

export interface RegistrationRecord {
  id: string
  eventId: string
  firstName: string
  lastName: string
  email: string
  phone: string
  company: string
  jobTitle: string
  ticketTypeId: string
  ticketTypeName: string
  addonIds: string[]
  dietaryRequirements?: string
  answers?: Record<string, string>
  discountCode?: string
  amountPaidCents: number
  status: RegistrationStatus
  registeredAt: string // UTC ISO
  checkedInAt?: string // UTC ISO
  badgeCode: string
  badgePrinted?: boolean
  webPushOptIn: boolean
  remindersEnabled: boolean
}

export interface WaitlistEntryRecord {
  id: string
  eventId: string
  ticketTypeId: string
  ticketTypeName: string
  name: string
  email: string
  company: string
  joinedAt: string // UTC ISO
  status: 'waiting' | 'offered' | 'converted'
  offeredAt?: string
}

export interface StarRecord {
  id: string
  eventId: string
  sessionId: string
  attendeeId: string
  createdAt: string // UTC ISO
  removedAt?: string
  reminderEnabled: boolean
}

export interface ReservationRecord {
  id: string
  eventId: string
  sessionId: string
  attendeeId: string
  attendeeName: string
  attendeeEmail: string
  attendeeCompany: string
  createdAt: string // UTC ISO
}

export interface PendingChangeAlertRecord {
  id: string
  eventId: string
  sessionId: string
  sessionTitle: string
  firstQueuedAt: string // UTC ISO
  flushAt: string // UTC ISO (next top of hour after firstQueuedAt)
  previousStartTime: string
  previousEndTime: string
  previousRoomName: string
  latestStartTime: string
  latestEndTime: string
  latestRoomName: string
  changeCount: number
}

export interface AnnouncementRecord {
  id: string
  eventId: string
  subject: string
  body: string
  audience: 'everyone' | string // 'everyone' or ticketTypeId
  audienceLabel: string
  channels: OutboxChannel[]
  status: 'sent' | 'scheduled'
  createdAt: string // UTC ISO
  scheduledFor?: string // UTC ISO
  sentAt?: string // UTC ISO
  recipientCount: number
}

export interface StaffDeviceRecord {
  id: string
  eventId: string
  name: string
  staffName: string
  staffCode: string
  assignedRoomId: string
  assignedRoomName: string
  appVersion: string
  lastSyncAt: string // UTC ISO
  unsentScans: number
}

export interface SessionScanRecord {
  id: string
  eventId: string
  sessionId: string
  deviceId: string
  attendeeId: string
  badgeCode: string
  scannedAt: string // UTC ISO
  uploadedAt: string | null // null while queued offline
}

export interface PayoutRecord {
  id: string
  eventId: string
  eventName: string
  accountId: string
  payoutDate: string // YYYY-MM-DD
  grossCents: number
  stripeFeesCents: number
  eventflowFeesCents: number
  refundsCents: number
  netCents: number
  status: 'paid' | 'pending'
}

export interface IntegrationRecord {
  id: string
  accountId: string
  provider: 'salesforce' | 'hubspot' | 'zoom' | 'teams' | 'stripe'
  name: string
  description: string
  connected: boolean
  modeLabel?: string
  lastSyncAt?: string
  propertyMappings?: { source: string; target: string }[]
}

export interface ApiKeyRecord {
  id: string
  accountId: string
  name: string
  prefix: string
  maskedKey: string
  createdAt: string
  lastUsedAt?: string
  revoked: boolean
}

export interface WebhookRecord {
  id: string
  accountId: string
  url: string
  events: ('session.changed' | 'reservation.created' | 'reservation.cancelled')[]
  active: boolean
  lastDeliveryAt?: string
}

export interface OutboxMessageRecord {
  id: string
  eventId: string
  eventName: string
  category: OutboxCategory
  channel: OutboxChannel
  sentAt: string // UTC ISO
  recipientCount: number
  recipientSummary: string
  subject: string
  body: string
  /** If set, marks message relevant for a specific attendee (e.g. Priyanka for portal push toast) */
  includesAttendeeIds?: string[]
  /** Deduplication key for reminders / scheduled items */
  dedupeKey?: string
}

export interface EventRecord {
  id: string
  accountId: string
  slug: string
  name: string
  city: string
  venueName: string
  timeZone: string
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
  expectedAttendees: number
  trackCount: number
  tracks: string[]
  status: EventStatus
  catalogStatus: CatalogStatus
  catalogPublishedAt: string | null // UTC ISO
  emailSenderName: string
  brandingAccentColor: string
  brandingLogoText: string
  /** True for SummitWorks portfolio events whose catalog generates lazily on first open */
  lazyCatalog?: boolean
  catalogGenerated?: boolean
  /** Baseline registrations count for unexpanded lazy events */
  summaryRegistrationCount?: number
  /** Deterministic faker seed for this event */
  seed: number
}

/**
 * Idea-scoped data that lives alongside the baseline tables:
 * `ideas[ideaId][table][rowId] = row`. Seeded by `src/ideas/seeds.ts`, reset with the demo,
 * and included in export/import. Access it through `ideaTable()` in `src/mocks/db/idea-store.ts`.
 */
export type IdeaDataStore = Record<string, Record<string, Record<string, unknown>>>

export interface MockDatabase {
  version: number
  accounts: Record<string, AccountRecord>
  events: Record<string, EventRecord>
  rooms: Record<string, VenueRoom>
  sessions: Record<string, SessionRecord>
  ticketTypes: Record<string, TicketTypeRecord>
  addons: Record<string, TicketAddonRecord>
  discountCodes: Record<string, DiscountCodeRecord>
  registrationQuestions: Record<string, RegistrationQuestionRecord>
  registrations: Record<string, RegistrationRecord>
  waitlist: Record<string, WaitlistEntryRecord>
  stars: Record<string, StarRecord>
  /**
   * Explicit attendee delta overrides relative to initial seed (so un-starring a seeded session
   * or starring a new one reflects in Interest without breaking deterministic ramp).
   */
  interestDeltas: Record<string, { at: string; change: 1 | -1 }[]>
  reservations: Record<string, ReservationRecord>
  pendingChangeAlerts: Record<string, PendingChangeAlertRecord>
  announcements: Record<string, AnnouncementRecord>
  devices: Record<string, StaffDeviceRecord>
  scans: Record<string, SessionScanRecord>
  payouts: Record<string, PayoutRecord>
  integrations: Record<string, IntegrationRecord>
  apiKeys: Record<string, ApiKeyRecord>
  webhooks: Record<string, WebhookRecord>
  outbox: Record<string, OutboxMessageRecord>
  /** Tracked fired reminder keys so reminders are emitted once as clock passes T-15m */
  firedReminderKeys: Record<string, boolean>
  /** Data owned by feature-flagged ideas in `src/ideas/<idea-id>/`. Never used by baseline screens. */
  ideas: IdeaDataStore
}

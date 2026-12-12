import type {
  AccountRecord,
  AnnouncementRecord,
  ApiKeyRecord,
  CatalogStatus,
  DiscountCodeRecord,
  EventRecord,
  IntegrationRecord,
  OutboxMessageRecord,
  PayoutRecord,
  RegistrationQuestionRecord,
  RegistrationRecord,
  ReservationRecord,
  SessionFormat,
  SessionLevel,
  SessionRecord,
  Speaker,
  StaffDeviceRecord,
  TicketAddonRecord,
  TicketTypeRecord,
  VenueRoom,
  WaitlistEntryRecord,
  WebhookRecord,
} from '@/mocks/db/schema'

export type {
  AccountRecord,
  AnnouncementRecord,
  ApiKeyRecord,
  CatalogStatus,
  DiscountCodeRecord,
  EventRecord,
  IntegrationRecord,
  OutboxMessageRecord,
  PayoutRecord,
  RegistrationQuestionRecord,
  RegistrationRecord,
  ReservationRecord,
  SessionFormat,
  SessionLevel,
  SessionRecord,
  Speaker,
  StaffDeviceRecord,
  TicketAddonRecord,
  TicketTypeRecord,
  VenueRoom,
  WaitlistEntryRecord,
  WebhookRecord,
}

export interface SessionInterestDto {
  session_id: string
  stars: number
  as_of: string
}

export interface SessionReservationsDto {
  session_id: string
  room_capacity: number | null
  reserved: number
  seats_remaining: number
  is_full: boolean
  is_closed: boolean
  attendees: ReservationRecord[]
}

export interface SessionAttendanceDto {
  session_id: string
  session_title: string
  track: string
  room_name: string
  start_time: string
  end_time: string
  room_capacity: number | null
  scanned_attendance: number
  utilization_pct: number | null
  as_of: string
}

export interface PortalSessionDto extends Omit<SessionRecord, 'finalInterestTarget' | 'seededScannedAttendance' | 'roomCapacity'> {
  /** Attendee never sees room capacity or star counts; only reservation status if applicable */
  isStarred: boolean
  reminderEnabled: boolean
  reservationStatus?: {
    required: boolean
    isReservedByMe: boolean
    myReservationId?: string
    isFull: boolean
    isClosed: boolean
  }
}

export interface OrganizerSessionDto extends SessionRecord {
  interestStars: number
  interestAsOf: string
  reservedCount: number
}

export interface OverviewStatsDto {
  event: EventRecord
  totalRegistrations: number
  expectedAttendees: number
  grossRevenueCents: number
  checkedInCount: number
  daysToEvent: number
  registrationsOverTime: { date: string; cumulative: number; daily: number }[]
  ticketBreakdown: { ticketTypeId: string; name: string; sold: number; quantity: number; revenueCents: number }[]
  recentRegistrations: RegistrationRecord[]
}

export interface RegistrationsResponseDto {
  items: RegistrationRecord[]
  total: number
  page: number
  pageSize: number
  ticketTypes: TicketTypeRecord[]
  addons: TicketAddonRecord[]
  discountCodes: DiscountCodeRecord[]
  waitlist: WaitlistEntryRecord[]
  questions: RegistrationQuestionRecord[]
}

export interface CreateReservationResult {
  reservation_id: string
  seats_remaining: number
}

export interface ApiErrorPayload {
  error: string
  message: string
}

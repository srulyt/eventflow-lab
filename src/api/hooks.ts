import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from './client'
import type {
  AccountRecord,
  AnnouncementRecord,
  ApiKeyRecord,
  CreateReservationResult,
  EventRecord,
  IntegrationRecord,
  OrganizerSessionDto,
  OutboxMessageRecord,
  OverviewStatsDto,
  PayoutRecord,
  PortalSessionDto,
  RegistrationRecord,
  RegistrationsResponseDto,
  SessionAttendanceDto,
  SessionFormat,
  SessionInterestDto,
  SessionLevel,
  SessionRecord,
  SessionReservationsDto,
  Speaker,
  StaffDeviceRecord,
  VenueRoom,
  WaitlistEntryRecord,
  WebhookRecord,
} from './types'
import type { OutboxChannel, PendingChangeAlertRecord } from '@/mocks/db/schema'

// ---- ACCOUNTS & EVENTS ----
export function useAccounts() {
  return useQuery({
    queryKey: ['accounts'],
    queryFn: () => apiFetch<AccountRecord[]>('/accounts'),
  })
}

export interface AccountDetailResponse {
  account: AccountRecord
  events: (EventRecord & { registrationCount: number })[]
}

export function useAccountDetail(accountId: string | undefined) {
  return useQuery({
    queryKey: ['account', accountId],
    queryFn: () => apiFetch<AccountDetailResponse>(`/accounts/${accountId}`),
    enabled: Boolean(accountId),
  })
}

export interface EventDetailResponse {
  event: EventRecord
  account: AccountRecord
  rooms: VenueRoom[]
  catalogVisible: boolean
}

export function useEventDetail(eventId: string | undefined) {
  return useQuery({
    queryKey: ['event', eventId],
    queryFn: () => apiFetch<EventDetailResponse>(`/events/${eventId}`),
    enabled: Boolean(eventId),
  })
}

export function useUpdateEvent(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: Partial<EventRecord>) =>
      apiFetch<EventRecord>(`/events/${eventId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['event', eventId] })
      void qc.invalidateQueries({ queryKey: ['overview', eventId] })
      void qc.invalidateQueries({ queryKey: ['sessions', eventId] })
      void qc.invalidateQueries({ queryKey: ['portal-sessions', eventId] })
    },
  })
}

// ---- OVERVIEW ----
export function useEventOverview(eventId: string | undefined) {
  return useQuery({
    queryKey: ['overview', eventId],
    queryFn: () => apiFetch<OverviewStatsDto>(`/events/${eventId}/overview`),
    enabled: Boolean(eventId),
  })
}

// ---- ORGANIZER SESSIONS ----
export interface SessionFilters {
  track?: string
  tag?: string
  day?: string
  q?: string
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '' && v !== 'all') {
      sp.set(k, String(v))
    }
  }
  const str = sp.toString()
  return str ? `?${str}` : ''
}

export function useOrganizerSessions(eventId: string | undefined, filters: SessionFilters = {}) {
  const qs = buildQuery({
    view: 'organizer',
    track: filters.track,
    tag: filters.tag,
    day: filters.day,
    q: filters.q,
  })
  return useQuery({
    queryKey: ['sessions', eventId, 'organizer', filters],
    queryFn: () => apiFetch<OrganizerSessionDto[]>(`/events/${eventId}/sessions${qs}`),
    enabled: Boolean(eventId),
  })
}

export function useEventInterest(eventId: string | undefined) {
  return useQuery({
    queryKey: ['interest', eventId],
    queryFn: () => apiFetch<SessionInterestDto[]>(`/events/${eventId}/interest`),
    enabled: Boolean(eventId),
  })
}

export function useCreateSession(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: {
      title: string
      abstract: string
      speakers: Speaker[]
      track: string
      tags: string[]
      format: SessionFormat
      level: SessionLevel
      roomId: string
      startTime: string
      endTime: string
      roomCapacity: number | null
      reservationRequired?: boolean
    }) =>
      apiFetch<OrganizerSessionDto>(`/events/${eventId}/sessions`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sessions', eventId] })
      void qc.invalidateQueries({ queryKey: ['portal-sessions', eventId] })
      void qc.invalidateQueries({ queryKey: ['event', eventId] })
      void qc.invalidateQueries({ queryKey: ['reservations', eventId] })
    },
  })
}

export function useUpdateSession(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ sessionId, patch }: { sessionId: string; patch: Partial<SessionRecord> }) =>
      apiFetch<OrganizerSessionDto>(`/sessions/${sessionId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['sessions', eventId] })
      void qc.invalidateQueries({ queryKey: ['session', vars.sessionId] })
      void qc.invalidateQueries({ queryKey: ['portal-sessions', eventId] })
      void qc.invalidateQueries({ queryKey: ['reservations', eventId] })
      void qc.invalidateQueries({ queryKey: ['outbox'] })
    },
  })
}

export function useImportSessions(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (rows: {
      sessionId?: string
      title: string
      track: string
      format: SessionFormat
      level: SessionLevel
      roomName: string
      roomCapacity: number | null
      startTime: string
      endTime: string
      speakerCompany?: string
      abstract?: string
    }[]) =>
      apiFetch<{ importedCount: number; sessionIds: string[] }>(`/events/${eventId}/sessions/import`, {
        method: 'POST',
        body: JSON.stringify({ rows }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sessions', eventId] })
      void qc.invalidateQueries({ queryKey: ['event', eventId] })
    },
  })
}

// ---- PORTAL SESSIONS & AGENDA ----
export interface PortalSessionsResponse {
  catalogVisible: boolean
  catalogPublishedAt: string | null
  sessions: PortalSessionDto[]
}

export function usePortalSessions(
  eventId: string | undefined,
  attendeeId: string | undefined,
  filters: SessionFilters = {},
) {
  const qs = buildQuery({
    view: 'portal',
    attendeeId,
    track: filters.track,
    tag: filters.tag,
    day: filters.day,
    q: filters.q,
  })
  return useQuery({
    queryKey: ['portal-sessions', eventId, attendeeId, filters],
    queryFn: () => apiFetch<PortalSessionsResponse>(`/events/${eventId}/sessions${qs}`),
    enabled: Boolean(eventId),
    placeholderData: keepPreviousData,
  })
}

export function usePortalSessionDetail(sessionId: string | undefined, attendeeId: string | undefined) {
  const qs = buildQuery({ view: 'portal', attendeeId })
  return useQuery({
    queryKey: ['session', sessionId, 'portal', attendeeId],
    queryFn: () => apiFetch<PortalSessionDto>(`/sessions/${sessionId}${qs}`),
    enabled: Boolean(sessionId),
  })
}

export interface MyAgendaResponse {
  attendee?: RegistrationRecord
  sessions: PortalSessionDto[]
}

export function useMyAgenda(eventId: string | undefined, attendeeId: string | undefined) {
  return useQuery({
    queryKey: ['agenda', eventId, attendeeId],
    queryFn: () => apiFetch<MyAgendaResponse>(`/events/${eventId}/attendees/${attendeeId}/agenda`),
    enabled: Boolean(eventId && attendeeId),
  })
}

export function useToggleStar(eventId: string, attendeeId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ sessionId, star }: { sessionId: string; star: boolean }) =>
      star
        ? apiFetch<{ starred: boolean }>(`/sessions/${sessionId}/star`, {
            method: 'POST',
            body: JSON.stringify({ attendee_id: attendeeId }),
          })
        : apiFetch<{ starred: boolean }>(
            `/sessions/${sessionId}/star?attendee_id=${encodeURIComponent(attendeeId)}`,
            { method: 'DELETE' },
          ),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['portal-sessions', eventId] })
      void qc.invalidateQueries({ queryKey: ['session', vars.sessionId] })
      void qc.invalidateQueries({ queryKey: ['agenda', eventId, attendeeId] })
      void qc.invalidateQueries({ queryKey: ['sessions', eventId] })
    },
  })
}

export function useToggleSessionReminder(eventId: string, attendeeId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ sessionId, enabled }: { sessionId: string; enabled: boolean }) =>
      apiFetch<{ enabled: boolean }>(`/sessions/${sessionId}/reminder`, {
        method: 'PATCH',
        body: JSON.stringify({ attendee_id: attendeeId, enabled }),
      }),
    onSuccess: (_d, vars) => {
      void qc.invalidateQueries({ queryKey: ['session', vars.sessionId] })
      void qc.invalidateQueries({ queryKey: ['agenda', eventId, attendeeId] })
    },
  })
}

export function useUpdateAttendeePreferences(eventId: string, attendeeId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: { remindersEnabled?: boolean; webPushOptIn?: boolean }) =>
      apiFetch<RegistrationRecord>(`/attendees/${attendeeId}/preferences`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['agenda', eventId, attendeeId] })
    },
  })
}

// ---- RESERVATIONS ----
export interface EventReservationRow extends SessionReservationsDto {
  session: SessionRecord
}

export function useEventReservations(eventId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['reservations', eventId],
    queryFn: () => apiFetch<EventReservationRow[]>(`/events/${eventId}/reservations`),
    enabled: Boolean(eventId) && enabled,
  })
}

export function useCreateReservation(eventId: string, attendeeId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (sessionId: string) =>
      apiFetch<CreateReservationResult>('/reservations', {
        method: 'POST',
        body: JSON.stringify({ session_id: sessionId, attendee_id: attendeeId }),
      }),
    onSuccess: (_d, sessionId) => {
      void qc.invalidateQueries({ queryKey: ['portal-sessions', eventId] })
      void qc.invalidateQueries({ queryKey: ['session', sessionId] })
      void qc.invalidateQueries({ queryKey: ['agenda', eventId, attendeeId] })
      void qc.invalidateQueries({ queryKey: ['reservations', eventId] })
      void qc.invalidateQueries({ queryKey: ['sessions', eventId] })
    },
  })
}

export function useCancelReservation(eventId: string, attendeeId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ reservationId }: { reservationId: string; sessionId?: string }) =>
      apiFetch<{ cancelled: boolean }>(`/reservations/${reservationId}`, {
        method: 'DELETE',
      }),
    onSuccess: (_d, vars) => {
      void qc.invalidateQueries({ queryKey: ['portal-sessions', eventId] })
      if (vars.sessionId) {
        void qc.invalidateQueries({ queryKey: ['session', vars.sessionId] })
      }
      void qc.invalidateQueries({ queryKey: ['agenda', eventId, attendeeId] })
      void qc.invalidateQueries({ queryKey: ['reservations', eventId] })
      void qc.invalidateQueries({ queryKey: ['sessions', eventId] })
    },
  })
}

// ---- REGISTRATIONS & WAITLIST ----
export function useRegistrations(
  eventId: string | undefined,
  params: { q?: string; ticketTypeId?: string; status?: string; page?: number; pageSize?: number; all?: boolean; sort?: 'checked_in' } = {},
) {
  const qs = buildQuery({
    q: params.q,
    ticketTypeId: params.ticketTypeId,
    status: params.status,
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 25,
    all: params.all ? '1' : undefined,
    sort: params.sort,
  })
  return useQuery({
    queryKey: ['registrations', eventId, params],
    queryFn: () => apiFetch<RegistrationsResponseDto>(`/events/${eventId}/registrations${qs}`),
    enabled: Boolean(eventId),
  })
}

export function useExportRegistrations(eventId: string | undefined) {
  return useMutation({
    mutationFn: ({ q, ticketTypeId, status }: { q?: string; ticketTypeId?: string; status?: string }) =>
      apiFetch<RegistrationsResponseDto>(`/events/${eventId}/registrations${buildQuery({ q, ticketTypeId, status, all: 1 })}`),
  })
}

export function useCreateRegistration(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: {
      firstName: string
      lastName: string
      email: string
      phone?: string
      company: string
      jobTitle: string
      ticketTypeId: string
      addonIds?: string[]
      dietaryRequirements?: string
      discountCode?: string
      answers?: Record<string, string>
    }) =>
      apiFetch<RegistrationRecord>(`/events/${eventId}/registrations`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['registrations', eventId] })
      void qc.invalidateQueries({ queryKey: ['checkout', eventId] })
      void qc.invalidateQueries({ queryKey: ['overview', eventId] })
      void qc.invalidateQueries({ queryKey: ['outbox'] })
    },
  })
}

export function useCheckout(eventId: string | undefined) {
  return useQuery({
    queryKey: ['checkout', eventId],
    queryFn: () => apiFetch<Pick<RegistrationsResponseDto, 'ticketTypes' | 'addons' | 'questions'>>(`/events/${eventId}/checkout`),
    enabled: Boolean(eventId),
  })
}

export interface CheckoutQuote {
  ticketCents: number
  totalCents: number
  discount: { code: string; percentOff: number } | null
}

export function useCheckoutQuote(eventId: string) {
  return useMutation({
    mutationFn: (payload: { ticketTypeId: string; addonIds: string[]; discountCode?: string }) =>
      apiFetch<CheckoutQuote>(`/events/${eventId}/checkout/quote`, { method: 'POST', body: JSON.stringify(payload) }),
  })
}

export function useRegistrationAction(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      registrationId,
      action,
    }: {
      registrationId: string
      action: 'checkin' | 'print_badge' | 'resend_confirmation' | 'cancel' | 'refund'
    }) =>
      apiFetch<RegistrationRecord>(`/registrations/${registrationId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['registrations', eventId] })
      void qc.invalidateQueries({ queryKey: ['overview', eventId] })
      void qc.invalidateQueries({ queryKey: ['outbox'] })
    },
  })
}

export function useJoinWaitlist(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: { ticketTypeId: string; name: string; email: string; company?: string }) =>
      apiFetch<WaitlistEntryRecord>(`/events/${eventId}/waitlist`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['registrations', eventId] })
    },
  })
}

export function useOfferWaitlistTicket(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (entryId: string) =>
      apiFetch<WaitlistEntryRecord>(`/waitlist/${entryId}/offer`, { method: 'POST' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['registrations', eventId] })
      void qc.invalidateQueries({ queryKey: ['outbox'] })
    },
  })
}

// ---- ANNOUNCEMENTS ----
export function useAnnouncements(eventId: string | undefined, attendeeId?: string) {
  return useQuery({
    queryKey: ['announcements', eventId, attendeeId],
    queryFn: () => apiFetch<AnnouncementRecord[]>(`/events/${eventId}/announcements${buildQuery({ attendee: attendeeId })}`),
    enabled: Boolean(eventId),
  })
}

export function useCreateAnnouncement(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: {
      subject: string
      body: string
      audience: 'everyone' | string
      channels: OutboxChannel[]
      scheduledFor?: string
    }) =>
      apiFetch<AnnouncementRecord>(`/events/${eventId}/announcements`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['announcements', eventId] })
      void qc.invalidateQueries({ queryKey: ['outbox'] })
    },
  })
}

// ---- SESSION SCAN, STAFF & REPORTS ----
export function useEventDevices(eventId: string | undefined) {
  return useQuery({
    queryKey: ['devices', eventId],
    queryFn: () => apiFetch<{ devices: StaffDeviceRecord[]; rooms: VenueRoom[] }>(`/events/${eventId}/devices`),
    enabled: Boolean(eventId),
  })
}

export function useUpdateDevice(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ deviceId, assignedRoomId }: { deviceId: string; assignedRoomId: string }) =>
      apiFetch<StaffDeviceRecord>(`/devices/${deviceId}`, {
        method: 'PATCH',
        body: JSON.stringify({ assignedRoomId }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['devices', eventId] })
    },
  })
}

export function useStaffSignIn() {
  return useMutation({
    mutationFn: (staffCode: string) =>
      apiFetch<{ device: StaffDeviceRecord; event: EventRecord }>('/staff/signin', {
        method: 'POST',
        body: JSON.stringify({ staff_code: staffCode }),
      }),
  })
}

export function useUploadStaffScans(eventId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: {
      device_id: string
      event_id: string
      session_id: string
      offline?: boolean
      scans: { badge_code: string; attendee_id?: string; scanned_at: string }[]
    }) =>
      apiFetch<{ uploaded: number; queued: number; badgeCodes: string[] }>('/staff/scans', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      if (eventId) {
        void qc.invalidateQueries({ queryKey: ['devices', eventId] })
        void qc.invalidateQueries({ queryKey: ['attendance-report', eventId] })
      }
    },
  })
}

export function useSyncStaffScans(eventId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (deviceId: string) =>
      apiFetch<{ uploaded: number; synced_at: string }>(`/staff/devices/${deviceId}/sync`, { method: 'POST' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['devices', eventId] })
      void qc.invalidateQueries({ queryKey: ['attendance-report', eventId] })
    },
  })
}

export function useAttendanceReport(eventId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['attendance-report', eventId],
    queryFn: () => apiFetch<SessionAttendanceDto[]>(`/events/${eventId}/reports/attendance`),
    enabled: Boolean(eventId) && enabled,
  })
}

export function usePayoutsReport(eventId: string | undefined) {
  return useQuery({
    queryKey: ['payouts-report', eventId],
    queryFn: () => apiFetch<PayoutRecord[]>(`/events/${eventId}/reports/payouts`),
    enabled: Boolean(eventId),
  })
}

// ---- INTEGRATIONS, API KEYS & WEBHOOKS ----
export interface IntegrationsResponse {
  integrations: IntegrationRecord[]
  apiKeys: ApiKeyRecord[]
  webhooks: WebhookRecord[]
}

export function useAccountIntegrations(accountId: string | undefined) {
  return useQuery({
    queryKey: ['integrations', accountId],
    queryFn: () => apiFetch<IntegrationsResponse>(`/accounts/${accountId}/integrations`),
    enabled: Boolean(accountId),
  })
}

export function useUpdateIntegration(accountId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      integrationId,
      patch,
    }: {
      integrationId: string
      patch: { connected?: boolean; propertyMappings?: { source: string; target: string }[] }
    }) =>
      apiFetch<IntegrationRecord>(`/integrations/${integrationId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['integrations', accountId] })
    },
  })
}

export function useCreateApiKey(accountId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (name: string) =>
      apiFetch<ApiKeyRecord & { plaintextOnce: string }>(`/accounts/${accountId}/api-keys`, {
        method: 'POST',
        body: JSON.stringify({ name }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['integrations', accountId] })
    },
  })
}

export function useRevokeApiKey(accountId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (keyId: string) =>
      apiFetch<{ revoked: boolean }>(`/api-keys/${keyId}`, { method: 'DELETE' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['integrations', accountId] })
    },
  })
}

export function useCreateWebhook(accountId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: {
      url: string
      events: ('session.changed' | 'reservation.created' | 'reservation.cancelled')[]
    }) =>
      apiFetch<WebhookRecord>(`/accounts/${accountId}/webhooks`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['integrations', accountId] })
    },
  })
}

export function useToggleWebhook(accountId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ webhookId, active }: { webhookId: string; active: boolean }) =>
      apiFetch<WebhookRecord>(`/webhooks/${webhookId}`, {
        method: 'PATCH',
        body: JSON.stringify({ active }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['integrations', accountId] })
    },
  })
}

// ---- PROTOTYPE OUTBOX ----
export function useOutbox(enabled = true) {
  return useQuery({
    queryKey: ['outbox'],
    enabled,
    queryFn: () =>
      apiFetch<{
        messages: OutboxMessageRecord[]
        pendingChangeAlerts: PendingChangeAlertRecord[]
      }>('/prototype/outbox'),
  })
}

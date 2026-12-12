import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/api/client'
import { IDEA_ID, type SponsorLeadsResponse, type SponsorSummary } from './types'

/** Typed hooks for this idea's mock API. Components use these, never src/mocks. */
// The clock is part of the key because lead totals depend on the demo time.
export function useSponsors(eventId: string | undefined, clockIso: string) {
  return useQuery({
    queryKey: ['ideas', IDEA_ID, 'sponsors', eventId, clockIso],
    queryFn: () => apiFetch<SponsorSummary[]>(`/ideas/${IDEA_ID}/events/${eventId}/sponsors`),
    enabled: Boolean(eventId),
  })
}

export function useSponsorLeads(eventId: string | undefined, sponsorId: string | null, clockIso: string) {
  return useQuery({
    queryKey: ['ideas', IDEA_ID, 'leads', eventId, sponsorId, clockIso],
    queryFn: () => apiFetch<SponsorLeadsResponse>(`/ideas/${IDEA_ID}/events/${eventId}/sponsors/${sponsorId}/leads`),
    enabled: Boolean(eventId && sponsorId),
  })
}

/** Types shared by this idea's UI, hooks, seed and mock handlers. */
export const IDEA_ID = 'sponsor-lead-capture'

export type SponsorTier = 'Platinum' | 'Gold' | 'Silver'

/** 1 = Cold, 2 = Warm, 3 = Hot. */
export type LeadRating = 1 | 2 | 3

export interface Sponsor {
  id: string
  eventId: string
  name: string
  tier: SponsorTier
  boothNumber: string
}

export interface SponsorLead {
  id: string
  eventId: string
  sponsorId: string
  attendeeName: string
  company: string
  jobTitle: string
  /** UTC ISO, set when the sponsor scanned the attendee's badge */
  scannedAt: string
  rating: LeadRating
  note: string
}

/** A sponsor with lead totals, counted up to the demo clock. */
export interface SponsorSummary extends Sponsor {
  leadCount: number
  hotLeadCount: number
  /** UTC ISO of the most recent scan, or null when nothing has been scanned yet */
  lastScanAt: string | null
}

export interface SponsorLeadsResponse {
  sponsor: SponsorSummary
  leads: SponsorLead[]
}

export const RATING_LABELS: Record<LeadRating, string> = { 1: 'Cold', 2: 'Warm', 3: 'Hot' }

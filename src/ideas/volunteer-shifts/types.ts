/** Shared types for the volunteer-shifts idea (used by UI, hooks, seed and mock handlers). */
export const IDEA_ID = 'volunteer-shifts'

export interface ShiftVolunteer {
  /** Registration id for attendees who signed up in the portal; `vol-*` for organizer-added people. */
  id: string
  name: string
  email: string
  source: 'attendee' | 'organizer'
}

export interface VolunteerShift {
  id: string
  eventId: string
  role: string
  location: string
  /** UTC ISO */
  startTime: string
  /** UTC ISO */
  endTime: string
  needed: number
  volunteers: ShiftVolunteer[]
}

export interface CreateShiftInput {
  role: string
  location: string
  startTime: string
  endTime: string
  needed: number
}

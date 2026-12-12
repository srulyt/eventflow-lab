import type { MockDatabase } from '@/mocks/db/schema'
import { ideaTable } from '@/mocks/db/idea-store'
import { localToUtcIso } from '@/lib/time'
import { IDEA_ID, type ShiftVolunteer, type VolunteerShift } from './types'

const EVENT_ID = 'evt-dataops-2027'
const TZ = 'America/Chicago'

const people: ShiftVolunteer[] = [
  { id: 'vol-1', name: 'Marisol Ortega', email: 'marisol.ortega@example.com', source: 'organizer' },
  { id: 'vol-2', name: 'Devon Achterberg', email: 'devon.achterberg@example.com', source: 'organizer' },
  { id: 'vol-3', name: 'Kiri Waititi-Hale', email: 'kiri.waititi-hale@example.com', source: 'organizer' },
  { id: 'vol-4', name: 'Lukas Brandt', email: 'lukas.brandt@example.com', source: 'organizer' },
  { id: 'vol-5', name: 'Amara Okafor', email: 'amara.okafor@example.com', source: 'organizer' },
  { id: 'vol-6', name: 'Theo Lindqvist', email: 'theo.lindqvist@example.com', source: 'organizer' },
]

const SHIFTS: [day: string, start: string, end: string, role: string, location: string, needed: number, filled: number][] = [
  ['2027-03-16', '07:30', '10:30', 'Registration desk', 'Level 1 · Main lobby', 6, 5],
  ['2027-03-16', '10:15', '12:45', 'Room monitor', 'Room 18A · Level 3', 2, 1],
  ['2027-03-16', '12:30', '14:00', 'Lunch wayfinding', 'Level 4 · Ballroom foyer', 4, 2],
  ['2027-03-16', '13:30', '17:30', 'Speaker ready room', 'Room 12 · Level 1', 2, 2],
  ['2027-03-17', '07:30', '10:30', 'Registration desk', 'Level 1 · Main lobby', 4, 2],
  ['2027-03-17', '10:15', '12:45', 'Room monitor', 'Room 16A · Level 3', 2, 0],
  ['2027-03-18', '08:00', '11:00', 'Badge reprint & help desk', 'Level 1 · Main lobby', 3, 1],
  ['2027-03-18', '15:30', '18:00', 'Closing reception host', 'Level 4 · Ballroom D', 5, 0],
]

/** Fictional, deterministic seed for DataOps Summit 2027. Runs on every reset and scenario load. */
export function seed(db: MockDatabase): void {
  const shifts = ideaTable<VolunteerShift>(db, IDEA_ID, 'shifts')
  SHIFTS.forEach(([day, start, end, role, location, needed, filled], index) => {
    const id = `shift-${index + 1}`
    shifts[id] = {
      id,
      eventId: EVENT_ID,
      role,
      location,
      startTime: localToUtcIso(day, start, TZ),
      endTime: localToUtcIso(day, end, TZ),
      needed,
      volunteers: Array.from({ length: filled }, (_, i) => people[(index + i) % people.length]),
    }
  })
}

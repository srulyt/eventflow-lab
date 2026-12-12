import { lazy } from 'react'
import { HandHeart } from 'lucide-react'
import { defineIdea } from '@/ideas/define'

/**
 * Reference idea: a complete business concept that adds new screens for two personas,
 * its own mock API endpoints and its own seed data. Copy this folder's structure for new ideas
 * (or run `npm run new-idea`).
 */
export default defineIdea({
  id: 'volunteer-shifts',
  title: 'Volunteer shift sign-up',
  owner: 'Event Operations PM',
  status: 'Concept',
  problem:
    'Organizers staff registration desks and room monitors with volunteers coordinated in spreadsheets and email threads, so gaps are discovered on the morning of the event.',
  hypothesis:
    'Letting organizers post event-day shifts and attendees sign up in the Attendee Portal will fill more slots earlier and make understaffed shifts visible days ahead.',
  evidence:
    'Fictional: 5 of 8 enterprise organizers interviewed in Q3 2026 said volunteer coordination is their most manual event-day task.',
  feedbackTags: ['volunteer-shifts', 'event-day', 'attendee-portal'],
  flagDescription: 'Adds Organizer › Event day › Volunteers and Attendee Portal › Volunteer (off in the Dec 2026 baseline).',
  surfaces: [
    { label: 'Organizer › Event day › Volunteers', route: '/organizer/evt-dataops-2027/volunteers', persona: 'organizer-enterprise' },
    { label: 'Attendee Portal › Volunteer', route: '/portal/evt-dataops-2027/volunteer', persona: 'attendee' },
  ],
  routes: [
    {
      shell: 'organizer',
      path: 'volunteers',
      component: lazy(() => import('./VolunteerShiftsPage')),
      nav: { label: 'Volunteers', icon: HandHeart, group: 'Event day' },
    },
    {
      shell: 'portal',
      path: 'volunteer',
      component: lazy(() => import('./VolunteerSignupPage')),
      nav: { label: 'Volunteer', icon: HandHeart, shortLabel: 'Volunteer' },
    },
  ],
})

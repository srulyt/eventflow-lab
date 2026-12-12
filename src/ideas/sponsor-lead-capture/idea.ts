import { lazy } from 'react'
import { ScanLine } from 'lucide-react'
import { defineIdea } from '@/ideas/define'

/**
 * Sponsor lead capture. Auto-discovered; off by default (December 2026 baseline).
 * Guide: docs/IDEAS.md
 */
export default defineIdea({
  id: 'sponsor-lead-capture',
  title: 'Sponsor lead capture',
  owner: 'Sponsorship & Partnerships PM',
  status: 'Concept',
  problem:
    'Sponsors pay for booths but collect leads on paper or in their own apps, so organizers cannot prove sponsor ROI and sponsor renewals suffer.',
  hypothesis:
    'If organizers can see the leads captured per sponsor during the event and export them, they will be able to show sponsor ROI and renew more sponsors, measured by sponsor renewal rate.',
  evidence:
    'Fictional: 6 of 9 enterprise organizers interviewed in Q3 2026 said they cannot show sponsors a lead count at the post-event debrief, and cited that as the top reason sponsors hesitate to renew.',
  feedbackTags: ['sponsor-lead-capture', 'event-day', 'sponsors'],
  flagDescription: 'Adds Organizer › Event day › Sponsor leads: leads captured per sponsor, with CSV export (off in the Dec 2026 baseline).',
  surfaces: [
    { label: 'Organizer › Event day › Sponsor leads', route: '/organizer/evt-dataops-2027/sponsor-lead-capture', persona: 'organizer-enterprise' },
  ],
  routes: [
    {
      shell: 'organizer',
      path: 'sponsor-lead-capture',
      component: lazy(() => import('./SponsorLeadCapturePage')),
      nav: { label: 'Sponsor leads', icon: ScanLine, group: 'Event day' },
    },
  ],
})

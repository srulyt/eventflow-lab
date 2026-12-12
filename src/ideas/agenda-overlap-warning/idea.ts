import { defineIdea } from '@/ideas/define'

export default defineIdea({
  id: 'agenda-overlap-warning',
  title: 'My Agenda overlap warning',
  owner: 'Attendee Experience PM',
  status: 'Concept',
  problem:
    'Attendees frequently star overlapping sessions across tracks and do not notice double-booked slots until after exporting their calendar or walking between rooms.',
  hypothesis:
    'Surfacing time conflicts directly inside My Agenda helps attendees resolve clashes early without complicating the main session catalog.',
  evidence:
    'In a March 2025 usability study, 2 of 6 participants asked whether My Agenda warns about overlapping starred sessions.',
  feedbackTags: ['agenda-overlap-warning', 'my-agenda', 'attendee-portal'],
  flagDescription:
    'Warns attendees in My Agenda when two or more starred sessions overlap in time (off by default in Dec 2026 baseline).',
  variants: [
    { value: 'off', label: 'Off (Baseline)', description: 'Current Dec 2026 behavior: no overlap warning.' },
    {
      value: 'variant-a',
      label: 'Variant A — Day banner',
      description: 'Shows one summary banner at the top of each day listing overlapping sessions.',
    },
    {
      value: 'variant-b',
      label: 'Variant B — Card badges',
      description: 'Shows an inline overlap badge directly on each clashing session card.',
    },
  ],
  surfaces: [
    {
      label: 'Attendee Portal › My Agenda (Day 1 has DO27-001 & DO27-003 clash)',
      route: '/portal/evt-dataops-2027/agenda',
      persona: 'attendee',
    },
  ],
})

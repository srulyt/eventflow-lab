export interface IdeaMetadata {
  id: string
  flagId: string
  title: string
  owner: string
  status: 'Concept' | 'In Review' | 'Experiment'
  problem: string
  hypothesis: string
  evidence: string
  feedbackTags: string[]
  surfaces: { label: string; route: string; persona?: 'organizer-enterprise' | 'attendee' | 'staff' | 'organizer-small' }[]
}

export const IDEAS_REGISTRY: IdeaMetadata[] = [
  {
    id: 'agenda-overlap-warning',
    flagId: 'agenda-overlap-warning',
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
    surfaces: [
      {
        label: 'Attendee Portal › My Agenda (Day 1 has DO27-001 & DO27-003 clash)',
        route: '/portal/evt-dataops-2027/agenda',
        persona: 'attendee',
      },
    ],
  },
]

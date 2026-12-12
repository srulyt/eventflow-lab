# Idea: Volunteer shift sign-up (`volunteer-shifts`)

> **Reference idea.** It shows the full idea kit: new screens for two personas, an idea-owned mock API, seed data, a flag-gated nav and tests. Copy its structure, or run `npm run new-idea`.

- **Owner:** Event Operations PM
- **Status:** Concept
- **Flag:** `volunteer-shifts` (boolean, off by default and not part of December 2026 EventFlow)
- **Variants:** on / off

## Problem
Organizers staff registration desks and room monitors with volunteers coordinated in spreadsheets and email threads. Gaps are only discovered on the morning of the event.

## Hypothesis
If organizers can post event-day shifts and attendees can sign up in the Attendee Portal, more slots will fill earlier and understaffed shifts will be visible days ahead.

## Evidence
- Fictional: 5 of 8 enterprise organizers interviewed in Q3 2026 said volunteer coordination is their most manual event-day task.

## Where to see it
| Persona | Screen | Route |
|---|---|---|
| Nina (Organizer) | Event day › Volunteers | `/organizer/evt-dataops-2027/volunteers` |
| Priyanka (Attendee) | Volunteer | `/portal/evt-dataops-2027/volunteer` |

Turn it on with the Demo Panel (⇧D), on `/prototype/ideas`, or with `?flags=volunteer-shifts`.

## Files
| File | Purpose |
|---|---|
| `idea.ts` | `defineIdea()` metadata, flag, routes and nav entries (auto-discovered) |
| `types.ts` | Types shared by the UI and the mock layer |
| `seed.ts` | Fictional seed data in `db.ideas['volunteer-shifts']`, restored on every reset |
| `handlers.ts` | MSW endpoints under `/api/v2/ideas/volunteer-shifts/` |
| `api.ts` | TanStack Query hooks; components only use these |
| `VolunteerShiftsPage.tsx` | Organizer screen |
| `VolunteerSignupPage.tsx` | Attendee Portal screen |
| `volunteer-shifts.test.tsx` | Checks that the baseline is unchanged when off and that the flow works when on |

## Feedback Tags
`volunteer-shifts`, `event-day`, `attendee-portal`

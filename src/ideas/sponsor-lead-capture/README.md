# Idea: Sponsor lead capture (`sponsor-lead-capture`)

- **Owner:** Sponsorship & Partnerships PM
- **Status:** Concept
- **Flag:** `sponsor-lead-capture` (off by default and not part of December 2026 EventFlow)
- **Variants:** on / off

Sponsors scan attendee badges at their booth; organizers see leads per sponsor and can export them.

## Problem
Sponsors pay for booths but collect leads on paper or in their own apps, so organizers cannot prove sponsor ROI and sponsor renewals suffer.

## Hypothesis
If organizers can see the leads captured per sponsor during the event and export them, they will be able to show sponsor ROI and renew more sponsors, measured by sponsor renewal rate.

## Evidence
- Fictional: 6 of 9 enterprise organizers interviewed in Q3 2026 said they cannot show sponsors a lead count at the post-event debrief.
- Fictional: the same organizers named missing ROI proof as the top reason sponsors hesitate to renew.

## Key journey
1. Nina opens Event day › Sponsor leads.
2. She sees every sponsor with booth, tier, lead count and hot leads.
3. She opens a sponsor and sees its leads (attendee name, company, job title, scanned at, rating 1–3, note).
4. She exports that sponsor's leads as CSV.

## Data
- **Sponsor:** name, tier (Platinum / Gold / Silver), booth number.
- **Lead:** sponsor, attendee name, company, job title, scanned at, rating (1 Cold, 2 Warm, 3 Hot), note.

Stored in `db.ideas['sponsor-lead-capture']` (`sponsors`, `leads`); API under `/api/v2/ideas/sponsor-lead-capture/`:
`GET /events/:eventId/sponsors` and `GET /events/:eventId/sponsors/:sponsorId/leads`.

## Assumptions
- Only the organizer (Nina) view is built. The sponsor-side scanning app is out of scope; leads are seeded.
- Seed data covers DataOps Summit 2027 only (8 sponsors, about 110 leads). Other events show an empty state.
- Leads only exist once scanned, so totals follow the demo clock. At the default clock (before the event) every sponsor shows 0 leads. Use the **Event day** scenario (or `&scenario=event-day`) to see leads accumulate, and **Morning after** to see all of them.
- A **hot lead** is a lead rated 3. Ratings: 1 Cold, 2 Warm, 3 Hot.
- The sponsor's lead list is a view on the same route (`?sponsor=<id>`), so it can be linked to. Export covers all of a sponsor's leads, ignoring the on-screen filters, and is generated in the browser with the shared CSV helper.
- Read-only for organizers: no adding, editing or deleting leads, and no sponsor management.
- Sponsor and lead data is independent of the baseline attendee list (lead attendees are not matched to registrations).

## Where to see it
| Persona | Screen | Route |
|---|---|---|
| Nina (Organizer) | Organizer › Event day › Sponsor leads | `/organizer/evt-dataops-2027/sponsor-lead-capture` |

Turn it on with the Demo Panel (⇧D), on `/prototype/ideas`, or with `?flags=sponsor-lead-capture`.
Best demo link: `http://localhost:5173/?flags=sponsor-lead-capture&scenario=event-day#/organizer/evt-dataops-2027/sponsor-lead-capture`

## Feedback Tags
`sponsor-lead-capture`, `event-day`, `sponsors`

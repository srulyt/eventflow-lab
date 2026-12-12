# Idea: My Agenda Overlap Warning (`agenda-overlap-warning`)

- **Owner:** Attendee Experience PM
- **Status:** Concept / Ready for usability testing
- **Flag:** `agenda-overlap-warning` (off by default — NOT part of December 2026 EventFlow)
- **Variants:**
  - `off`: Baseline December 2026 behavior (no overlap warning).
  - `variant-a`: Single warning banner at the top of each day listing clashing time slots.
  - `variant-b`: Inline amber overlap badge directly on each clashing session card.

## Problem
Attendees frequently star multiple sessions in the same time slot while browsing a multi-track conference (for example, Priyanka Shah starred both `DO27-001` and `DO27-003` at 10:30 on Day 1). Today, My Agenda shows starred sessions chronologically without calling out clashes, causing attendees to miss the conflict until they walk between rooms.

## Hypothesis
Surfacing time overlaps directly in My Agenda will help attendees trim conflicts before the event starts and increase confidence in their exported calendar, without adding clutter to the session catalog.

## Evidence
- In the March 2025 Attendee Portal usability study, **2 of 6 participants** spontaneously asked whether My Agenda warns about overlapping starred sessions.
- Support tickets from multi-track conferences occasionally mention attendees discovering double-booked slots only after exporting `.ics` files.

## Feedback Tags
`agenda-overlap-warning`, `my-agenda`, `attendee-portal`, `usability-study-mar-2025`

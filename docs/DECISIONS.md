# Architectural & Product Decisions

This file records assumptions and design decisions made autonomously while building the EventFlow clickable prototype.

## 1. Repository & Base Path Configuration
- **Decision:** Configure Vite `base` dynamically via `process.env.VITE_BASE_PATH || '/'` (defaulting to `/` in dev and `/<repo-name>/` in GitHub Pages deploy workflow).
- **Rationale:** Ensures local dev, local sub-path preview verification, and GitHub Pages sub-path hosting all work seamlessly without hardcoded paths. MSW worker URL and scope are derived from `import.meta.env.BASE_URL`, and React Router uses `HashRouter` so client routes never require server rewrites.

## 2. URL Query Parameters with HashRouter
- **Decision:** Read prototype state query params (`persona`, `event`, `clock`, `scenario`, `flags`, `present`) from both `window.location.search` and any query string inside `window.location.hash` (hash query takes precedence if both exist). "Copy link" writes query parameters onto the base URL before the `#/...` route (e.g. `https://host/base/?persona=attendee&clock=...#/portal/dataops-2027`).
- **Rationale:** Standard query strings before `#` survive hash route navigation cleanly and match the example format in Section 6 (`?persona=attendee&clock=2027-03-17T10:10&flags=agenda-overlap-warning`).

## 3. Plan-Gated Navigation in Organizer Shell
- **Decision:**
  - `Reservations` appears in the left navigation **only** when the account has the Session Reservations add-on (per Section 3.1: "Reservations (only with the add-on)").
  - `Session Scan` appears in the left navigation for all accounts, but is rendered as a disabled nav item with an `"Enterprise plan"` tooltip for Starter/Pro accounts (such as Riverbend Chamber of Commerce).
- **Rationale:** Satisfies both requirements in Section 3.1 faithfully without showing an unavailable add-on tab to Pro customers while clearly signaling Enterprise-only plan gating.

## 4. Interest Calculation & 15-Minute Refresh Behavior
- **Decision:**
  - Each seeded session stores a deterministic `finalInterestTarget` (computed during seed with the required distribution: ~75 average, ~15% over capacity mostly in AI & ML in Production / Data Engineering 80–150 seat rooms, ~20% under 40% mostly in ballrooms).
  - Organizers see Interest evaluated at the most recent 15-minute floor bucket of the demo clock (`as_of = floorTo15Min(now)`), with the subtitle showing `"Interest updated X min ago"`.
  - Before the event's `catalogPublishedAt` (or while catalog status is `draft`), baseline seeded Interest is `0`.
  - Between `catalogPublishedAt` and session `startTime`, baseline seeded Interest follows a monotonically non-decreasing concave ramp (`progress^0.55`, yielding ~60% of final target two weeks before DataOps when 2 weeks of the 4-week window have elapsed).
  - Explicit interactive star/unstar actions taken by attendees in the prototype are stored as deltas on top of the seeded baseline (clamped `>= 0`), so starring a session in the Attendee Portal immediately affects the attendee's agenda and reflects in Organizer Interest once the 15-minute tick (or immediate refresh when appropriate — we apply interactive deltas at `now` if `as_of` includes them, or include interactive stars created at `<= now` in the 15-min bucket while keeping baseline strictly monotonic). Specifically: to satisfy "never decreasing" when advancing time and to make interactive demos responsive, baseline seeded stars ramp strictly monotonically with `floorTo15Min(now)`, and interactive stars added in the prototype at time `<= now` are included in the current count.
- **Rationale:** Keeps Interest 100% deterministic, zero before publish, monotonic as time moves forward, and immediately verifiable in demos and tests.

## 5. Change-Alert Batching & Coalescing
- **Decision:**
  - When an organizer edits a session's `startTime`, `endTime`, or `roomId`, the mock backend records a pending change event in the DB (`pendingChangeAlerts`) for that session with `queuedAt = now`, recording the original values (if first change in the current hour window) and the latest values.
  - Editing `title`, `abstract`, `speakers`, `track`, `tags`, `format`, `level`, `roomCapacity`, or `reservationRequired` does **not** queue a change alert.
  - Pending alerts are flushed into the `Outbox` (both `email` and `web_push` channels, counting starred attendees and push-opted-in starred attendees) whenever `now` reaches or passes the next top-of-the-hour boundary (`Math.ceil` to `:00` after `queuedAt`).
  - Multiple time/room edits to the same session before that `:00` boundary coalesce into a single alert entry containing the latest time and room.
  - Organizers never see change-alert status or delivery history in the product UI; only the Prototype Outbox displays them.

## 6. Nightly Session Scan Processing (02:00 UTC)
- **Decision:**
  - A completed session's attendance is available from `GET /api/v2/sessions/{session_id}/attendance` and shown in the Session Attendance report **only if** at least one `02:00 UTC` processing boundary has passed after the session's `endTime` (`now >= next0200UtcAfter(session.endTime)`).
  - Unprocessed scans captured via the Staff App are stored in `sessionScans`; when `now` crosses `02:00 UTC` after a session ends, duplicate scans (same `sessionId` + `attendeeId`) are deduplicated and merged with the deterministic seeded attendance for that session.
  - Utilization percentage is `Math.round((scannedAttendance / roomCapacity) * 1000) / 10` (or integer percentage where whole, never capped at 100%).

## 7. DataOps 2027 Session Details Fixture
- **Decision:** Create `src/mocks/fixtures/dataops-summit-2027-details.ts` as a static TypeScript module containing hand-crafted/pre-generated 2–3 sentence abstracts, 1–2 invented speakers (or 3 panelists + 1 moderator for panels) matching each session's `speaker_company`, and 2–4 topic/level tags for all 96 sessions (`DO27-001` through `DO27-096`). No text is generated at runtime for DataOps 2027.
- **Rationale:** Matches Section 4.2 strictly ("Store all of this in a fixture file. Never generate text at runtime.") while keeping all fictional names, companies, and abstracts high-quality and domain-authentic.

## 8. Attendee Persona & Registration Defaults
- **Decision:**
  - Priyanka Shah (`priyanka.shah@halvorsen-freight.example.com`, Senior Data Engineer, Halvorsen Freight) is seeded with registration ID `reg-priyanka-shah`, badge code `DO27-1001`, ticket type `Full Conference Pass`, checked in on event days, reminders on, web push on, and the exact 12 starred sessions listed in Section 4.2.
  - Default staff sign-in code for Chris Novak at DataOps Summit 2027 is `DATAOPS-18A` (displayed as a quick-fill hint on the Staff App sign-in screen so PMs can sign in with one click or by typing).
  - Payouts report includes historical payouts spanning before and after 1 Oct 2026 so the fee-column change (combined fees before 1 Oct 2026; separate Stripe fees & EventFlow fees from 1 Oct 2026 onward) is immediately visible in SummitWorks and Riverbend accounts.

## 9. Styling & Component Architecture
- **Decision:** Use Tailwind CSS v4 with shadcn/ui (`new-york` style, `Inter Variable` self-hosted font via `@fontsource-variable/inter`), brand blue `#2563EB` for product primary actions/links/active nav/filled stars, and violet (`#7C3AED`) exclusively for prototype chrome (`src/prototype/`).
- **Rationale:** Creates an unmistakable visual boundary between the authentic December 2026 EventFlow product and PM prototype tooling.

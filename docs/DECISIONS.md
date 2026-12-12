# Architectural & Product Decisions

This file records assumptions and design decisions made autonomously while building the EventFlow clickable prototype.

The package is named `eventflow-prototype`; the existing `eventflow-lab` checkout, Git history, and remote are kept intact.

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
  - DataOps and Riverbend count per-attendee stars. DataOps seeded stars follow `progress^0.73`, yielding about 60% of the final target two weeks out. Other portfolio events use lightweight simulated aggregates with time-stamped interactive deltas.
  - Star and unstar actions update My Agenda immediately. Organizer Interest reflects them at the next 15-minute tick. The baseline seed rises monotonically without edits; an attendee unstar can lower the count.
- **Rationale:** Keeps Interest deterministic and makes message reach traceable to fictional attendees in the two main walkthroughs, without showing organizers any Interest history.

## 5. Change-Alert Batching & Coalescing
- **Decision:**
  - When an organizer edits a session's `startTime`, `endTime`, or `roomId`, the mock backend records a pending change event in the DB (`pendingChangeAlerts`) for that session with `queuedAt = now`, recording the original values (if first change in the current hour window) and the latest values.
  - Editing `title`, `abstract`, `speakers`, `track`, `tags`, `format`, `level`, `roomCapacity`, or `reservationRequired` does **not** queue a change alert.
  - Pending alerts are flushed into the `Outbox` once the demo clock reaches the first `:00` strictly after the first change. Email goes to active starred attendees and web push only to starred attendees who opted in.
  - Multiple time/room edits to the same session before that `:00` boundary coalesce into a single alert entry containing the latest time and room.
  - Organizers never see change-alert status or delivery history in the product UI; only the Prototype Outbox displays them.

## 6. Nightly Session Scan Processing (02:00 UTC)
- **Decision:**
  - A completed session's attendance is available from `GET /api/v2/sessions/{session_id}/attendance` and shown in the Session Attendance report **only if** at least one `02:00 UTC` processing boundary has passed after the session's `endTime` (`now >= next0200UtcAfter(session.endTime)`).
  - Unprocessed scans captured via the Staff App are stored in `sessionScans`; when `now` crosses `02:00 UTC` after a session ends, duplicate scans (same `sessionId` + `attendeeId`) are deduplicated and merged with the deterministic seeded attendance for that session.
  - Utilization is rounded to a whole percent and never capped. Imported scan batches become reportable at the first `02:00 UTC` run after upload and session end.

## 7. DataOps 2027 Session Details Fixture
- **Decision:** Create `src/mocks/fixtures/dataops-summit-2027-details.ts` as a static TypeScript module containing hand-crafted/pre-generated 2–3 sentence abstracts, 1–2 invented speakers (or 3 panelists + 1 moderator for panels) matching each session's `speaker_company`, and 2–4 topic/level tags for all 96 sessions (`DO27-001` through `DO27-096`). No text is generated at runtime for DataOps 2027.
- **Rationale:** Matches Section 4.2 strictly ("Store all of this in a fixture file. Never generate text at runtime.") while keeping all fictional names, companies, and abstracts high-quality and domain-authentic.

## 8. Attendee Persona & Registration Defaults
- **Decision:**
  - Priyanka Shah (`priyanka.shah@halvorsen-freight.example.com`, Senior Data Engineer, Halvorsen Freight) is seeded with registration ID `reg-priyanka-shah`, badge code `DO27-1001`, ticket type `Full Conference Pass`, checked in on event days, reminders on, web push on, and the exact 12 starred sessions listed in Section 4.2.
  - Default staff sign-in code for Chris Novak at DataOps Summit 2027 is `DATAOPS-18A` (displayed as a quick-fill hint on the Staff App sign-in screen so PMs can sign in with one click or by typing).
  - Payouts report includes historical payouts spanning before and after 1 Oct 2026 so the fee-column change (combined fees before 1 Oct 2026; separate Stripe fees & EventFlow fees from 1 Oct 2026 onward) is immediately visible in SummitWorks and Riverbend accounts.

## 9. Styling & Component Architecture
- **Decision:** Use Tailwind CSS v4 with shadcn/ui (Radix Nova, self-hosted Inter Variable), brand blue `#2563EB` for product primary actions/links/active nav/filled stars, and violet exclusively for prototype chrome (`src/prototype/`).
- **Rationale:** Creates an unmistakable visual boundary between the authentic December 2026 EventFlow product and PM prototype tooling.
- **Design system (redesign):** The UI was rebuilt around a written design system in `docs/DESIGN.md`:
  - Tokens in `src/index.css`.
  - Shared building blocks in `src/components/shared/Page.tsx`.
  - One page grammar everywhere.
  - Track identity colors (`src/lib/tracks.ts`, shown as a dot on the brief's gray track chip).
  - Event-phase badges driven by the demo clock (`src/lib/event-phase.ts`).
- **Organizer navigation grouping:** The left nav keeps the brief's exact item order but groups it under Plan, Event day, Insights and Setup. An event context card sits above the groups. Below 1024 px the nav moves into a slide-out drawer, not a horizontal strip.
- **Prototype bar:** The bar is a single 40 px violet row. Its persona chip reflects the screen being viewed (for example, the portal always shows Priyanka), and the stored demo persona is still used for launching. Product shells offset their sticky headers by `--proto-offset`, which is 0 in presentation mode.
- **No new capabilities from the redesign:** Interest stays a plain current count. There is no capacity ratio bar, trend, forecast or over-capacity alert, because those belong to section 3.6.

## 10. Simulation Boundaries

- QR capture accepts a demo badge ID or pasted QR value. The camera button picks a fictional registered attendee; no camera, print driver, or notification permission is requested. Device-offline queue state survives reload via the mock database.
- Checkout sells one ticket per run; `TEAM5` is visible as a configured group discount and cannot be redeemed in that checkout. Wi-Fi, badge printing, payment, and external integrations are simulations.
- Compare panes share a clock state at launch but use separate, freshly seeded data. Feedback is retained when resetting product data. Export/import is a versioned product-data snapshot, not a capture of the browser's local feedback and settings.
- The March Business Before Hours event is a representative occurrence of the monthly breakfast. No recurring-event scheduling UI was added.

## 11. Idea Kit (extending the prototype)
- **Decision:** Each idea is a self-contained folder (`src/ideas/<idea-id>/`) discovered with Vite `import.meta.glob`:
  - `idea.ts`: metadata, the flag, routes and nav;
  - `handlers.ts`: MSW endpoints;
  - `seed.ts`: seed data.

  `defineIdea()` always creates an off-by-default flag. `FLAG_REGISTRY` is derived from the ideas.
- **Rationale:** Students and agents can add a complete business concept without editing shared registries, the router or the shells. That removes merge conflicts between student teams and makes "off = baseline" structural rather than a convention.
- **Data:** Idea data lives in `db.ideas[ideaId][table][rowId]` (schema v3), seeded at the end of `createSeededDatabase()`. It is therefore reset, scenario-loaded and exported with everything else. Idea endpoints sit under `/api/v2/ideas/<idea-id>/`. They are built with `src/mocks/ideas-kit.ts`, which applies the same network simulation and demo-clock job flushing as the baseline handlers.
- **Layering:** The UI registry (`src/ideas/index.ts`) imports only `idea.ts` files. Handlers and seeds are globbed by separate mock-layer registries (`src/ideas/handlers.ts`, `src/ideas/seeds.ts`), so components never import `src/mocks`.
- **Routes:** An idea route is rendered behind `IdeaRouteGate`. While the flag is off, it explains the idea and offers to switch it on, so shared links never dead-end. Idea nav items appear only while their flag is on, and carry a violet "Idea" marker.
- **Guardrails:** `src/test/ideas-registry.test.ts` validates every idea:
  - the ID matches the folder;
  - the flag is off by default;
  - the README has its required sections;
  - at least one surface is listed;
  - routes don't reuse a baseline path.
- **Bundle size:** Idea seeds and handlers are bundled with the mock backend in the entry chunk. Splitting them would create a circular chunk dependency, so `chunkSizeWarningLimit` is 750 kB and the reason is documented in `vite.config.ts`.
- **Agent access:**
  - `AGENTS.md` is the canonical, agent-neutral instruction file.
  - `CLAUDE.md` imports it. `.github/copilot-instructions.md`, `.github/instructions/*.instructions.md` (path-scoped), the `/new-idea` prompt and the `eventflow-idea` skill restate it for Copilot.
  - Humans start at `docs/STUDENT-GUIDE.md`.


# EventFlow Clickable Prototype — Build Plan

## Milestone 1: Scaffold, Tooling & Repo Foundation
- [x] Initialize Vite + React + TypeScript (strict) project in workspace root
- [x] Configure Tailwind CSS and shadcn/ui via CLI (`npx shadcn@latest init` + components)
- [x] Install dependencies (`msw`, `idb-keyval`, `zustand`, `@tanstack/react-query`, `@tanstack/react-table`, `react-router-dom`, `recharts`, `lucide-react`, `sonner`, `@faker-js/faker`, `papaparse`, `date-fns`, `@date-fns/tz`, `react-hook-form`, `zod`, `@hookform/resolvers`, `qrcode.react`, `@fontsource-variable/inter`)
- [x] Configure ESLint, Prettier, Vitest, Testing Library, and `npm run check`
- [x] Initialize MSW service worker (`public/mockServiceWorker.js`) with `BASE_URL`-aware registration

## Milestone 2: Deterministic Seed, Mock DB, Clock & API Layer (P0)
- [x] Save `src/mocks/fixtures/dataops-summit-2027-draft-agenda.csv` verbatim from appendix
- [x] Generate static fixture `src/mocks/fixtures/dataops-summit-2027-details.ts` (2–3 sentence abstracts, speakers from listed company / 3 panelists + moderator for panels, 2–4 tags per session — zero runtime text generation)
- [x] Implement demo clock (`src/prototype/clock.ts`) as single source of truth for "now"
- [x] Implement deterministic seeders:
  - [x] SummitWorks account + DataOps Summit 2027 (full detail: 14 rooms, 96 sessions, ~1,180 registrations, tickets, discount codes, Priyanka Shah's 12 stars, Interest curve, post-event scans)
  - [x] HealthTech Forward 2026 (completed: 104 sessions, 7 tracks, Cumberland A/B, `EV-26258-S043` exact stats, ~15% over capacity, ~20% under 40%, max ~166%)
  - [x] SummitWorks 15 additional 2027 portfolio events (lazy deterministic catalog generation on first open)
  - [x] Riverbend Chamber of Commerce account (Pro plan, Annual Meeting & Business Expo 2027, Business Before Hours, Golf Outing 2027 with 12-person sold-out waitlist)
- [x] Build pluggable mock DB (`src/mocks/db`) with IndexedDB (`idb-keyval`) in browser and in-memory store in tests, versioned storage key, export/import/reset
- [x] Implement MSW 2 handlers under `${BASE_URL}api/v2/` mirroring documented public API + screen endpoints, enforcing exact Dec 2026 product rules (title-only search, Interest 15-min refresh & ramp, reservations full/closed/overlap/cancel/addon, change-alert hourly coalescing, 02:00 UTC nightly scan processing, latency/error/offline simulation)
- [x] Build typed API client and TanStack Query hooks in `src/api/`

## Milestone 3: Prototype Toolkit Core, Shells & P0 Screens
- [x] Build Prototype Zustand store (`src/prototype/store.ts`), URL query state sync (`src/prototype/url-state.ts`), feature flag registry (`src/prototype/flags.ts`)
- [x] Build Prototype Bar (violet accent, persona, clock, scenario, flags, Demo panel, Feedback, Copy link), Demo Panel (`Shift+D`), Presentation Mode (`Shift+P`), Launcher (`/`)
- [x] Build Organizer Shell (`src/app/shells/OrganizerShell.tsx`) with top bar, event switcher, left nav, plan-gated tooltips, and Account Home
- [x] Build Organizer Sessions screen (table, sorting on all columns incl. Interest, day/track filters, title-only search, 15-min subtitle & footnote, Add/Edit side sheet, CSV Import with validation preview, CSV Export, Draft/Scheduled/Published catalog state)
- [x] Build Attendee Portal Shell (`src/app/shells/PortalShell.tsx`, mobile-first 375px bottom tab bar + desktop nav)
- [x] Build Attendee Portal screens:
  - [x] Event home (branded hero, Now & Next during event hours, latest announcements, My QR modal)
  - [x] Sessions (title-only search, track/tags dropdowns, day chips, aria-live result count, star toggle)
  - [x] Session detail (chips, When/Where + venue map link, About, Speakers with initials avatars, side card with My Agenda toggle, single-session `.ics`, reminder toggle, reservation button/status)
  - [x] My Agenda (day chips, blue accent bar cards, `.ics` export, global reminders toggle, footnote)
  - [x] Venue map (zoomable multi-level SVG floor plan with room highlighting)
  - [x] Announcements (newest first, simulated web push opt-in) & Me (ticket + QR)

## Milestone 4: P1 Organizer, Staff, Public Registration & Prototype Features
- [x] Build Organizer Overview (KPI cards, registrations-over-time Recharts chart, ticket-type breakdown, recent registrations, catalog status)
- [x] Build Organizer Registrations (paged searchable table, filters, CSV export, attendee drawer with resend confirmation/cancel/refund, tabs: Ticket types, Discount codes, Ticket waitlist with Offer ticket, Registration form with conditional question)
- [x] Build Organizer Reservations (add-on screen: sessions requiring reservation, reserved/capacity/remaining, attendee list, no waitlist)
- [x] Build Organizer Announcements (compose email/web push, send now/schedule, sent history)
- [x] Build Organizer Session Scan (devices v6.4, room assignments, overnight processing banner, no live occupancy)
- [x] Build Staff App (`/staff`, phone frame on desktop, staff code sign-in, Home, Check-in + simulated Print badge, Session Scan + Web Audio confirmation tone + duplicate scans, Offline toggle + queued batch sync)
- [x] Build Organizer Reports: Session Attendance (HealthTech 2026 & post-event DataOps, uncapped utilization %, filters, CSV export), Registrations report, Payouts report (separate vs combined fees split at 1 Oct 2026)
- [x] Build Public Registration (`/register/:eventId`: multi-step wizard, conditional dietary question, discount code, Test mode payment, confirmation with QR + `.ics`, Join waitlist for sold-out tickets)
- [x] Implement all 9 Scenarios (`src/mocks/scenarios/`)
- [x] Build Outbox (`/prototype/outbox`) + simulated portal push notification toasts
- [x] Build Ideas registry, `agenda-overlap-warning` example idea (Variant A banner / Variant B card badges), and Ideas page (`/prototype/ideas`)
- [x] Build Feedback sheet, Feedback page (`/prototype/feedback`) with filters, Markdown/CSV/JSON export, clipboard copy, optional GitHub issue link

## Milestone 5: P2 Screens, Compare View, Feedback Pins & Repo Extras
- [x] Build Organizer Check-in & badges (checked-in vs registered, search-and-check-in, recent check-ins, badge preview + printer status)
- [x] Build Organizer Integrations (Salesforce, HubSpot property mapping, Zoom, Teams, Stripe test mode, `ef_demo_` REST API keys create/revoke, webhooks list)
- [x] Build Organizer Settings (event details & timezone, email sender name, portal branding accent/logo, team members, read-only plan & add-ons)
- [x] Build Compare view (`/prototype/compare`) with dual side-by-side iframes under two flag sets
- [x] Build optional numbered Feedback Pins overlay
- [x] Write repo extras: `.github/copilot-instructions.md`, `.github/prompts/new-idea.prompt.md`, `.devcontainer/devcontainer.json`, `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `README.md`

## Milestone 6: Testing, Sub-path Build & Visual Verification
- [x] Write Vitest + Testing Library + MSW Node tests covering Section 11:
  - [x] Seed determinism
  - [x] Title-only search
  - [x] Reservation rules (full, closed, overlap, cancel, add-on)
  - [x] Change alerts (time/room only, hourly batches, coalescing)
  - [x] Interest ramp and quarter-hour refresh
  - [x] Scan data appearing only after the 02:00 UTC nightly run
  - [x] Every top-level route rendering against the mock API
- [x] Run `npm run check` (typecheck, lint, test, build) and resolve all warnings/errors
- [x] Verify the production build at `/eventflow-lab/` with a controlling MSW service worker
- [x] Walk persona and toolkit routes at 375px and 1280px in Chromium; verify test checkout, staff queue persistence, CSV import, and hourly alerts, with no console warnings/errors or off-origin requests
- [x] Final commit and summary

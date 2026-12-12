# EventFlow Clickable Prototype

A **frontend-only, high-fidelity clickable prototype** of **EventFlow** (December 2026 baseline) — a fictional event-registration and event-management SaaS product built for product managers to brainstorm features, run usability feedback sessions, and share interactive walkthroughs with stakeholders.

> **Fictional data notice:** Every person, company, event, email (`@example.com`), phone number (`555-01xx`), payment (Test mode), and metric in this application is completely fictional. There is no real backend; every API request is answered locally in the browser by Mock Service Worker 2 backed by IndexedDB.

## Quick Start

Requires **Node.js 22 LTS** or newer.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).
Start with **Open as Nina** for the Sessions dashboard, or pick a scenario to rewind the demo to a known state.

> **Extending the prototype?** Students: start with **[`docs/STUDENT-GUIDE.md`](docs/STUDENT-GUIDE.md)**. AI agents: start with **[`AGENTS.md`](AGENTS.md)**. Turning a business concept into a working, flag-gated screen takes one brief (`docs/templates/concept-brief.md`) and one command (`npm run new-idea`).

### Available Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start Vite dev server with MSW 2 mock API |
| `npm run build` | Type-check and build production bundle (MSW runs in production too) |
| `npm run preview` | Preview the built production bundle locally |
| `npm run typecheck` | Run TypeScript strict checks (`tsc -b --noEmit`) |
| `npm run lint` | Run ESLint across `src/` |
| `npm run test` | Run Vitest + Testing Library + MSW Node suite |
| `npm run check` | Run `typecheck`, `lint`, `test`, and `build` |
| `npm run new-idea -- <id> --title "…" --shell organizer\|portal\|standalone\|inline` | Scaffold a working, feature-flagged idea in `src/ideas/<id>/` |

## Personas & Product Surfaces

No login is required — switching persona is the login. Launch any persona from `/` or the Demo Panel:

- **Nina Petrova** (Organizer · Enterprise, SummitWorks) — DataOps Summit 2027 (96 sessions, 6 tracks, Session Scan, Session Reservations add-on), HealthTech Forward 2026 (completed reports), plus 15 additional 2027 portfolio events generated deterministically on first open.
- **Priyanka Shah** (Attendee, Halvorsen Freight) — Mobile-first Attendee Portal with Event Home (Now & Next on event days), Sessions (title-only search), Session detail, My Agenda (`.ics` export & reminders), zoomable SVG Venue map, Announcements (simulated web push), and Me (QR pass).
- **Chris Novak** (Door Staff, Room 18A) — EventFlow Staff app v6.4 (`/staff`, staff code `DATAOPS-18A`) with QR check-in, simulated badge print, Session Scan with Web Audio tone, duplicate scan handling, and offline queue + batch sync.
- **Tom Becker** (Organizer · Small, Riverbend Chamber of Commerce, Pro plan) — Annual Meeting & Business Expo 2027, Business Before Hours, and sold-out Golf Outing 2027 (12-person ticket waitlist), with Enterprise-only plan gating.
- **Public Registration** (`/register/evt-dataops-2027`, `/register/evt-riverbend-golf-2027`) — Multi-step checkout with conditional dietary questions, discount codes, Test mode payment, QR confirmation, and sold-out waitlist signup.

## Prototype Toolkit

Prototype controls use a distinct **violet** chrome so they are never confused with EventFlow product UI:

- **Demo Panel (`Shift+D`):** Switch personas/accounts/events, scrub or play the single **Demo Clock** (at 60× speed, or jump `+15 min` / `+1 hour` / `+1 day` / presets), load any of the **9 built-in PM scenarios**, toggle feature flags, inject network latency/errors/offline mode, or reset/export/import IndexedDB state.
- **Presentation Mode (`Shift+P`):** Hides all prototype chrome for clean stakeholder demos, screenshots, and recordings. (Shortcuts ignore typing in inputs/textareas.)
- **Shareable Links (`Copy link`):** Captures persona, event, demo clock, scenario, active flags, and presentation mode in URL query params (e.g. `?persona=attendee&clock=2027-03-17T10:10&flags=agenda-overlap-warning#/portal/evt-dataops-2027/agenda`).
- **Outbox (`/prototype/outbox`):** Inspect every email and simulated web push message sent (confirmations, hourly coalesced session-change alerts, 15-minute reminders, announcements, waitlist offers) plus pending hourly batches.
- **Feedback (`/prototype/feedback` & Feedback button):** Capture reactions, ideas, questions, or bugs with auto-captured context and optional numbered screen pins. Export to Markdown, CSV, JSON, clipboard, or prefilled GitHub issues (set `VITE_FEEDBACK_REPO=owner/repo`).
- **Design system (`/prototype/design-system`):** A live gallery of every EventFlow token and component, with copy-paste usage snippets.
- **Ideas & Side-by-Side Compare (`/prototype/ideas`, `/prototype/compare`):** Toggle ideas (such as the example `agenda-overlap-warning` Variant A/B) and compare two flag sets side by side.

Product changes persist in IndexedDB; demo settings and feedback persist in local storage. Reset or scenario selection restores fictional product data without deleting captured feedback. Share links carry demo settings, not private browser edits or feedback. Compare uses independent copies of the seed at the same demo time, so changes in a pane don't affect the main demo.

## Built-in PM Scenarios

1. **Two weeks before DataOps** (default) — Nina, Tue 2 Mar 2027, 09:00 CT.
2. **Agenda planning just opened** — Mon 15 Feb 2027, 09:30 CT.
3. **Event day** — Priyanka, Wed 17 Mar 2027, 10:10 CT (DO27-051 moved to Room 19A at 10:05; alert waiting for 11:00 batch).
4. **Morning after** — Nina, Fri 19 Mar 2027, 08:00 CT (Session Attendance report populated after 02:00 UTC run).
5. **Reservations on** — Workshops in rooms ≤120 seats require reservations; one closes within the hour; Priyanka holds one and hits a fully reserved starred session.
6. **Night before the Annual Meeting** — Tom Becker, Wed 21 Apr 2027, 23:00 CT (workforce panel moderator cancelled; only 3 of 178 attendees starred sessions).
7. **HealthTech look-back** — Nina in HealthTech Forward 2026 reports (`EV-26258-S043` at 119% utilization).
8. **Brand-new event** — Empty draft event for empty states and CSV import.
9. **Slow and flaky** — 1,500 ms latency and 10% error rate.

## Design System

The design system is documented in three places:
- **`docs/DESIGN.md`**: the visual language (tokens, page grammar, accessibility rules).
- **`docs/COMPONENTS.md`**: the control library, with props, examples and recipes.
- **`/prototype/design-system`**: a live gallery of every component.

Build every screen, including ideas, from `src/components/shared/` (`PageHeader`, `Panel`, `StatCard`, `TrackBadge`, `StatusPill` …) and `src/components/ui/` (shadcn/ui) so it looks native to EventFlow.

## Extending the Prototype with Ideas

Every new concept is an **idea**: a self-contained folder in `src/ideas/<idea-id>/`, behind a flag that is off by default. Ideas are discovered automatically. An idea can add:
- organizer pages with sidebar entries;
- Attendee Portal pages with nav tabs;
- standalone pages at `/ideas/<id>`;
- inline changes to existing screens.

Each idea can also have its own mock API endpoints (`/api/v2/ideas/<id>/…`) and seed data that resets with the demo.

```bash
npm run new-idea -- sponsor-lead-capture --title "Sponsor lead capture" --shell organizer --group "Event day"
npm run dev   # open http://localhost:5173/?flags=sponsor-lead-capture#/organizer/evt-dataops-2027/sponsor-lead-capture
```

| Doc | Audience |
|---|---|
| [`docs/STUDENT-GUIDE.md`](docs/STUDENT-GUIDE.md) | Humans: setup, tour, concept brief, working with an agent, review and demo |
| [`AGENTS.md`](AGENTS.md) (plus `CLAUDE.md`, `.github/copilot-instructions.md`, `.github/instructions/`, `.github/skills/eventflow-idea/`, `/new-idea` prompt) | AI agents |
| [`docs/IDEAS.md`](docs/IDEAS.md) | Both: the complete idea guide (anatomy, mock API, tests, definition of done) |
| [`docs/templates/concept-brief.md`](docs/templates/concept-brief.md) | The business concept template |

Examples:
- `src/ideas/volunteer-shifts/`: organizer and attendee screens, with its own mock API.
- `src/ideas/sponsor-lead-capture/`: a read-only organizer dashboard with list → detail and CSV export, built by an agent from a one-page concept brief.
- `src/ideas/agenda-overlap-warning/`: an inline A/B change to My Agenda.

## Deploying to GitHub Pages

This repository includes `.github/workflows/deploy.yml`, which builds the app with `VITE_BASE_PATH=/<repo-name>/` and deploys `dist/` using the official GitHub Pages actions.

To enable deployment:
1. Open your repository **Settings › Pages**.
2. Under **Build and deployment › Source**, choose **GitHub Actions**.
3. Push to `main` (or run the **Deploy to GitHub Pages** workflow manually from the Actions tab).

> Note: GitHub Pages visibility for private repositories depends on your GitHub plan and organization settings.

For a local Pages-style preview in PowerShell, run `$env:VITE_BASE_PATH = '/eventflow-lab/'`, `npm run build`, then `npm run preview`. Use `/eventflow-lab/` on the preview server. Use localhost or HTTPS so the browser can start the service worker.

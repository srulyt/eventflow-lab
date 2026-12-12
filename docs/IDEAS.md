# Adding an idea to the EventFlow prototype

This is the canonical guide for turning a **business concept** into a working, demo-ready UI inside the EventFlow prototype. It is written for both humans and AI agents. Read `AGENTS.md` first for the repo-wide rules.

An **idea** is any change that is not part of the December 2026 EventFlow baseline (`docs/eventflow-product-today.md`). Every idea:

- lives in its own folder, `src/ideas/<idea-id>/`, and is **discovered automatically**, so there are no registry files to edit;
- sits behind a feature flag that is **off by default**, so the baseline renders exactly as before;
- uses the **design system** (`docs/DESIGN.md`, `docs/COMPONENTS.md` and the live gallery at `/prototype/design-system`), so it looks native;
- reads and writes data only through the **mock API** (MSW), keeps its data in `db.ideas[<idea-id>]`, and resets with the demo;
- ships with a `README.md` and tests.

Two complete examples are included:

| Example | Shape | What it shows |
|---|---|---|
| `src/ideas/volunteer-shifts/` | New screens for two personas | `defineIdea` routes and nav, seed data, idea MSW endpoints, TanStack hooks, an organizer table page, a portal card page and tests |
| `src/ideas/sponsor-lead-capture/` | Read-only organizer dashboard with list → detail | Search and filter toolbar, a table card, a detail view via `?sponsor=`, CSV export, and data that follows the demo clock |
| `src/ideas/agenda-overlap-warning/` | Inline change to an existing screen with A/B variants | A variant flag read inside `PortalAgendaPage.tsx` |

The scaffold produces a generic, editable "items" CRUD page. **Expect to rewrite the page and data to fit your concept.** Start from whichever example is closest:

| Concept shape | Start from |
|---|---|
| Lists, dashboards and reports | `sponsor-lead-capture` |
| Create/edit forms and sign-ups | `volunteer-shifts` |
| Tweaks to existing screens | `agenda-overlap-warning` |

## 1. Choose the shape

| If the concept… | Shape | Where it appears |
|---|---|---|
| gives organizers a new tool or report | `organizer` | `/organizer/:eventId/<path>`, with a sidebar entry in Plan, Event day, Insights or Setup |
| gives attendees something new | `portal` | `/portal/:eventId/<path>`, with a tab in the portal nav (desktop and phone) |
| is a new surface for someone else (sponsor, exhibitor, kiosk, speaker) | `standalone` | `/ideas/<idea-id>`, a full page with no product shell |
| tweaks an existing screen (banner, badge, extra column, new button) | `inline` | Inside a baseline screen, gated by `useIdeaFlag()` |

One idea may combine several shapes. `volunteer-shifts`, for example, has an organizer page and a portal page.

## 2. Scaffold

```bash
npm run new-idea -- <idea-id> --title "Sponsor lead capture" --shell organizer --group "Event day" --nav "Leads"
npm run new-idea -- ask-the-speaker --title "Ask the speaker" --shell portal
npm run new-idea -- exhibitor-kiosk --title "Exhibitor kiosk" --shell standalone
npm run new-idea -- reminder-nudge --title "Reminder nudge" --shell inline
```

- `<idea-id>` must be kebab-case. It is the folder name, the flag ID and the URL segment.
- `--group` (organizer only): `Plan`, `Event day`, `Insights` or `Setup`. The default is `Plan`.
- `--nav`: a short label for the sidebar or tab. It defaults to the title.
- The URL path is always the idea ID, for example `/organizer/:eventId/sponsor-lead-capture`. Only the nav label is customisable. You can change `path` in `idea.ts` afterwards.

The scaffold compiles, lints and passes its tests immediately. Every `TODO` marks a place where the business concept goes.

## 3. Anatomy of an idea folder

| File | Required | Purpose |
|---|---|---|
| `idea.ts` | ✅ | `export default defineIdea({...})`: title, owner, status, problem, hypothesis, evidence, feedback tags, surfaces, optional `variants`, and optional `routes` with `nav`. The flag is created from this file and is always off by default. |
| `README.md` | ✅ | Owner, Status, Flag lines, plus `## Problem`, `## Hypothesis`, `## Evidence` and `## Feedback Tags`. A test enforces this. |
| `<id>.test.tsx` | ✅ | Proves the baseline is unchanged when the flag is off and the idea works when it is on. |
| `types.ts` | when it has data | Types shared by the UI and the mock layer. |
| `seed.ts` | when it has data | `export function seed(db)`: fictional, deterministic seed data stored with `ideaTable(db, IDEA_ID, 'table')`. It runs on every reset and scenario load. |
| `handlers.ts` | when it has data | `export const handlers = [...]`: MSW endpoints under `/api/v2/ideas/<idea-id>/`. |
| `api.ts` | when it has data | TanStack Query hooks that call `apiFetch('/ideas/<idea-id>/...')`. Components use only these hooks. |
| `*Page.tsx` / components | ✅ | The UI, built from the design system. |

Discovery is automatic:
- `src/ideas/index.ts` globs `*/idea.ts`, which provides the flags, the Ideas page, Compare, routes and nav.
- `src/ideas/handlers.ts` globs `*/handlers.ts` for the MSW handlers, which run in the browser and in tests.
- `src/ideas/seeds.ts` globs `*/seed.ts` for the seed data.

### `defineIdea` reference (`src/ideas/define.ts`)

```ts
import { lazy } from 'react'
import { HandHeart } from 'lucide-react'
import { defineIdea } from '@/ideas/define'

export default defineIdea({
  id: 'volunteer-shifts',                 // = folder name = flag id
  title: 'Volunteer shift sign-up',
  owner: 'Event Operations PM',
  status: 'Concept',                      // 'Concept' | 'In Review' | 'Experiment'
  problem: '…', hypothesis: '…', evidence: '…',
  feedbackTags: ['volunteer-shifts'],
  // variants: [{ value: 'variant-a', label: 'Variant A', description: '…' }],  // A/B; 'off' is added for you
  surfaces: [{ label: 'Organizer › Event day › Volunteers', route: '/organizer/evt-dataops-2027/volunteers', persona: 'organizer-enterprise' }],
  routes: [
    {
      shell: 'organizer',                 // 'organizer' | 'portal' | 'standalone'
      path: 'volunteers',                  // relative for organizer/portal; '/ideas/<id>' for standalone
      component: lazy(() => import('./VolunteerShiftsPage')),   // default export
      nav: { label: 'Volunteers', icon: HandHeart, group: 'Event day' },  // optional
    },
  ],
})
```

- Routes render only while the flag is on. When it is off, `IdeaRouteGate` shows a "switched off" screen with a **Turn idea on** button, so shared links never dead-end.
- Nav items appear only while the flag is on and carry a violet **Idea** marker.
- Idea routes must not reuse a baseline path. A test enforces this.

### Detail views (list → detail)

There are two patterns:

1. **Search parameter (simplest, used by `sponsor-lead-capture`).** Use one route. Inside it, `const [params, setParams] = useSearchParams()` and `params.get('sponsor')` switch between the list and the detail view. A back button links to the bare path. Share links keep working: `#/organizer/evt-dataops-2027/sponsor-lead-capture?sponsor=spn-northwind-labs`.
2. **Param route.** Add a second route without `nav`, for example `{ shell: 'organizer', path: 'sponsor-lead-capture/:sponsorId', component: lazy(() => import('./SponsorDetailPage')) }`, and read the param with `useParams()`.

For quick, focused edits, prefer a side `Sheet` (as in `volunteer-shifts`) over a separate view.

## 4. Data: seed → mock API → hooks → UI

```
Page.tsx → api.ts (TanStack Query) → apiFetch('/ideas/<id>/…') → handlers.ts (MSW) → db.ideas[<id>] (IndexedDB) ← seed.ts
```

The mock-side helpers live in `src/mocks/ideas-kit.ts`:

| Helper | Use |
|---|---|
| `ideaApi(IDEA_ID, '/events/:eventId/things')` | MSW path matcher for `/api/v2/ideas/<id>/…` |
| `openIdeaDb()` | Opens the DB like baseline handlers do. It applies Demo Panel latency, errors and offline mode, flushes time-based jobs, and returns `{ err, db, nowIso, save }`. Return `ctx.err` if it is set. |
| `ideaTable<T>(db, IDEA_ID, 'table')` | A mutable `Record<id, row>` in `db.ideas`. Also usable in `seed.ts` (imported from `@/mocks/db/idea-store`). |
| `ideaError(status, code, message)` | The standard `{ error, message }` payload, which `ApiError` reads in the UI. |
| `nextIdeaId('prefix', table)` | Deterministic IDs. Never use `Math.random()` or `Date.now()`. |

### Time and the demo clock

The default demo clock is **Tue 2 Mar 2027, 09:00 CT**, two weeks **before** DataOps Summit 2027 (16–18 March).

- **Event-day data:** if your concept is about what happens during the event (scans, check-ins, leads, live polls), seed timestamps on the event days, and filter by `ctx.nowIso` in handlers so the data "appears" as the clock moves. With the default clock it will be empty, which is correct.
- **Share links:** include a moment in time, either `&scenario=event-day` (Wed 17 Mar, 10:10 CT) or `&clock=2027-03-17T10:10` (local event time). For example: `http://localhost:5173/?flags=<id>&scenario=event-day#/organizer/evt-dataops-2027/<id>`. Scenario IDs are in `src/mocks/scenarios/index.ts`. Note that loading a scenario also resets the data.
- **Tests:** call `setDemoClock('2027-03-17', '10:10')` from `@/test/utils`.

Rules:
- **"Now" is the demo clock.** Use `ctx.nowIso` in handlers and `usePrototypeStore((s) => s.clockIso)` in the UI. Never use `Date.now()` or `new Date()`.
- **Baseline data is read-only for ideas.** Read it in the UI with the existing hooks in `src/api/hooks.ts`, or in handlers through `ctx.db.<table>`. Don't edit baseline handlers, rules, seeds or schema. If a concept truly needs a baseline behavior change, gate it on the flag and explain why in the idea README.
- **Fictional data only:** invented people and companies, `@example.com` emails, `555-01xx` phone numbers.
- Seed against the default event `evt-dataops-2027` (and `evt-riverbend-annual-2027` for small organizers), so the demo works straight away.

## 5. UI: use the design system

- Follow the page grammar in `docs/DESIGN.md`:
  - `PageHeader` (eyebrow = event name, title, one-sentence description, at most one primary action)
  - then `StatCard`s
  - then a toolbar
  - then content in a `Panel` or a table card.
- Use only components from `src/components/shared/` and `src/components/ui/`. The catalog with props and examples is `docs/COMPONENTS.md`, and the live gallery is `/prototype/design-system`. Missing a primitive? Run `npx shadcn@latest add <name>`.
- Every data view handles loading, empty and error states with `LoadingState`, `EmptyState` and `ErrorState`.
- **Organizer** screens are desktop-first (usable from 1024 px) and data-dense, with right-aligned `.tabular` numbers. **Portal** screens are mobile-first at 375 px, with cards and tap targets of at least 44 px.
- Brand blue is for product UI. Violet is only for prototype chrome; the idea marker and gate are added for you.
- Accessibility: visible focus, an `aria-label` on icon-only buttons, and never color alone.

## 6. Inline ideas (changing an existing screen)

```tsx
import { useIdeaFlag } from '@/ideas/useIdeaFlag'

const nudge = useIdeaFlag('reminder-nudge')
// …
{nudge.enabled && <ReminderNudge />}                  // boolean idea
{nudge.value === 'variant-b' && <InlineBadge />}      // variant idea
```

Keep the idea's components in its own folder and add the smallest possible hook-up line in the baseline screen. With the flag off, the screen must render **identically**. Assert this in your test.

## 7. Test

`src/test/utils.tsx` provides the harness:

```tsx
import { renderRoute, setFlags, setupMockApi } from '@/test/utils'

setupMockApi()   // MSW node server, in-memory DB reseeded per test, flags reset to default

it('baseline unchanged when off', async () => {
  renderRoute('/organizer/evt-dataops-2027/sessions')
  expect(await screen.findByText(/Data contracts that engineers actually keep/i)).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Leads/i })).not.toBeInTheDocument()
})

it('works when on', async () => {
  setFlags({ 'sponsor-lead-capture': true })   // or 'variant-b'
  renderRoute('/organizer/evt-dataops-2027/sponsor-lead-capture')
  expect(await screen.findByRole('heading', { name: 'Sponsor lead capture' })).toBeInTheDocument()
})
```

More harness helpers and patterns:

```tsx
import { setDemoClock } from '@/test/utils'
import { downloadCsv } from '@/lib/csv'

// Mock file downloads (CSV / .ics) and assert on the rows instead of touching the DOM:
vi.mock('@/lib/csv', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/csv')>()),
  downloadCsv: vi.fn(),
}))

it('counts leads up to the demo clock', async () => {
  setFlags({ 'sponsor-lead-capture': true })
  setDemoClock('2027-03-19', '08:00')        // event-local time (America/Chicago)
  renderRoute('/organizer/evt-dataops-2027/sponsor-lead-capture')
  // …
  expect(vi.mocked(downloadCsv).mock.calls[0][0][0]).toHaveProperty('Attendee name')
})
```

`setupMockApi()` resets the clock, flags and data before every test.

`src/test/ideas-registry.test.ts` automatically checks every idea:
- the ID is kebab-case and matches its flag;
- the flag is off by default;
- the README has the required sections;
- at least one surface is listed;
- no route collides with a baseline path.

## 8. Demo it

- **Turn it on:** use the Demo Panel (⇧D), `/prototype/ideas`, or a share link such as `http://localhost:5173/?flags=<idea-id>#/organizer/evt-dataops-2027/<path>`. Variants use `?flags=<idea-id>:variant-b`. Add `&scenario=event-day` or `&clock=2027-03-17T10:10` when your data depends on time.
- **Compare:** `/prototype/compare` puts the baseline and the idea side by side.
- **Collect reactions:** the Feedback button and `/prototype/feedback` tag feedback with your `feedbackTags`.
- **Hide the chrome:** ⇧P (presentation mode) hides the prototype chrome for stakeholder demos.

## 9. Definition of done

- [ ] `src/ideas/<idea-id>/` contains `idea.ts`, `README.md` and a test, with no `TODO` left.
- [ ] The flag is off by default, and the baseline is unchanged when it is off (tested).
- [ ] The UI uses only the design system, with loading, empty and error states and no dead-end buttons.
- [ ] All data goes through `api.ts` → `/api/v2/ideas/<idea-id>/` → `db.ideas`. Components never import `src/mocks`.
- [ ] Data is fictional, and the demo clock is used for "now".
- [ ] It works at 1440 px (organizer) and 375 px (portal).
- [ ] `npm run check` is green.

## Troubleshooting

| Symptom | Fix |
|---|---|
| The page is empty with the flag on | Your seed data may be in the "future" relative to the demo clock. Add `&scenario=event-day`, or move the clock in the Demo Panel. |
| The page says "is switched off" | Turn the flag on (button, Demo Panel or `?flags=`). |
| Error: idea ID "x" must match its folder name | `defineIdea({ id })` must equal the folder name. |
| The nav item doesn't show | Set `nav` on the route, and turn the flag on. |
| Requests return 404 or "unhandled request" in tests | The handler path must use `ideaApi(IDEA_ID, …)`, and the hook must call `/ideas/<id>/…`. |
| Seed data missing after editing `seed.ts` | Click **Reset demo** on the Launcher or Demo Panel (the DB is persisted in IndexedDB). |
| A test can't find text on a heavy page | Use `findBy…(…, {}, { timeout: 8000 })` and give the test a 15000 ms timeout. |

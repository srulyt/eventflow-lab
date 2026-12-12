# AGENTS.md: EventFlow clickable prototype

Instructions for any AI coding agent (GitHub Copilot, Claude Code, Codex, Cursor, Gemini and others) working in this repository. Humans should start with `docs/STUDENT-GUIDE.md`.

## What this repo is

A **frontend-only, high-fidelity clickable prototype** of **EventFlow**, a fictional event-registration and event-management SaaS. Product managers and students use it to turn business concepts into demo-ready UI. It has no real backend: every API call is answered in the browser by Mock Service Worker, backed by a mock database in IndexedDB.

The product as it exists today, the **December 2026 baseline**, must stay faithful. New concepts are added as **ideas** behind feature flags that are off by default.

## Read before you change anything

1. `docs/eventflow-product-today.md`: the baseline product, its exact rules, and **Section 3.6, which lists what must not exist in the baseline**.
2. `docs/IDEAS.md`: how to turn a business concept into a working idea (scaffolder, folder anatomy, mock API, tests). **Use it for any new feature.**
3. `docs/DESIGN.md`: the design system (tokens, page grammar, accessibility).
4. `docs/COMPONENTS.md`: the reusable control library, with props, examples and recipes. The live gallery is at `/prototype/design-system`.
5. `docs/DECISIONS.md`: assumptions already made. Don't re-litigate them.

## Commands

| Command | Purpose |
|---|---|
| `npm ci` | Install (Node 22) |
| `npm run dev` | Dev server at http://localhost:5173 (hash router: `/#/organizer/evt-dataops-2027/sessions`) |
| `npm run new-idea -- <id> --title "…" --shell organizer\|portal\|standalone\|inline [--group "Event day"] [--nav "Label"]` | Scaffold a working, flag-gated idea. The URL path is the ID, and `--nav` sets the menu label. |
| `npm run check` | `typecheck` + `lint` + `test` + `build`. **Must be green before you finish.** |
| `npx vitest run <path>` | Run specific tests |
| `npx shadcn@latest add <component>` | Add a missing shadcn/ui primitive |

## Non-negotiables

1. **Frontend only.** No real backend, database, auth, payments, email, SMS, push, analytics, CDN or AI API. Fonts are self-hosted.
2. **All data flows through the mocked API.** Components call TanStack Query hooks (`src/api/hooks.ts`, or an idea's `api.ts`), which call `apiFetch` (`src/api/client.ts`), which MSW handlers answer (`src/mocks/handlers/`, or an idea's `handlers.ts`) from the mock DB (`src/mocks/db/`). **Components never import `src/mocks/**`.**
3. **Fictional data only:** invented people and companies, `@example.com` emails, `555-01xx` phone numbers. Never accept real payment cards.
4. **Keep the December 2026 baseline faithful.** Never add Section 3.6 items (recommendations, AI, live occupancy, capacity forecasts, session waitlists, abstract or speaker search, and so on) to baseline screens. New behavior goes in `src/ideas/<idea-id>/` behind a flag that is off by default.
5. **Use the design system.** Build UI only from `src/components/shared/` (PageHeader, Panel, StatCard, MeterBar, TrackBadge, StatusPill, Toolbar, InitialsAvatar, DescriptionList, LoadingState, EmptyState, ErrorState) and `src/components/ui/` (shadcn/ui). Use token classes (`bg-primary`, `text-muted-foreground`, `bg-card`, `shadow-card` and so on), not new hex colors. Brand blue is for the product; **violet is only for prototype chrome**.
6. **One demo clock.** For "now", use `getDemoNowIso()` / `clockIso` from `src/prototype/clock.ts` and the prototype store. Never use `Date.now()` or `new Date()`.
7. **No dead ends.** Every control works against the mock, and every data view has loading, empty and error states.
8. **Accessible:** WCAG AA contrast, visible focus rings, an `aria-label` on icon-only buttons, announced result counts, and never color alone.
9. **Keep `npm run check` green** and add focused tests for behavior you introduce.

## Turning a business concept into UI (default workflow)

When a user describes a concept, a feature or a "what if", treat it as an **idea**:

1. **Restate the concept.** Use the brief format in `docs/templates/concept-brief.md`: persona, problem, hypothesis, journey, data, shape. If details are missing, make sensible assumptions and write them into the idea README. Don't stall.
2. **Pick the shape:**
   - `organizer` for an organizer tool;
   - `portal` for attendees;
   - `standalone` for other roles at `/ideas/<id>`;
   - `inline` for a tweak to an existing screen.
3. **Scaffold:** `npm run new-idea -- <id> --title "…" --shell <shape>`.
4. **Model the data:**
   - `types.ts`, then fictional `seed.ts`;
   - then `handlers.ts` under `/api/v2/ideas/<id>/`, using `src/mocks/ideas-kit.ts`;
   - then `api.ts` hooks.
5. **Build the screens** with the design system, following the page grammar in `docs/DESIGN.md` and the recipes in `docs/COMPONENTS.md`. The scaffold is a generic starting point; rewrite it freely. Start from the closest example:
   - `src/ideas/sponsor-lead-capture/SponsorLeadCapturePage.tsx`: list → detail, read-only table, filters, CSV export, data that depends on time.
   - `src/ideas/volunteer-shifts/`: create forms in a `Sheet`, sign-up actions, and organizer plus portal screens.
   - `src/ideas/agenda-overlap-warning/`: inline change with A/B variants.
6. **Fill in** `idea.ts` and `README.md`, replacing every TODO.
7. **Test:** baseline unchanged when off, the journey works when on (`src/test/utils.tsx`).
8. **Verify:**
   - `npm run check`;
   - open `http://localhost:5173/?flags=<id>#<route>` at 1440 px (organizer) and 375 px (portal). Add `&scenario=event-day` or `&clock=2027-03-17T10:10` if the data depends on the demo clock; the default clock is two weeks before the event;
   - report the share link to the user.

Ideas are auto-discovered from their folders. Do not edit registries, shells or the router to add an idea.

## Architecture map

```
src/
  api/            client.ts (apiFetch, ApiError), hooks.ts (baseline TanStack hooks), types.ts
  app/            router.tsx, shells/OrganizerShell.tsx, shells/PortalShell.tsx, PrototypeRuntime.tsx
  components/ui/      shadcn/ui primitives (Radix + Tailwind v4)
  components/shared/  EventFlow building blocks (Page.tsx, StateViews.tsx, EventFlowWordmark.tsx)
  features/       baseline screens: organizer/, portal/, registration/, staff/
  ideas/          feature-flagged ideas (one folder each) + idea kit (define.ts, IdeaRouteGate.tsx, useIdeaFlag.ts)
  lib/            format.ts, time.ts, tracks.ts, event-phase.ts, csv.ts, ics.ts
  mocks/          db/ (schema, rules, idea-store), handlers/, seed/, scenarios/, ideas-kit.ts
  prototype/      PM toolkit (violet): launcher, demo panel, flags, store, clock, ideas, compare, feedback, design-system
  test/           utils.tsx (test harness), routes/domain/idea-registry tests
docs/             product baseline, design system, components, ideas guide, student guide, decisions
scripts/          new-idea.mjs (idea scaffolder)
```

Personas and their entry points:
- Nina (Enterprise organizer): `/organizer/evt-dataops-2027/sessions`
- Tom (Small organizer): `/organizer/evt-riverbend-annual-2027/overview`
- Priyanka (Attendee): `/portal/evt-dataops-2027`
- Chris (Door staff): `/staff`
- Public checkout: `/register/evt-dataops-2027`

## Don't

- Don't edit baseline screens, handlers, rules, seeds or schema to add a concept. Use an idea, and for an inline idea add only a minimal flag-gated hook-up.
- Don't hand-roll controls that shadcn/ui provides, add UI libraries, or introduce new hex colors when a token exists.
- Don't change the agenda CSV fixture (`src/mocks/fixtures/*.csv`, CRLF on purpose).
- Don't commit or push unless the user asks.

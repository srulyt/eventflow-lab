# Copilot Instructions — EventFlow Clickable Prototype

This repository is a **frontend-only, high-fidelity clickable prototype** of **EventFlow**, a fictional event-registration and event-management SaaS product, used by product managers to brainstorm features, run feedback sessions, and demo ideas to stakeholders.

`AGENTS.md` is the canonical, agent-neutral instruction file. This file restates its essentials for Copilot. Before you change anything, read:

1. `docs/eventflow-product-today.md`: the December 2026 baseline and its Section 3.6 "must not exist" list.
2. `docs/IDEAS.md`: how to turn a business concept into a working, flag-gated idea (`npm run new-idea`).
3. `docs/DESIGN.md` (design system) and `docs/COMPONENTS.md` (control library with props and recipes). The live gallery is at `/prototype/design-system`.

## Non-Negotiables

1. **Frontend only.** Never add a real backend, database, auth provider, payment gateway, email/SMS/push service, analytics SDK, CDN, or AI API. Self-host fonts (`@fontsource-variable/inter`).
2. **All data flows through the mocked API.** UI components call typed TanStack Query hooks in `src/api/hooks.ts`, which call `fetch` against `${import.meta.env.BASE_URL}api/v2/...`, answered by Mock Service Worker 2 handlers (`src/mocks/handlers/`) backed by the in-browser mock DB (`src/mocks/db/`). Components must **never** import `src/mocks/db` or `src/mocks/fixtures` directly.
3. **Fictional data only.** Use invented names and companies, `@example.com` emails, and `555-01xx` phone numbers. Never accept real payment cards.
4. **Keep December 2026 baseline faithful.** Do not add recommendations, AI features, live occupancy, capacity planning forecasts, session waitlists, full-text abstract/speaker search, or anything listed in Section 3.6 of `docs/eventflow-product-today.md` to the baseline UI.
5. **Use shadcn/ui (Radix + Tailwind).** Use `src/components/ui/*`, and add missing primitives with `npx shadcn@latest add <component>` rather than hand-rolling controls.
6. **One demo clock.** All current-time checks in both UI and MSW handlers must use `getDemoNowIso()` / `clockIso` from `src/prototype/clock.ts` (never raw `Date.now()` or `new Date()` for "now").
7. **No dead ends.** Every control must work plausibly against the mock API, and every data view must render loading, empty, and error states.
8. **Keep `npm run check` green.** Always run `npm run check` (`typecheck`, `lint`, `test`, `build`) before finishing any change.
9. **Follow the design system.** Build UI with the tokens and shared building blocks described in `docs/DESIGN.md` (`src/components/shared/Page.tsx`, `StateViews.tsx`) so new screens and ideas look native to EventFlow.

## Data Flow

`UI Component` → `src/api/hooks.ts` (TanStack Query) → `src/api/client.ts` (`fetch`) → `MSW 2` (`src/mocks/handlers/`) → `src/mocks/db/` (IndexedDB via `idb-keyval` in browser; memory in tests).

## How to Add a New Product Idea

Every business concept is an **idea**: a self-contained folder `src/ideas/<idea-id>/` behind a flag that is **off by default**. Ideas are auto-discovered, so don't edit registries, the router or the shells. The full guide is in `docs/IDEAS.md`. Use the `/new-idea` prompt (`.github/prompts/new-idea.prompt.md`) or the `eventflow-idea` skill.

1. Scaffold: `npm run new-idea -- <id> --title "<Title>" --shell organizer|portal|standalone|inline [--group "Event day"]`.
2. `idea.ts`: `defineIdea({...})` holds the metadata, the flag (always off by default), `routes`, and the `nav` entry.
3. Data:
   - `types.ts`
   - fictional `seed.ts` (stored in `db.ideas[<id>]`)
   - `handlers.ts` (MSW endpoints under `/api/v2/ideas/<id>/`, using `@/mocks/ideas-kit`)
   - `api.ts` (TanStack Query hooks). Components use only these hooks.
4. UI: build only from the design system (`src/components/shared/*`, `src/components/ui/*`), with loading, empty and error states. For inline changes to baseline screens, use `useIdeaFlag('<id>')`; the screen must render identically when the flag is off.
5. `README.md`: Owner, Status, Flag, `## Problem`, `## Hypothesis`, `## Evidence`, `## Feedback Tags`.
6. Tests (`@/test/utils`):
   - the baseline is unchanged when off;
   - the journey works when on;
   - `src/test/ideas-registry.test.ts` validates every idea automatically.
7. Run `npm run check`, and demo with `?flags=<id>`.

Reference examples: `src/ideas/volunteer-shifts/` (new screens + mock API) and `src/ideas/agenda-overlap-warning/` (inline A/B variants).

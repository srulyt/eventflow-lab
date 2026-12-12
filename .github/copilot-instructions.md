# Copilot Instructions — EventFlow Clickable Prototype

This repository is a **frontend-only, high-fidelity clickable prototype** of **EventFlow**, a fictional event-registration and event-management SaaS product, used by product managers to brainstorm features, run feedback sessions, and demo ideas to stakeholders.

Always read `docs/eventflow-product-today.md` before changing product behavior so the December 2026 baseline stays completely faithful.

## Non-Negotiables

1. **Frontend only.** Never add a real backend, database, auth provider, payment gateway, email/SMS/push service, analytics SDK, CDN, or AI API. Self-host fonts (`@fontsource-variable/inter`).
2. **All data flows through the mocked API.** UI components call typed TanStack Query hooks in `src/api/hooks.ts`, which call `fetch` against `${import.meta.env.BASE_URL}api/v2/...`, answered by Mock Service Worker 2 handlers (`src/mocks/handlers/`) backed by the in-browser mock DB (`src/mocks/db/`). Components must **never** import `src/mocks/db` or `src/mocks/fixtures` directly.
3. **Fictional data only.** Use invented names and companies, `@example.com` emails, and `555-01xx` phone numbers. Never accept real payment cards.
4. **Keep December 2026 baseline faithful.** Do not add recommendations, AI features, live occupancy, capacity planning forecasts, session waitlists, full-text abstract/speaker search, or anything listed in Section 3.6 of `docs/eventflow-product-today.md` to the baseline UI.
5. **Use shadcn/ui (Radix + Tailwind).** Add primitives with `npx shadcn@latest add <component>` rather than hand-rolling controls.
6. **One demo clock.** All current-time checks in both UI and MSW handlers must use `getDemoNowIso()` / `clockIso` from `src/prototype/clock.ts` (never raw `Date.now()` or `new Date()` for "now").
7. **No dead ends.** Every control must work plausibly against the mock API, and every data view must render loading, empty, and error states.
8. **Keep `npm run check` green.** Always run `npm run check` (`typecheck`, `lint`, `test`, `build`) before finishing any change.
9. **Follow the design system.** Build UI with the tokens and shared building blocks described in `docs/DESIGN.md` (`src/components/shared/Page.tsx`, `StateViews.tsx`) so new screens and ideas look native to EventFlow.

## Data Flow

`UI Component` → `src/api/hooks.ts` (TanStack Query) → `src/api/client.ts` (`fetch`) → `MSW 2` (`src/mocks/handlers/`) → `src/mocks/db/` (IndexedDB via `idb-keyval` in browser; memory in tests).

## How to Add a New Product Idea

Every exploratory PM idea must live behind a feature flag that is **off by default**:

1. Register a boolean or variant flag in `src/prototype/flags.ts` (default `false` or `'off'`).
2. Create `src/ideas/<idea-id>/` containing:
   - `README.md` (problem, hypothesis, evidence, owner, status, feedback tags)
   - React components and helpers for the idea
   - Optional MSW handlers or scenario patches
3. Register the idea metadata in `src/ideas/index.ts` so it appears on `/prototype/ideas` and `/prototype/compare`.
4. Gate UI rendering strictly behind `usePrototypeStore().flags['<idea-id>']`.
5. Add focused Vitest tests verifying baseline (`off`) behavior is unchanged and enabled behavior works as expected.
6. Run `npm run check`.

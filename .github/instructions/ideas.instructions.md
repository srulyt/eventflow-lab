---
applyTo: "src/ideas/**"
---

# Idea folders (`src/ideas/<idea-id>/`)

Follow `docs/IDEAS.md`. In short:

- **Auto-discovery:** `idea.ts` (`export default defineIdea({...})`), `handlers.ts` (`export const handlers`) and `seed.ts` (`export function seed(db)`) are discovered automatically. Never edit `src/ideas/index.ts`, `handlers.ts`, `seeds.ts`, the router or the shells to register an idea.
- **IDs:** `defineIdea({ id })` must equal the folder name. Flags are always off by default.
- **Data:**
  - Mock endpoints live under `ideaApi(IDEA_ID, …)` (`/api/v2/ideas/<idea-id>/…`) and use `openIdeaDb()`, `ideaTable()`, `ideaError()` and `nextIdeaId()` from `@/mocks/ideas-kit`. Persist with `ctx.save()`.
  - Components call only the idea's `api.ts` hooks (or baseline hooks from `@/api/hooks`). Never import `@/mocks/**` from components.
- **Time and content:** the demo clock is the only "now" (`ctx.nowIso`, `usePrototypeStore((s) => s.clockIso)`). Data is fictional (`@example.com`, `555-01xx`).
- **UI:** build only from `@/components/shared/Page`, `@/components/shared/StateViews` and `@/components/ui/*`. Include loading, empty and error states. Follow the page grammar in `docs/DESIGN.md` and the recipes in `docs/COMPONENTS.md`.
- **Required files:** `README.md` with **Owner/Status/Flag** and `## Problem`, `## Hypothesis`, `## Evidence`, `## Feedback Tags`; plus a test (`setupMockApi`, `renderRoute`, `setFlags` from `@/test/utils`) proving the baseline is unchanged when off and the journey works when on.

---
name: eventflow-idea
description: Turn a business concept into a working, feature-flagged UI prototype inside the EventFlow clickable prototype (new organizer, portal or standalone screen, or an inline change), using the EventFlow design system and mock API. Use when asked to add, prototype, mock up or explore a feature, concept or idea in this repo.
---

# EventFlow idea skill

You are turning a business concept into a working idea in the EventFlow prototype. The canonical guide is `docs/IDEAS.md`, and the repo rules are in `AGENTS.md`. Read both before acting.

## Steps

1. **Understand the concept.** Map it onto `docs/templates/concept-brief.md`: persona, problem, hypothesis, journey, data, shape. Make sensible assumptions for gaps and record them in the idea README; don't block on questions.
2. **Check the baseline.** Read `docs/eventflow-product-today.md`. The concept must not change baseline behaviour while its flag is off.
3. **Pick the shape.** `organizer` (with a nav group), `portal`, `standalone` or `inline`. One idea may add several routes.
4. **Scaffold** with `npm run new-idea -- <kebab-id> --title "<Title>" --shell <shape> [--group "<Plan|Event day|Insights|Setup>"] [--nav "<Label>"]`.
5. **Model the data** in `types.ts`, then fictional, deterministic `seed.ts` (default event `evt-dataops-2027`), then `handlers.ts` (`ideaApi`, `openIdeaDb`, `ideaTable`, `ideaError`, `nextIdeaId` from `@/mocks/ideas-kit`), then `api.ts` (TanStack Query + `apiFetch`).
6. **Build the screens** only with the design system: `docs/DESIGN.md`, `docs/COMPONENTS.md` and `/prototype/design-system`. Copy patterns from `src/ideas/volunteer-shifts/`. Include loading, empty and error states. Make organizer screens desktop-first and portal screens mobile-first at 375 px.
7. **Document.** Replace every TODO in `idea.ts` and `README.md`.
8. **Test.** Extend `<id>.test.tsx`: the baseline is unchanged when off, and the key journey works when on.
9. **Verify.** Run `npm run check` until green. If a dev server is running, check `http://localhost:5173/?flags=<id>#<route>` at 1440 and 375 px.
10. **Report.** Give the share link, the files created, the assumptions made and how to demo it (Demo Panel ⇧D, `/prototype/ideas`, `/prototype/compare`).

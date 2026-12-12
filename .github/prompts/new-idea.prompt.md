---
name: new-idea
description: Turn a business concept into a working, feature-flagged UI prototype inside the EventFlow clickable prototype without changing the December 2026 baseline.
argument-hint: Paste a business concept or a filled-in docs/templates/concept-brief.md (e.g. "Sponsor lead capture: exhibitors scan attendee badges at their booth and organizers see leads per sponsor")
---

You are adding a new exploratory product idea to the **EventFlow clickable prototype**.

Read these files first, in order:
1. `AGENTS.md`
2. `docs/IDEAS.md`
3. `docs/DESIGN.md`
4. `docs/COMPONENTS.md`
5. `docs/eventflow-product-today.md`

## Input

A business concept in any form: a sentence, a few bullets, or a filled-in `docs/templates/concept-brief.md`. **Do not stop to ask questions.** Make sensible assumptions, then list them in the idea README and in your final message.

## Steps

1. **Frame it.** Derive a title and a kebab-case id. Then capture:
   - the persona(s);
   - the problem, hypothesis and fictional evidence;
   - a 3–6 step journey;
   - the data entities;
   - the shape: `organizer` (pick a nav group: Plan, Event day, Insights or Setup), `portal`, `standalone` or `inline`.
2. **Scaffold:** `npm run new-idea -- <id> --title "<Title>" --shell <shape> [--group "<group>"] [--nav "<label>"]`.
3. **Data:** replace the example "items" with the concept's entities across `types.ts`, `seed.ts`, `handlers.ts` and `api.ts`.
   - Seed data is fictional and deterministic, uses `evt-dataops-2027`, has realistic volume (5–15 rows) and uses `@example.com` emails.
   - Endpoints live under `/api/v2/ideas/<id>/` and are built with `@/mocks/ideas-kit`.
   - "Now" is `ctx.nowIso`.
4. **Screens:** build the journey with the design system only (`@/components/shared/*`, `@/components/ui/*`), following the page grammar in `docs/DESIGN.md` and the recipes in `docs/COMPONENTS.md`.
   - Model on `src/ideas/volunteer-shifts/`.
   - Every action works against the mock API.
   - Every data view has loading, empty and error states.
   - Organizer screens are desktop-first; portal screens are mobile-first at 375 px.
   - For additional screens in the same idea, add more `routes` entries in `idea.ts`.
5. **Inline changes:** use `useIdeaFlag('<id>')` and keep the hook-up in the baseline screen minimal. With the flag off, the screen must render identically.
6. **Docs:** replace every TODO in `idea.ts` and `README.md`. Add a "Where to see it" table and the assumptions.
7. **Tests:** in `<id>.test.tsx`, cover the baseline when off, the screen when on, and at least one key interaction from the journey.
8. **Verify:** run `npm run check` until it passes with zero errors or warnings. If a dev server is running, view `http://localhost:5173/?flags=<id>#<route>` at 1440 and 375 px and fix anything that looks off.
9. **Report:**
   - the share link;
   - the routes and personas;
   - the files created;
   - the assumptions;
   - how to demo it (Demo Panel ⇧D, `/prototype/ideas`, `/prototype/compare`, Feedback).

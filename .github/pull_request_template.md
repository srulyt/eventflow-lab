## What does this change?

<!-- One or two sentences. For an idea: the business concept, the persona and the route(s). -->

**Idea id / flag:** `<idea-id>`
**Try it:** `http://localhost:5173/?flags=<idea-id>#/…`

## Screenshots

<!-- Desktop (1440 px) for organizer screens, phone (375 px) for portal screens. -->

## Checklist

- [ ] New behaviour lives in `src/ideas/<idea-id>/`, behind a flag that is off by default.
- [ ] The December 2026 baseline is unchanged when the flag is off (covered by a test).
- [ ] The UI uses the design system only (`docs/DESIGN.md`, `docs/COMPONENTS.md`), with loading, empty and error states.
- [ ] Data goes through hooks → `/api/v2/ideas/<idea-id>/` → mock DB. No component imports `src/mocks`.
- [ ] Data is fictional, and "now" comes from the demo clock.
- [ ] `README.md` and `idea.ts` are filled in, with no TODOs.
- [ ] `npm run check` passes.

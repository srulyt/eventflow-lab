---
applyTo: "src/**/*.tsx"
---

# EventFlow UI rules

- **Components:** use the design system: `docs/DESIGN.md` for the rules, `docs/COMPONENTS.md` for props and recipes, and `/prototype/design-system` for the live gallery.
  - Building blocks: `PageHeader`, `Panel`, `StatCard`, `MeterBar`, `TrackBadge`/`TrackDot`, `StatusPill`, `Toolbar`, `InitialsAvatar` and `DescriptionList` from `@/components/shared/Page`; `LoadingState`, `EmptyState` and `ErrorState` from `@/components/shared/StateViews`.
  - Primitives: shadcn/ui from `@/components/ui/*`. Add missing ones with `npx shadcn@latest add <name>`, and never hand-roll them.
- **Colours:** use token classes (`bg-primary`, `hover:bg-primary-hover`, `bg-card`, `bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-accent`, `bg-success-soft`, `shadow-card` and so on). Do not introduce new hex colours. Brand blue is for the product; violet is only for prototype chrome in `src/prototype/**`.
- **Page grammar:**
  - `PageHeader` (eyebrow = event name, one primary action).
  - Optional `StatCard` row.
  - A toolbar.
  - Content in a `Panel` or a table card (`rounded-xl border bg-card shadow-card`).
- **Data:** every data view renders loading, empty and error states, and numbers use the `.tabular` utility and are right-aligned in tables.
- **Layout by surface:** organizer screens are desktop-first (≥1024 px). Portal screens are mobile-first (375 px) with tap targets of at least 44 px.
- **Accessibility:** visible `focus-visible` rings, an `aria-label` on icon-only buttons, an `aria-live` result count, and never colour alone.
- **Data access:** components fetch data only through hooks (`@/api/hooks` or an idea's `api.ts`), never from `@/mocks/**`. "Now" comes from the demo clock (`clockIso`), never from `Date.now()` or `new Date()`.

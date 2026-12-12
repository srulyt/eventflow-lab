# EventFlow Design System (prototype)

This is the visual language for every EventFlow product surface in this prototype. It describes the
December 2026 product **as a designer would ship it**; it never adds product capabilities.
Prototype chrome (`src/prototype/`) stays visibly different: deep violet, compact, tool-like.

**Companion docs:**
- [`COMPONENTS.md`](COMPONENTS.md): the control library, with props, copy-paste examples and page recipes.
- The live gallery at `/prototype/design-system`, which shows every token and component.
- [`IDEAS.md`](IDEAS.md): building feature-flagged idea screens with this system.

## Principles → UI

| Product principle | What it means on screen |
|---|---|
| Organizers stay in control | Clear primary action per page, explicit confirmations for destructive or attendee-visible actions, status always visible (catalog, plan, sync). |
| No surprises for attendees | Calm portal, plain language, nothing hidden behind hover, big tap targets (≥ 44 px), every change explained. |
| Simple beats clever | One page grammar everywhere; at most one primary button per view; no decorative gradients on data screens. |
| The data belongs to the organizer | Export buttons sit next to every table; numbers are right-aligned, tabular, and labeled with "as of" times. |

## Tokens (`src/index.css`)

- **Canvas** `bg-background` `#F6F7F9`; **surfaces** `bg-card` white with `border-border` (`#E3E6EB`) and `shadow-card`.
- **Text**: `text-foreground` `#0E1525`; secondary `text-muted-foreground` `#5A6372` (AA on white and canvas).
- **Brand**: `bg-primary` `#2563EB`, hover `bg-primary-hover` `#1D4ED8`; tints `bg-accent` `#EEF4FF` + `text-accent-foreground`.
- **Status**: `success`/`success-soft`, `warning`/`warning-soft`, `destructive`/`danger-soft`, `info-soft`.
- **Elevation**: `shadow-card` (resting surfaces), `shadow-raised` (hover / sticky bars), `shadow-pop` (menus, popovers).
- **Radius**: `rounded-lg` controls, `rounded-xl` cards/panels, `rounded-2xl` hero surfaces, `rounded-full` chips.
- **Type** (Inter Variable): page title `text-[1.625rem] font-semibold`; section title `text-[0.9375rem] font-semibold`;
  body `text-sm`; labels `text-xs font-semibold uppercase tracking-wide text-muted-foreground`; numbers use `.tabular`.
- **Spacing**: 4 px grid. Page padding comes from the shell. Panels `p-5`; gaps between panels `gap-6`.
- **Track colors**: `getTrackColor(track, event.tracks)` from `src/lib/tracks.ts`; show via `TrackBadge`/`TrackDot` (gray chip + colored dot).

## Shared building blocks

- `src/components/shared/Page.tsx`
  - `PageHeader` (eyebrow, title, titleAdornment, description, actions, children).
  - `Panel` (titled card with optional actions and footer).
  - `StatCard` (KPI with optional icon, progress meter and hint).
  - `MeterBar` (slim capacity/progress bar).
  - `TrackBadge` and `TrackDot`.
  - `StatusPill` (tones: neutral, info, success, warning, danger).
  - `Toolbar` (search/filter row).
  - `InitialsAvatar` and `DescriptionList`.
- `src/components/shared/StateViews.tsx`: `LoadingState` (skeleton table), `ErrorState` (with retry) and `EmptyState` (icon, title, description, action).
- `src/lib/event-phase.ts`: `getEventPhase(event, clockIso)` returns an Upcoming, Live or Completed label, a detail string and a pill tone, all driven by the demo clock.
- shadcn/ui primitives in `src/components/ui/`: Button (default h-9, `sm` h-8), Input/Select h-9, Tabs (`variant="line"` for page-level tabs), Sheet, Dialog, Tooltip, ToggleGroup and others.

## Page grammar

1. **Organizer page:** `PageHeader` (eyebrow = event name, title = page name, description = one sentence, actions on the right with at most one `default` button and the rest `outline`). Then an optional summary row of `StatCard`s, then a `Toolbar`, then the content in `Panel`s or a table card.
2. **Tables:** sit inside a card (`rounded-xl border bg-card shadow-card overflow-hidden`). Headers are sticky, numbers are right-aligned and `.tabular`, and rows are clickable with a hover tint when they open a drawer. A footer row shows result counts and pagination. Result counts are announced with `aria-live="polite"`.
3. **Side sheets (drawers):** a header with title and context, a scrollable body sectioned with small uppercase labels, and a sticky footer with actions.
4. **Attendee portal:** mobile-first single column at 375 px, widening to two columns on desktop. Cards are `rounded-xl`, tap targets are at least 44 px, day filters are pill chips, and track chips are gray.
5. **Every data view** renders a loading state, an empty state and an error state.

## Accessibility

- WCAG AA contrast.
- Visible `focus-visible:ring-2 ring-ring` on every custom interactive element.
- Icon-only buttons carry an `aria-label`.
- Announced result counts.
- Never use color alone: pills carry text and meters carry labels.

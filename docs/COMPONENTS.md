# EventFlow Control Library

The reference for every reusable control in the prototype: the **shared EventFlow components**, the
**shadcn/ui primitives**, the **helpers** that feed them, and **copy-paste recipes** for the common page shapes.
It is written for both humans and AI agents. Every prop, default and export below was read from the source;
if you change a component, update this file in the same change.

- Visual language, tokens and page grammar: [`DESIGN.md`](./DESIGN.md) (the token tables are **not** repeated here).
- Product baseline you must not drift from: [`eventflow-product-today.md`](./eventflow-product-today.md).
- **Live gallery:** run the app and open **`/prototype/design-system`** (Launcher → *Design system*). Every specimen
  there is real, interactive and has a copy-paste *Usage* snippet. Source: `src/prototype/DesignSystemPage.tsx`,
  `design-system-foundations.tsx`, `design-system-specimens.tsx`.

## Contents

1. [Import paths](#1-import-paths)
2. [Shared components](#2-shared-components)
3. [shadcn/ui primitives](#3-shadcnui-primitives)
4. [Helpers](#4-helpers)
5. [Recipes](#5-recipes)
6. [Do / Don't](#6-do--dont)

---

## 1. Import paths

The `@/` alias maps to `src/`. Always import through it (never with relative `../../` paths across feature folders).

```ts
// Shared EventFlow components
import {
  PageHeader, Panel, StatCard, MeterBar, TrackDot, TrackBadge,
  StatusPill, Toolbar, InitialsAvatar, DescriptionList,
  type PillTone,
} from '@/components/shared/Page'
import { LoadingState, ErrorState, EmptyState } from '@/components/shared/StateViews'
import { EventFlowWordmark } from '@/components/shared/EventFlowWordmark'

// shadcn primitives: one file per primitive, named exports
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'

// Helpers
import { cn } from '@/lib/utils'
import { getTrackColor } from '@/lib/tracks'
import { getEventPhase } from '@/lib/event-phase'
import { formatCurrency, formatNumber, initialsFromName } from '@/lib/format'
import { formatEventTimeRange } from '@/lib/time'

// Icons: lucide-react only
import { Plus, Download } from 'lucide-react'

// Toasts: sonner (<Toaster /> is already mounted in App.tsx)
import { toast } from 'sonner'
```

Data never comes from a component importing the mock DB. Components call typed hooks from `@/api/hooks`
(see [Recipes](#5-recipes)).

---

## 2. Shared components

Defined in `src/components/shared/`. They encode the page grammar from `DESIGN.md`; prefer them over hand-rolled
`div`s so every screen stays consistent.

### PageHeader

`import { PageHeader } from '@/components/shared/Page'`

The first element on every organizer and portal page: eyebrow, title, optional pill beside the title, one-sentence
description and right-aligned actions. Renders a `<header>` with `mb-6`.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | `ReactNode` | required | Rendered in the page's only `<h1>`. |
| `eyebrow` | `ReactNode` | none | Small uppercase line above the title; use the event name. |
| `titleAdornment` | `ReactNode` | none | Sits beside the title, usually a `StatusPill`. |
| `description` | `ReactNode` | none | One sentence, max width `3xl`. |
| `actions` | `ReactNode` | none | Right side on `md+`, wraps below on mobile. At most **one** `default` button; the rest `outline`. |
| `children` | `ReactNode` | none | Rendered under the title row (tabs, banners) inside the header. |
| `className` | `string` | none | Merged with `mb-6 flex flex-col gap-4`. Pass `mb-0` when embedding. |

**Use it** at the top of every page. **Don't** use it for sections inside a page; use `Panel`.

```tsx
<PageHeader
  eyebrow={event.name}
  title="Sessions"
  titleAdornment={<StatusPill tone="success">Published</StatusPill>}
  description="Build the program and publish it to attendees."
  actions={
    <>
      <Button variant="outline"><Download />Export CSV</Button>
      <Button><Plus />Add session</Button>
    </>
  }
/>
```

### Panel

`import { Panel } from '@/components/shared/Page'`

Titled white card (`rounded-xl border bg-card shadow-card`) for any content block.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` | `ReactNode` | required | Body, wrapped in `p-5`. |
| `title` | `ReactNode` | none | `<h2>` section title. The header row renders only if `title` or `actions` is set. |
| `description` | `ReactNode` | none | Muted line under the title (only shown when `title` is set). |
| `actions` | `ReactNode` | none | Right side of the header, e.g. an outline `sm` button. |
| `footer` | `ReactNode` | none | Muted strip under the body for "updated at" and notes. |
| `bodyClassName` | `string` | none | Merged onto the body. Use `p-0` for lists and tables that touch the edges. |
| `className` | `string` | none | Merged onto the card (grid spans, widths). |
| `id` | `string` | none | Anchor id. |

**Use it** for charts, lists, forms and description lists. **Use instead:** a bare card wrapper (`rounded-xl border bg-card shadow-card overflow-hidden`)
when the card owns its own toolbar and table (see the table pattern in [Recipes](#recipe-1-organizer-page)).

```tsx
<Panel title="Ticket breakdown" description="Sold vs quantity" footer="Updated 2 min ago"
  actions={<Button variant="outline" size="sm">Export</Button>}>
  …
</Panel>
```

### StatCard

`import { StatCard } from '@/components/shared/Page'`

KPI tile for the summary row (`grid gap-4 sm:grid-cols-2 xl:grid-cols-4`). The value is `.tabular`, 28 px.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | `ReactNode` | required | If it is a `string` it also becomes the meter's `aria-label`. |
| `value` | `ReactNode` | required | Pre-format with `formatNumber` / `formatCurrency`. Can contain a muted suffix (`/ 2,000`). |
| `hint` | `ReactNode` | none | Muted line under the value/meter. |
| `icon` | `ReactNode` | none | A lucide icon; sized to 16 px in a brand-tint tile. |
| `progress` | `number` | none | 0–100. Renders a `MeterBar` under the value. |
| `tone` | `'default' \| 'success' \| 'warning'` | `'default'` | Colours the progress meter (`default` → primary blue). |
| `className` | `string` | none | |

```tsx
<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
  <StatCard label="Registrations" icon={<Users />} value={formatNumber(1284)} progress={64} hint="64% of expected" />
  <StatCard label="Gross revenue" icon={<CircleDollarSign />} value={formatCurrency(12840000)} />
</div>
```

### MeterBar

`import { MeterBar } from '@/components/shared/Page'`

Slim (6 px) capacity or progress bar with `role="meter"`. Always show the number next to it.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `value` | `number` | required | Clamped to `0..max` for display. |
| `max` | `number` | required | `max <= 0` renders 0%. |
| `tone` | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'muted'` | `'primary'` | Use `warning` for sold out / almost full. |
| `label` | `string` | none | Becomes `aria-label`. Provide it when the meaning isn't obvious from the surrounding text. |
| `className` | `string` | none | |

**Use instead of** shadcn `Progress` for capacity and sales. `Progress` is for generic task progress.

```tsx
<MeterBar value={sold} max={quantity} tone={sold >= quantity ? 'warning' : 'primary'} label="Early bird sold" />
```

### TrackDot

`import { TrackDot } from '@/components/shared/Page'`

An 8 px coloured dot (`aria-hidden`) for a track's identity colour from `getTrackColor`.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `track` | `string` | required | Track name. |
| `tracks` | `readonly string[]` | none | The event's `event.tracks`; colour is assigned by position. Without it the colour is hashed from the name. |
| `className` | `string` | none | |

Use inside `SelectItem`s and legends. Always pair with the track name as text.

### TrackBadge

`import { TrackBadge } from '@/components/shared/Page'`

Gray rounded chip with the coloured `TrackDot` and the track name (`truncate`). The chip stays gray by design; only the dot carries colour.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `track` | `string` | required | |
| `tracks` | `readonly string[]` | none | Pass `event.tracks` so colours match every other screen. |
| `className` | `string` | none | |

```tsx
<TrackBadge track={session.track} tracks={event.tracks} />
```

### StatusPill

`import { StatusPill, type PillTone } from '@/components/shared/Page'`

Rounded pill with an optional dot, always with text. Exported type `PillTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'`.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` | `ReactNode` | required | The label; keep it to 1–2 words. |
| `tone` | `PillTone` | `'neutral'` | See the mapping below. |
| `dot` | `boolean` | `true` | Hide the leading dot with `false`. |
| `className` | `string` | none | |

Tone mapping used across the product:

| Tone | Meaning | Examples |
|---|---|---|
| `neutral` | Inactive or finished | Draft, Completed |
| `info` | Planned / informational | Upcoming, Scheduled to publish |
| `success` | Healthy / live | Live, Published, Confirmed |
| `warning` | Needs attention | Sold out, Almost full, Draft catalog |
| `danger` | Failed / removed | Cancelled, Refunded, Failed |

**Use instead of** shadcn `Badge` for any status. `getEventPhase()` returns a ready-made `tone`.

```tsx
const phase = getEventPhase(event, clockIso)
<StatusPill tone={phase.tone}>{phase.label}</StatusPill>
```

### Toolbar

`import { Toolbar } from '@/components/shared/Page'`

Wrapper row (`mb-4 flex flex-wrap items-center gap-2.5`) between the `PageHeader` and the data for search, filters and counts.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` | `ReactNode` | required | Typically an `Input` (with a search icon), `Select`s and a right-aligned count (`ml-auto`, `aria-live="polite"`). |
| `className` | `string` | none | |

**Use** when the toolbar sits on the page canvas above a `Panel`. When the toolbar belongs to a table card (as in `SessionsPage`), put it
inside the card with a `border-b border-border/80 px-4 py-3.5` wrapper instead.

```tsx
<Toolbar>
  <div className="relative min-w-56 flex-1 sm:max-w-sm">
    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
    <Input className="pl-9" placeholder="Search sessions" aria-label="Search sessions" value={q} onChange={(e) => setQ(e.target.value)} />
  </div>
  <div className="tabular ml-auto text-sm text-muted-foreground" aria-live="polite">{count} sessions</div>
</Toolbar>
```

### InitialsAvatar

`import { InitialsAvatar } from '@/components/shared/Page'`

Circle with up to two initials from `initialsFromName(name)`. It is `aria-hidden`, so the name must also appear as text nearby.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `name` | `string` | required | Fictional names only. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | 28 px / 36 px / 48 px. |
| `className` | `string` | none | |

**Use instead of** shadcn `Avatar` for people lists (no image URLs exist in the prototype). Use `Avatar` only when you need `AvatarGroup`/image fallbacks.

### DescriptionList

`import { DescriptionList } from '@/components/shared/Page'`

Semantic `<dl>` of label/value rows with dividers; values are right-aligned. Ideal inside a `Panel` or a Sheet section.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `{ label: ReactNode; value: ReactNode }[]` | required | Wrap numbers in `<span className="tabular">`. |
| `className` | `string` | none | |

```tsx
<DescriptionList items={[
  { label: 'Venue', value: event.venueName },
  { label: 'Capacity', value: <span className="tabular">{formatNumber(600)}</span> },
  { label: 'Status', value: <StatusPill tone="success">Published</StatusPill> },
]} />
```

### LoadingState

`import { LoadingState } from '@/components/shared/StateViews'`

Skeleton heading plus a skeleton table card. `role="status"` with a screen-reader label.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `rows` | `number` | `5` | Number of skeleton rows. |
| `label` | `string` | `'Loading...'` | Announced to screen readers; make it specific ("Loading sessions"). |
| `className` | `string` | none | Add `px-4` when placing inside a table card. |

### ErrorState

`import { ErrorState } from '@/components/shared/StateViews'`

Centered `role="alert"` card with a danger icon and optional retry button.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | `string` | `'Unable to load data'` | |
| `message` | `string` | `'Something went wrong while contacting the API.'` | Pass `error.message` when available. |
| `onRetry` | `() => void` | none | Shows a "Try again" outline `sm` button when provided. Pass `() => void refetch()`. |
| `className` | `string` | none | |

### EmptyState

`import { EmptyState } from '@/components/shared/StateViews'`

Dashed-border card for "no data / no matches", with a clear next step.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | `string` | required | |
| `description` | `string` | required | One or two sentences; say what to do next. |
| `icon` | `ReactNode` | `<Inbox />` | A lucide icon; sized to 20 px. Use `<Search />` for "no results". |
| `action` | `ReactNode` | none | A button (or a small button row). |
| `className` | `string` | none | |

Together the three states cover every data view (see [Recipe 3](#recipe-3-loading--empty--error-around-a-query)).

### EventFlowWordmark

`import { EventFlowWordmark } from '@/components/shared/EventFlowWordmark'`

The product logotype ("Event" in near-black, "Flow" in brand blue). The only place the brand blue is hard-coded.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `className` | `string` | none | Defaults to `text-lg`; override the size with e.g. `text-xl`. |

### Prototype chrome (not product components)

`src/prototype/ToolkitLayout.tsx` exports `ToolkitPage`, `ToolkitHeader` and `ToolkitCard` for **prototype tool screens only**
(Launcher, Outbox, Ideas, Compare, Feedback, Design system). They are deliberately violet and must never appear in the product UI.
Product screens always start with `PageHeader`.

---

## 3. shadcn/ui primitives

All live in `src/components/ui/<name>.tsx` (style `radix-nova`, Radix + Tailwind v4, lucide icons) and are imported as
`import { X } from '@/components/ui/<name>'`. They are customised to the EventFlow tokens, so **don't re-add an existing primitive with `--overwrite`**.

### Catalogue (all 28 files)

| File | Exports | Guidance and EventFlow conventions |
|---|---|---|
| `alert` | `Alert`, `AlertTitle`, `AlertDescription`, `AlertAction` | Inline notice (`variant`: `default` \| `destructive`). Put an icon as the first child. For persistent catalog/plan banners the product uses tinted `rounded-xl border` banners (see `OverviewPage` `CatalogBanner`). |
| `avatar` | `Avatar` (`size`: `sm` \| `default` \| `lg`), `AvatarImage`, `AvatarFallback`, `AvatarBadge`, `AvatarGroup`, `AvatarGroupCount` | Prefer `InitialsAvatar` for people. Use these only for stacks (`AvatarGroup`). |
| `badge` | `Badge`, `badgeVariants` | Generic tiny label (`variant`: `default` \| `secondary` \| `destructive` \| `outline` \| `ghost` \| `link`; `asChild`). **Status → `StatusPill`.** |
| `button` | `Button`, `buttonVariants` | Variants `default` \| `outline` \| `secondary` \| `ghost` \| `destructive` \| `link`; sizes `default` (h-9) \| `xs` \| `sm` (h-8) \| `lg` (h-10) \| `icon` \| `icon-xs` \| `icon-sm` \| `icon-lg`. **One `default` primary per view**, `outline` for secondary, `ghost` for tertiary, `destructive` (soft red) for destructive. `asChild` renders a router `<Link>`. Icon-only needs `aria-label`. Put icons as direct children (auto-sized to 16 px). |
| `card` | `Card` (`size`: `default` \| `sm`), `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent`, `CardFooter` | Generic card. For page content prefer `Panel`. |
| `chart` | `ChartContainer`, `ChartTooltip`, `ChartTooltipContent`, `ChartLegend`, `ChartLegendContent`, `ChartStyle`, type `ChartConfig` | Recharts wrapper. Series colours come from `--chart-1…5` or the brand blue; always add a text summary or tooltip so colour isn't the only cue. `OverviewPage` uses plain `recharts` with `Panel`. |
| `checkbox` | `Checkbox` | Pair with `Label htmlFor`. Uses `onCheckedChange`. |
| `dialog` | `Dialog`, `DialogTrigger`, `DialogContent` (`showCloseButton`), `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter` (`showCloseButton`), `DialogClose`, `DialogOverlay`, `DialogPortal` | **Confirmations and short decisions** (destructive or attendee-visible actions). Default width `sm:max-w-sm`; widen with `className="sm:max-w-3xl"`. Footer is a tinted strip: `Cancel` as `outline` on the left of the action, destructive action last. |
| `dropdown-menu` | `DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuContent`, `DropdownMenuItem` (`variant`: `default` \| `destructive`, `inset`), `DropdownMenuCheckboxItem`, `DropdownMenuRadioGroup`, `DropdownMenuRadioItem`, `DropdownMenuLabel`, `DropdownMenuSeparator`, `DropdownMenuShortcut`, `DropdownMenuGroup`, `DropdownMenuSub`, `DropdownMenuSubTrigger`, `DropdownMenuSubContent`, `DropdownMenuPortal` | Row/overflow actions. **Content width defaults to the trigger width**, so set `className="w-48"` on `DropdownMenuContent`. Destructive item last, after a separator. Trigger must be a labelled button (`aria-label="Row actions"`). |
| `input` | `Input` | h-9, card background. Always labelled (`Label` or `aria-label`). Invalid state: `aria-invalid` + a text message. Numbers: add `inputMode="numeric"` and `.tabular`. |
| `label` | `Label` | `htmlFor` the control id. |
| `popover` | `Popover`, `PopoverTrigger`, `PopoverContent`, `PopoverAnchor`, `PopoverHeader`, `PopoverTitle`, `PopoverDescription` | Small non-modal panels (filters, explanations). `PopoverContent` is `w-72` by default. |
| `progress` | `Progress` | Generic progress. For capacity use `MeterBar`. |
| `radio-group` | `RadioGroup`, `RadioGroupItem` | Pair each item with a `Label`. Give the group an `aria-label`. For 2–7 mutually exclusive filters, prefer chips. |
| `scroll-area` | `ScrollArea`, `ScrollBar` | Custom scroll regions. For simple overflow use `overflow-auto scrollbar-thin`. |
| `select` | `Select`, `SelectTrigger` (`size`: `default` h-9 \| `sm` h-8), `SelectValue`, `SelectContent`, `SelectItem`, `SelectGroup`, `SelectLabel`, `SelectSeparator`, `SelectScrollUpButton`, `SelectScrollDownButton` | **h-9.** The trigger is `w-fit` by default; give it `w-full` in forms and `w-56` in toolbars, and always an `aria-label` or a `Label`. `SelectItem` may contain a `TrackDot`. Radix forbids `value=""` on items; use `"all"`. |
| `separator` | `Separator` | `orientation`: `horizontal` \| `vertical`. |
| `sheet` | `Sheet`, `SheetTrigger`, `SheetContent` (`side`, `showCloseButton`), `SheetHeader`, `SheetTitle`, `SheetDescription`, `SheetFooter`, `SheetClose` | **Create/edit side panels.** `side="right"`, `className="w-full gap-0 p-0 sm:max-w-xl"`; header with `border-b px-6 py-5`, scrollable body (`flex-1 overflow-y-auto px-6 py-5`), **sticky footer** (`SheetFooter className="flex-row justify-end gap-2 border-t border-border bg-card px-6 py-4"`). Wrap body + footer in a `<form className="flex min-h-0 flex-1 flex-col">`. Always include `SheetTitle` (accessibility). |
| `skeleton` | `Skeleton` | Pulse placeholder. `LoadingState` already composes these. |
| `slider` | `Slider` | Pass `value` as an array (`[40]`), plus `aria-label`. |
| `sonner` | `Toaster` | Mounted once in `App.tsx`. Use `toast.success/error/info` from `sonner` for feedback after mutations. |
| `switch` | `Switch` (`size`: `default` \| `sm`) | On/off settings that apply immediately. Pair with `Label`. Uses `onCheckedChange`. |
| `table` | `Table` (`containerClassName`), `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell`, `TableCaption` | **Always inside a card** (`overflow-hidden rounded-xl border bg-card shadow-card`). **Sticky header:** `containerClassName="max-h-[…] overflow-auto scrollbar-thin"`, `TableHeader className="sticky top-0 z-10 shadow-[0_1px_0_0_var(--border)]"`, `TableHead` is opaque by default, so no extra background class is needed. Numbers: `.tabular` + `text-right` on both head and cell. Clickable rows: `cursor-pointer` + keyboard handler. Add `aria-label` to `Table`. |
| `tabs` | `Tabs`, `TabsList` (`variant`: `default` \| `line`), `TabsTrigger`, `TabsContent`, `tabsListVariants` | **`variant="line"` for page-level tabs**; `default` (segmented) for switches inside a panel. See the line-tab classes in the gallery. |
| `textarea` | `Textarea` | Auto-grows (`field-sizing-content`, min 64 px). Labelled like `Input`. |
| `toggle` | `Toggle`, `toggleVariants` | Single pressed/unpressed button (`variant`: `default` \| `outline`). |
| `toggle-group` | `ToggleGroup` (`type`, `variant`, `size`, `spacing`, `orientation`), `ToggleGroupItem` | **Chip filters** (day, track). Use `type="single"`, ignore the empty value (`onValueChange={(v) => v && set(v)}`), `aria-label`, and pill chip classes: organizer `h-8 rounded-full! border … data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground`; portal `h-11 sm:h-9` with a solid selected state. |
| `tooltip` | `Tooltip`, `TooltipTrigger`, `TooltipContent`, `TooltipProvider` | Labels for icon-only buttons; never the only place information lives. `TooltipProvider` is mounted in `App.tsx` (tests must wrap their own). Use `TooltipTrigger asChild` with a real `Button`. |

### Adding a missing primitive

Don't hand-roll a control that shadcn provides. Add it with the CLI, which reads `components.json`
(style `radix-nova`, `tsx`, base colour `neutral`, CSS variables in `src/index.css`, aliases `@/components`, `@/components/ui`,
`@/lib`, `@/lib/utils`, `@/hooks`, icon library `lucide`):

```bash
npx shadcn@latest add accordion          # one component
npx shadcn@latest add accordion collapsible   # several
```

The file lands in `src/components/ui/<name>.tsx`. After adding:

1. Restyle to EventFlow tokens if needed (controls `rounded-lg`, h-9, `border-input`, `bg-card`; no hard-coded colours).
2. If the CLI adds a new npm dependency, that is a dependency change; the prototype stays frontend-only (no backend, analytics or hosted services).
3. Add the new row to the catalogue above and a specimen to `/prototype/design-system`.
4. Never run `add --overwrite` on an existing primitive: the EventFlow tweaks (button shadows, tabs line variant, table row hover, sheet/dialog sizes) would be lost.

---

## 4. Helpers

### Track colour: `getTrackColor` (`src/lib/tracks.ts`)

```ts
getTrackColor(track: string, tracks?: readonly string[]): string   // returns a hex string
```

Colours are assigned by **position in `event.tracks`**, cycling through an 8-colour palette
(`#2563EB`, `#0D9488`, `#D97706`, `#DB2777`, `#16A34A`, `#EA580C`, `#0891B2`, `#4F46E5`). If the track isn't in the list (or no list is
given) the colour is hashed from the name, so it is still stable. Violet is excluded (reserved for prototype chrome).
Render it with `TrackBadge` / `TrackDot`; use the raw hex only for chart series.

### Event phase: `getEventPhase` (`src/lib/event-phase.ts`)

```ts
getEventPhase(event: EventRecord, nowIso: string): {
  phase: 'draft' | 'upcoming' | 'live' | 'completed'
  label: string      // "Draft" | "Upcoming" | "Live" | "Completed"
  detail: string     // "14 days to go", "Day 2 of 3", "Event has ended" …
  tone: PillTone     // neutral | info | success | neutral
}
```

Pass the **demo clock** (`usePrototypeStore((s) => s.clockIso)`), never `new Date()`.

```tsx
const clockIso = usePrototypeStore((s) => s.clockIso)
const phase = getEventPhase(event, clockIso)
<StatusPill tone={phase.tone}>{phase.label}</StatusPill>
```

### Demo clock (`src/prototype/clock.ts`)

All "now" checks, in UI and in MSW handlers, use `getDemoNowIso()` / `clockIso`. Never call `Date.now()` or `new Date()` without an argument to mean "now".

### Formatting: `src/lib/format.ts`

| Function | Signature | Result |
|---|---|---|
| `formatCurrency` | `(cents: number) => string` | `49900` → `$499`, `49950` → `$499.50` (drops `.00` for whole dollars). |
| `formatCurrencyExact` | `(cents: number) => string` | Always two decimals: `$499.00`. Use in receipts and payout tables. |
| `formatNumber` | `(n: number) => string` | `1284` → `1,284`. |
| `initialsFromName` | `(name: string) => string` | `"Maya Okafor"` → `MO`; single word → first two letters. |
| `triggerFileDownload` | `(content, filename, mimeType) => void` | Browser download; `src/lib/csv.ts` wraps it in `downloadCsv(rows, filename, columns?)`. **The object keys of `rows` become the CSV headers**, so use human-readable keys such as `{ 'Attendee name': … }`. `columns` fixes the order. Formula-like cells are escaped. |

Money is stored as **integer cents** everywhere.

### Time: `src/lib/time.ts`

Events have an IANA `timeZone`; timestamps are stored as UTC ISO strings. Always format in the **event's** time zone.

| Function | Signature | Example result |
|---|---|---|
| `localToUtcIso` | `(date 'YYYY-MM-DD', time 'HH:mm', timeZone) => iso` | Build a UTC ISO from event-local wall-clock input. |
| `toZoned` | `(iso, timeZone) => TZDate` | Zoned date for `date-fns` formatting. |
| `tzShortLabel` | `(timeZone) => string` | `America/Chicago` → `CT` (also ET, MT, PT). |
| `formatEventTime` | `(iso, tz) => string` | `10:00` |
| `formatEventTimeRange` | `(startIso, endIso, tz) => string` | `10:00 – 10:45` |
| `formatEventDayKey` | `(iso, tz) => string` | `2027-03-16` (group/filter key) |
| `formatEventDayShort` | `(iso, tz) => string` | `Tue 16 Mar` |
| `formatEventDayLong` | `(iso, tz) => string` | `Tuesday 16 March` |
| `formatEventDateTimeFull` | `(iso, tz) => string` | `Tue 16 Mar 2027, 10:00 CT` |
| `formatSessionWhen` | `(startIso, endIso, tz) => string` | `Tuesday 16 March, 10:00 – 10:45 (CT)` |
| `formatDateRange` | `(startDate, endDate) => string` | `16–18 March` |
| `addMinutesUtc` | `(iso, minutes) => iso` | |
| `isSessionOverlap` | `(aStart, aEnd, bStart, bEnd) => boolean` | Overlap check for scheduling conflicts. |
| `floorTo15MinUtc`, `minutesSince15MinTick`, `nextTopOfHourUtc`, `nextNightlyRun0200Utc` | `(iso) => …` | Cadence helpers for interest refresh, hourly alert batches and nightly processing. |

### Utilities in `src/index.css`

| Utility | Purpose |
|---|---|
| `.tabular` | `font-variant-numeric: tabular-nums`. **Every number in a table, KPI, count or price uses it** so digits align. |
| `.scrollbar-thin` | Slim scrollbar for scrollable tables, drawers and lists. |
| `.scrollbar-none` | Hides the scrollbar (horizontal chip rows). |
| `.bg-dot-grid` | Subtle dotted canvas background. |

`cn()` (`@/lib/utils`) merges class names (clsx + tailwind-merge semantics); use it for every conditional class.

---

## 5. Recipes

Each recipe is a complete component. They use the real hooks in `src/api/hooks.ts`, the demo clock where "now" matters, and
only fictional data from the mock API.

### Recipe 1: Organizer page

`PageHeader` + `StatCard`s + table card (toolbar, sticky header, right-aligned tabular numbers, result count) + `Sheet` edit form with a sticky footer.
Mirrors `src/features/organizer/SessionsPage.tsx`.

```tsx
// Recipe: organizer page
import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { CalendarClock, Download, Search, Star, Users } from 'lucide-react'
import { useEventDetail, useOrganizerSessions, useUpdateSession } from '@/api/hooks'
import type { OrganizerSessionDto } from '@/api/types'
import { PageHeader, StatCard, StatusPill, TrackBadge } from '@/components/shared/Page'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { downloadCsv } from '@/lib/csv'
import { formatNumber } from '@/lib/format'
import { formatEventTimeRange } from '@/lib/time'

export function SessionCapacityPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<OrganizerSessionDto | null>(null)

  const { data: eventData } = useEventDetail(eventId)
  const { data: sessions, isLoading, isError, error, refetch } = useOrganizerSessions(eventId, { q: search })
  const updateSession = useUpdateSession(eventId ?? '')

  const event = eventData?.event
  const timeZone = event?.timeZone ?? 'America/Chicago'
  const list = sessions ?? []
  const totalCapacity = list.reduce((sum, s) => sum + (s.roomCapacity ?? 0), 0)
  const totalInterest = list.reduce((sum, s) => sum + s.interestStars, 0)

  function handleExport() {
    downloadCsv(
      list.map((s) => ({ title: s.title, track: s.track, room: s.roomName, capacity: s.roomCapacity, interest: s.interestStars })),
      `${event?.slug ?? 'event'}-capacity.csv`,
    )
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!editing) return
    const form = new FormData(e.currentTarget)
    try {
      await updateSession.mutateAsync({
        sessionId: editing.id,
        patch: { title: String(form.get('title')), roomCapacity: Number(form.get('capacity')) },
      })
      toast.success('Session updated')
      setEditing(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save the session')
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={event?.name}
        title="Capacity"
        description="Review room capacity against attendee interest."
        actions={
          <Button variant="outline" onClick={handleExport} disabled={list.length === 0}>
            <Download />
            Export CSV
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatCard label="Sessions" icon={<CalendarClock />} value={formatNumber(list.length)} />
        <StatCard
          label="Interest vs capacity"
          icon={<Users />}
          value={formatNumber(totalInterest)}
          progress={totalCapacity > 0 ? Math.min(100, Math.round((totalInterest / totalCapacity) * 100)) : 0}
          hint={`${formatNumber(totalCapacity)} seats across all rooms`}
        />
      </div>

      <section aria-label="Sessions" className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-border/80 px-4 py-3.5">
          <div className="relative min-w-56 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search session titles"
              aria-label="Search session titles"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="tabular ml-auto text-sm text-muted-foreground" aria-live="polite">
            <span className="font-semibold text-foreground">{list.length}</span> {list.length === 1 ? 'session' : 'sessions'}
          </div>
        </div>

        {isLoading ? (
          <LoadingState rows={6} label="Loading sessions" className="px-4" />
        ) : isError ? (
          <div className="p-5">
            <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => void refetch()} />
          </div>
        ) : list.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Search />}
              title="No sessions match"
              description="Try a different title, or clear the search."
              action={search ? <Button variant="outline" size="sm" onClick={() => setSearch('')}>Clear search</Button> : undefined}
            />
          </div>
        ) : (
          <Table containerClassName="max-h-[28rem] overflow-auto scrollbar-thin" aria-label="Session capacity">
            <TableHeader className="sticky top-0 z-10 shadow-[0_1px_0_0_var(--border)]">
              <TableRow className="hover:bg-transparent">
                <TableHead>Session</TableHead>
                <TableHead>Track</TableHead>
                <TableHead>Time</TableHead>
                <TableHead className="text-right">Capacity</TableHead>
                <TableHead className="text-right">Interest</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((s) => (
                <TableRow
                  key={s.id}
                  className="cursor-pointer focus-visible:bg-muted focus-visible:outline-none"
                  tabIndex={0}
                  onClick={() => setEditing(s)}
                  onKeyDown={(e) => e.key === 'Enter' && setEditing(s)}
                >
                  <TableCell className="py-3 font-medium text-foreground">{s.title}</TableCell>
                  <TableCell className="py-3">
                    <TrackBadge track={s.track} tracks={event?.tracks} />
                  </TableCell>
                  <TableCell className="tabular py-3 text-muted-foreground">
                    {formatEventTimeRange(s.startTime, s.endTime, timeZone)}
                  </TableCell>
                  <TableCell className="tabular py-3 text-right">{s.roomCapacity === null ? '—' : formatNumber(s.roomCapacity)}</TableCell>
                  <TableCell className="tabular py-3 text-right">
                    {s.roomCapacity !== null && s.interestStars > s.roomCapacity ? (
                      <StatusPill tone="warning">{formatNumber(s.interestStars)}</StatusPill>
                    ) : (
                      formatNumber(s.interestStars)
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <div className="flex items-center gap-1.5 border-t border-border/80 bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
          <Star className="size-3.5 fill-primary text-primary" aria-hidden="true" />
          Interest = attendees who starred the session.
        </div>
      </section>

      <Sheet open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-xl">
          <SheetHeader className="border-b border-border px-6 py-5">
            <SheetTitle className="text-lg">Edit session</SheetTitle>
            <SheetDescription>{editing?.title}</SheetDescription>
          </SheetHeader>
          <form key={editing?.id} onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col">
            <div className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="space-y-1.5">
                <Label htmlFor="session-title">Title</Label>
                <Input id="session-title" name="title" defaultValue={editing?.title} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="session-capacity">Room capacity</Label>
                <Input
                  id="session-capacity"
                  name="capacity"
                  type="number"
                  min={1}
                  defaultValue={editing?.roomCapacity ?? undefined}
                  className="tabular"
                  required
                />
              </div>
            </div>
            <SheetFooter className="flex-row justify-end gap-2 border-t border-border bg-card px-6 py-4">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateSession.isPending}>
                Save changes
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}
```

Notes:
- Search/filter state changes the query key, so `isLoading` is true again; keep the toolbar **outside** the loading branch so the input keeps focus.
- Wire a new page into `src/app/router.tsx`; the organizer shell supplies page padding, so don't add your own outer padding.

### Recipe 2: Portal mobile-first card list

Single column at 375 px, two columns from `md`, 44 px tap targets, gray track chips. Mirrors `PortalSessionsPage`.

```tsx
// Recipe: portal card list
import { useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { CalendarClock, Clock, MapPin, Star } from 'lucide-react'
import { useEventDetail, usePortalSessions, useToggleStar } from '@/api/hooks'
import { PageHeader, StatusPill, TrackBadge } from '@/components/shared/Page'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { Button } from '@/components/ui/button'
import { PRIYANKA_ATTENDEE_ID } from '@/prototype/personas'
import { formatEventDayShort, formatEventTimeRange } from '@/lib/time'
import { cn } from '@/lib/utils'

export function PortalSessionCards() {
  const { eventId } = useParams<{ eventId: string }>()
  const { data: eventData } = useEventDetail(eventId)
  const { data, isLoading, isError, error, refetch } = usePortalSessions(eventId, PRIYANKA_ATTENDEE_ID)
  const toggleStar = useToggleStar(eventId ?? '', PRIYANKA_ATTENDEE_ID)

  const event = eventData?.event
  const timeZone = event?.timeZone ?? 'America/Chicago'

  async function handleToggle(sessionId: string, starred: boolean, title: string) {
    try {
      await toggleStar.mutateAsync({ sessionId, star: !starred })
      toast.success(starred ? `Removed "${title}" from My Agenda` : `Added "${title}" to My Agenda`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update My Agenda')
    }
  }

  if (isLoading) return <LoadingState rows={6} label="Loading sessions" />
  if (isError) {
    return <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => void refetch()} />
  }
  if (!data?.catalogVisible) {
    return (
      <EmptyState
        icon={<CalendarClock />}
        title="Session catalog is not open yet"
        description="The organizer has not published the session schedule yet."
      />
    )
  }

  return (
    <div>
      <PageHeader eyebrow={event?.name} title="Sessions" description="Star sessions to build your agenda." />
      {data.sessions.length === 0 ? (
        <EmptyState title="No sessions yet" description="Check back soon." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.sessions.map((s) => (
            <li key={s.id} className="flex gap-3 rounded-xl border border-border bg-card p-4 shadow-card">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <TrackBadge track={s.track} tracks={event?.tracks} />
                  {s.isStarred && <StatusPill tone="info">In My Agenda</StatusPill>}
                </div>
                <h2 className="text-[0.9375rem] leading-snug font-semibold text-foreground">{s.title}</h2>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-4" />
                    <span className="tabular">
                      {formatEventDayShort(s.startTime, timeZone)}, {formatEventTimeRange(s.startTime, s.endTime, timeZone)}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-4" />
                    {s.roomName}
                  </span>
                </p>
              </div>
              <Button
                variant="outline"
                size="icon"
                className="size-11 shrink-0 rounded-full"
                aria-label={s.isStarred ? `Remove ${s.title} from My Agenda` : `Add ${s.title} to My Agenda`}
                aria-pressed={s.isStarred}
                onClick={() => void handleToggle(s.id, s.isStarred, s.title)}
              >
                <Star className={cn(s.isStarred && 'fill-primary text-primary')} />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
```

Notes: the portal never shows capacity or star counts. For day filtering reuse the portal's `DayChips` (`src/features/portal/portal-ui.tsx`).

### Recipe 3: Loading / empty / error around a query

The trio every data view needs, here inside a `Panel`. Check order: **loading → error → empty → data**.

```tsx
// Recipe: loading empty error trio
import { Megaphone } from 'lucide-react'
import { useAnnouncements } from '@/api/hooks'
import { Panel, StatusPill } from '@/components/shared/Page'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { Button } from '@/components/ui/button'
import { formatNumber } from '@/lib/format'
import { formatEventDateTimeFull } from '@/lib/time'

export function AnnouncementsPanel({ eventId, timeZone }: { eventId: string; timeZone: string }) {
  const { data, isLoading, isError, error, refetch } = useAnnouncements(eventId)

  return (
    <Panel title="Announcements" description="Messages sent to attendees" bodyClassName={data?.length ? 'p-0' : undefined}>
      {isLoading ? (
        <LoadingState rows={4} label="Loading announcements" />
      ) : isError ? (
        <ErrorState
          title="Unable to load announcements"
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<Megaphone />}
          title="No announcements yet"
          description="Send your first announcement to reach everyone who registered."
          action={<Button size="sm">New announcement</Button>}
        />
      ) : (
        <ul className="divide-y divide-border/80">
          {data.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-4 px-5 py-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-foreground">{a.subject}</div>
                <div className="text-xs text-muted-foreground">
                  {a.audienceLabel} · <span className="tabular">{formatNumber(a.recipientCount)}</span> recipients
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <StatusPill tone={a.status === 'sent' ? 'success' : 'info'}>{a.status === 'sent' ? 'Sent' : 'Scheduled'}</StatusPill>
                <span className="tabular text-xs text-muted-foreground">
                  {formatEventDateTimeFull(a.sentAt ?? a.scheduledFor ?? a.createdAt, timeZone)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
```

For a whole-page query (no surrounding Panel) return the state directly: `if (isLoading) return <LoadingState … />`, as in `OverviewPage`.

### Recipe 4: Confirm dialog for a destructive action

Use a `Dialog` (not a Sheet) for short confirmations. Say exactly what will happen, put the destructive action last, disable it while pending and confirm with a toast.

```tsx
// Recipe: confirm dialog
import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useRegistrationAction } from '@/api/hooks'
import type { RegistrationRecord } from '@/api/types'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { formatCurrency } from '@/lib/format'

export function CancelRegistrationDialog({ eventId, registration }: { eventId: string; registration: RegistrationRecord }) {
  const [open, setOpen] = useState(false)
  const action = useRegistrationAction(eventId)
  const name = `${registration.firstName} ${registration.lastName}`

  async function handleConfirm() {
    try {
      await action.mutateAsync({ registrationId: registration.id, action: 'cancel' })
      toast.success(`Registration cancelled for ${name}`)
      setOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not cancel the registration')
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Trash2 />
          Cancel registration
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel this registration?</DialogTitle>
          <DialogDescription>
            {name} will receive a cancellation email and a refund of {formatCurrency(registration.amountPaidCents)}. This can&apos;t be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Keep registration</Button>
          </DialogClose>
          <Button variant="destructive" disabled={action.isPending} onClick={() => void handleConfirm()}>
            Cancel registration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

---

## 6. Do / Don't

**Do**

- Start every page with `PageHeader`; at most one `default` button per view.
- Use token utilities (`bg-card`, `text-muted-foreground`, `border-border`, `text-success`, `bg-primary`) for every colour.
- Use `StatusPill` for status, `TrackBadge`/`TrackDot` with `event.tracks` for tracks, `MeterBar` for capacity.
- Use lucide-react icons, sized by the parent (`[&_svg]:size-4` in buttons and pills).
- Give every icon-only button an `aria-label` and keep the visible `focus-visible:ring-2 ring-ring` (shadcn controls already do).
- Pair every form control with a `Label` or `aria-label`; explain errors in text, not only colour.
- Put numbers in `.tabular`, right-aligned in tables; announce result counts with `aria-live="polite"`.
- Render loading, empty and error states for every data view, and a toast after every mutation.
- Fetch through `@/api/hooks`; use `getDemoNowIso()` / `clockIso` for "now"; format dates in the event's time zone.
- Use only fictional data (`@example.com`, `555-01xx`, invented names and companies).
- Put exploratory ideas behind a feature flag that is off by default (see `.github/copilot-instructions.md`).

**Don't**

- Don't hard-code hex colours when a token exists. (The few existing literals such as `bg-[#EEF0F4]` chips are
  established product patterns; reuse them as-is rather than inventing new ones.)
- Don't use violet, `ToolkitPage` or `ToolkitCard` in the product UI; violet is prototype chrome only.
- Don't use another icon set, emoji as icons, or inline SVG for common icons.
- Don't import `src/mocks/db` or `src/mocks/fixtures` from a component, and don't call `fetch` directly; use or add a hook.
- Don't call `Date.now()` or `new Date()` for "now".
- Don't hand-roll a modal, dropdown, tabs or select; use the shadcn primitive.
- Don't put essential information only in a tooltip, a hover state or colour.
- Don't render a table without a card, a sticky header and right-aligned numeric columns.
- Don't add a second primary button, decorative gradients on data screens, or features listed in section 3.6 of `eventflow-product-today.md`.
- Don't re-add an existing primitive with `npx shadcn@latest add --overwrite`.

## 7. Mapping domain values to `StatusPill` tones

Pick the tone by **meaning**, not by colour preference, and always keep the text label:

| Meaning | Tone | Examples |
|---|---|---|
| Good, complete or best | `success` | Confirmed, Fully staffed, Hot lead, Published |
| Active, in progress or highlighted | `info` | Open, Scheduled, Warm lead, Platinum tier |
| Needs attention soon | `warning` | Needs volunteers, Draft, Sold out, Over capacity |
| Failed, blocked or destructive | `danger` | Cancelled, Refunded, Sync failed |
| Neutral or low emphasis | `neutral` | Cold lead, Completed, Silver tier, Not started |

For ranked tiers (Platinum, Gold, Silver), use at most two tones (`info` for the top tier, `neutral` for the rest) rather than inventing colours.

## 8. Idea kit building blocks

Ideas (feature-flagged concepts in `src/ideas/<idea-id>/`) reuse everything above, plus a few helpers. The full guide is in [`docs/IDEAS.md`](IDEAS.md).

| Import | Use |
|---|---|
| `defineIdea` from `@/ideas/define` | Declares an idea in its `idea.ts`: metadata, flag (always off by default), routes and nav. |
| `useIdeaFlag(id)` from `@/ideas/useIdeaFlag` | Returns `{ enabled, value }` for gating inline changes inside baseline screens. |
| `IdeaMarker` from `@/ideas/IdeaRouteGate` | The small violet "Idea" tag. The shells add it to idea nav items automatically. |
| `apiFetch` from `@/api/client` | Used by an idea's `api.ts` hooks to call `/ideas/<idea-id>/…`. |
| `ideaApi`, `openIdeaDb`, `ideaTable`, `ideaError`, `nextIdeaId` from `@/mocks/ideas-kit` | **Mock layer only** (`handlers.ts`, `seed.ts`). Never import these from components. |
| `renderRoute`, `setFlags`, `setupMockApi` from `@/test/utils` | Test harness for idea tests. |

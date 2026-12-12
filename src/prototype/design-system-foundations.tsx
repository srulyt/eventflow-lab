import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { ArrowRight, Download, Plus, Search, Settings2, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Subhead, Specimen } from './design-system-kit'

/* ------------------------------------------------------------------ colour tokens */

const subscribeNoop = () => () => undefined

/** Reads the resolved value of a CSS custom property from :root (no effects, no state). */
function useCssVar(name: string) {
  return useSyncExternalStore(
    subscribeNoop,
    () => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim().toUpperCase(),
    () => '',
  )
}

interface TokenSpec {
  name: string
  utility: string
  note: string
}

const TOKEN_GROUPS: { title: string; tokens: TokenSpec[] }[] = [
  {
    title: 'Surfaces',
    tokens: [
      { name: 'background', utility: 'bg-background', note: 'Page canvas' },
      { name: 'card', utility: 'bg-card', note: 'Cards, panels, inputs' },
      { name: 'popover', utility: 'bg-popover', note: 'Menus, sheets, dialogs' },
      { name: 'muted', utility: 'bg-muted', note: 'Table header, hover' },
      { name: 'secondary', utility: 'bg-secondary', note: 'Secondary button' },
      { name: 'accent', utility: 'bg-accent', note: 'Brand tint, selected chip' },
    ],
  },
  {
    title: 'Text',
    tokens: [
      { name: 'foreground', utility: 'text-foreground', note: 'Primary text' },
      { name: 'muted-foreground', utility: 'text-muted-foreground', note: 'Secondary text (AA)' },
      { name: 'accent-foreground', utility: 'text-accent-foreground', note: 'Text on accent' },
      { name: 'primary-foreground', utility: 'text-primary-foreground', note: 'Text on primary' },
    ],
  },
  {
    title: 'Brand',
    tokens: [
      { name: 'primary', utility: 'bg-primary', note: 'Brand blue, primary action' },
      { name: 'primary-hover', utility: 'bg-primary-hover', note: 'Primary hover' },
      { name: 'ring', utility: 'ring-ring', note: 'Focus ring' },
    ],
  },
  {
    title: 'Status',
    tokens: [
      { name: 'success', utility: 'text-success', note: 'Success text' },
      { name: 'success-soft', utility: 'bg-success-soft', note: 'Success tint' },
      { name: 'warning', utility: 'text-warning', note: 'Warning text' },
      { name: 'warning-soft', utility: 'bg-warning-soft', note: 'Warning tint' },
      { name: 'destructive', utility: 'text-destructive', note: 'Destructive' },
      { name: 'danger-soft', utility: 'bg-danger-soft', note: 'Danger tint' },
      { name: 'info-soft', utility: 'bg-info-soft', note: 'Info tint' },
    ],
  },
  {
    title: 'Lines',
    tokens: [
      { name: 'border', utility: 'border-border', note: 'Card and table borders' },
      { name: 'border-strong', utility: 'border-border-strong', note: 'Dashed, emphasised' },
      { name: 'input', utility: 'border-input', note: 'Form control border' },
    ],
  },
  {
    title: 'Charts',
    tokens: [1, 2, 3, 4, 5].map((n) => ({
      name: `chart-${n}`,
      utility: `bg-chart-${n}`,
      note: 'Data series',
    })),
  },
]

function Swatch({ token }: { token: TokenSpec }) {
  const hex = useCssVar(token.name)
  return (
    <li className="flex items-center gap-3 rounded-lg border border-border bg-card p-2.5 shadow-card">
      <span
        aria-hidden="true"
        className="size-11 shrink-0 rounded-md border border-border"
        style={{ backgroundColor: `var(--${token.name})` }}
      />
      <div className="min-w-0 text-xs leading-snug">
        <div className="truncate font-semibold text-foreground">{token.name}</div>
        <div className="tabular font-mono text-muted-foreground">{hex || '—'}</div>
        <div className="truncate text-muted-foreground" title={token.note}>
          <code className="font-mono">{token.utility}</code>
        </div>
      </div>
    </li>
  )
}

export function ColorsSpecimen() {
  return (
    <Specimen
      id="colors"
      title="Colour tokens"
      description={
        <>
          Every colour comes from a CSS variable in <code className="font-mono text-xs">src/index.css</code>. Hex values
          below are read live from <code className="font-mono text-xs">:root</code>. Use the Tailwind utility, never the
          hex. Violet is reserved for prototype chrome (this page frame) and never appears in the product.
        </>
      }
      code={`// Use token utilities, never raw hex
<div className="rounded-xl border border-border bg-card p-5 text-foreground shadow-card">
  <p className="text-muted-foreground">Secondary copy</p>
  <span className="text-success">Success</span>
</div>`}
    >
      {TOKEN_GROUPS.map((group) => (
        <div key={group.title}>
          <Subhead>{group.title}</Subhead>
          <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {group.tokens.map((t) => (
              <Swatch key={t.name} token={t} />
            ))}
          </ul>
        </div>
      ))}

      <div>
        <Subhead>Elevation and radius</Subhead>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { cls: 'shadow-card rounded-xl', label: 'shadow-card', sub: 'Resting surfaces' },
            { cls: 'shadow-raised rounded-xl', label: 'shadow-raised', sub: 'Hover, sticky bars' },
            { cls: 'shadow-pop rounded-xl', label: 'shadow-pop', sub: 'Menus, popovers' },
            { cls: 'shadow-card rounded-full', label: 'rounded-full', sub: 'Chips and pills' },
          ].map((s) => (
            <div
              key={s.label}
              className={`flex h-24 flex-col items-center justify-center border border-border bg-card px-2 text-center ${s.cls}`}
            >
              <span className="font-mono text-xs font-semibold text-foreground">{s.label}</span>
              <span className="mt-0.5 text-xs text-muted-foreground">{s.sub}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Radius scale: <code className="font-mono">rounded-lg</code> controls · <code className="font-mono">rounded-xl</code>{' '}
          cards and panels · <code className="font-mono">rounded-2xl</code> hero surfaces ·{' '}
          <code className="font-mono">rounded-full</code> chips.
        </p>
      </div>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ typography */

const TYPE_ROWS = [
  {
    label: 'Page title',
    cls: 'text-[1.625rem] leading-tight font-semibold text-foreground',
    sample: 'DataOps Summit 2027',
    spec: 'text-[1.625rem] font-semibold',
  },
  {
    label: 'Section title',
    cls: 'text-[0.9375rem] font-semibold text-foreground',
    sample: 'Registrations over time',
    spec: 'text-[0.9375rem] font-semibold',
  },
  {
    label: 'Description',
    cls: 'text-[0.9375rem] leading-relaxed text-muted-foreground',
    sample: 'One sentence that explains what this page lets an organizer do.',
    spec: 'text-[0.9375rem] text-muted-foreground',
  },
  {
    label: 'Body',
    cls: 'text-sm text-foreground',
    sample: 'Changing the room notifies attendees who starred this session.',
    spec: 'text-sm',
  },
  {
    label: 'Hint',
    cls: 'text-[0.8125rem] text-muted-foreground',
    sample: '62% of expected · 190 to go',
    spec: 'text-[0.8125rem] text-muted-foreground',
  },
  {
    label: 'Label',
    cls: 'text-xs font-semibold tracking-wide text-muted-foreground uppercase',
    sample: 'Ticket type',
    spec: 'text-xs font-semibold uppercase tracking-wide',
  },
  {
    label: 'KPI number',
    cls: 'tabular text-[1.75rem] leading-none font-semibold tracking-tight text-foreground',
    sample: '1,284',
    spec: 'tabular text-[1.75rem] font-semibold',
  },
  {
    label: 'Table number',
    cls: 'tabular text-sm font-medium text-foreground',
    sample: '$12,480.00',
    spec: 'tabular text-sm',
  },
]

export function TypographySpecimen() {
  return (
    <Specimen
      id="typography"
      title="Typography scale"
      description="Inter Variable, self-hosted. One scale for every surface; numbers always use the .tabular utility so columns align."
      code={`<h1 className="text-[1.625rem] leading-tight font-semibold">Page title</h1>
<h2 className="text-[0.9375rem] font-semibold">Section title</h2>
<p className="text-sm text-muted-foreground">Body copy</p>
<span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Label</span>
<span className="tabular">1,284</span>`}
    >
      <div className="divide-y divide-border/80 rounded-xl border border-border bg-card shadow-card">
        {TYPE_ROWS.map((row) => (
          <div
            key={row.label}
            className="grid gap-1 px-5 py-4 md:grid-cols-[8rem_minmax(0,1fr)_15rem] md:items-baseline md:gap-4"
          >
            <div className="text-xs font-semibold text-muted-foreground">{row.label}</div>
            <div className={`min-w-0 ${row.cls}`}>{row.sample}</div>
            <code className="font-mono text-[0.6875rem] break-words text-muted-foreground">{row.spec}</code>
          </div>
        ))}
      </div>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ buttons */

export function ButtonsSpecimen() {
  return (
    <Specimen
      id="buttons"
      title="Buttons"
      description="At most one default (primary) button per view; use outline for secondary actions and ghost for tertiary. Icon-only buttons always need an aria-label."
      code={`import { Button } from '@/components/ui/button'
import { Plus, Download, Settings2 } from 'lucide-react'

<Button><Plus /> Add session</Button>
<Button variant="outline"><Download /> Export CSV</Button>
<Button variant="destructive">Cancel registration</Button>
<Button size="icon-sm" variant="ghost" aria-label="Settings"><Settings2 /></Button>
<Button asChild><Link to="/organizer">Open</Link></Button>`}
    >
      <div>
        <Subhead>Variants</Subhead>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Default</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="link">Link</Button>
        </div>
      </div>
      <div>
        <Subhead>Sizes</Subhead>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="xs">xs</Button>
          <Button size="sm">sm (h-8)</Button>
          <Button>default (h-9)</Button>
          <Button size="lg">lg (h-10)</Button>
        </div>
      </div>
      <div>
        <Subhead>With icon</Subhead>
        <div className="flex flex-wrap items-center gap-3">
          <Button>
            <Plus />
            Add session
          </Button>
          <Button variant="outline">
            <Download />
            Export CSV
          </Button>
          <Button variant="outline" size="sm">
            Continue
            <ArrowRight />
          </Button>
          <Button variant="destructive" size="sm">
            <Trash2 />
            Delete
          </Button>
          <Button asChild variant="outline">
            <Link to="/prototype/design-system">As a router link</Link>
          </Button>
        </div>
      </div>
      <div>
        <Subhead>Icon-only (aria-label required)</Subhead>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="icon-xs" variant="outline" aria-label="Search">
            <Search />
          </Button>
          <Button size="icon-sm" variant="outline" aria-label="Search">
            <Search />
          </Button>
          <Button size="icon" variant="outline" aria-label="Settings">
            <Settings2 />
          </Button>
          <Button size="icon-lg" variant="outline" aria-label="Add">
            <Plus />
          </Button>
          <Button size="icon" aria-label="Add">
            <Plus />
          </Button>
        </div>
      </div>
      <div>
        <Subhead>Disabled</Subhead>
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled>Default</Button>
          <Button variant="outline" disabled>
            Outline
          </Button>
          <Button variant="secondary" disabled>
            Secondary
          </Button>
          <Button variant="destructive" disabled>
            Destructive
          </Button>
        </div>
      </div>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ form controls */

function Field({
  label,
  htmlFor,
  children,
  hint,
}: {
  label: string
  htmlFor: string
  children: ReactNode
  hint?: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function FormsSpecimen() {
  return (
    <Specimen
      id="forms"
      title="Form controls"
      description="Inputs and selects are h-9 with a card background. Pair every control with a Label (or aria-label). Show validation with aria-invalid plus a text message; never colour alone."
      code={`import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

<div className="space-y-1.5">
  <Label htmlFor="title">Title</Label>
  <Input id="title" placeholder="Session title" />
</div>
<Select defaultValue="all">
  <SelectTrigger className="w-56" aria-label="Filter by track"><SelectValue /></SelectTrigger>
  <SelectContent>
    <SelectItem value="all">All tracks</SelectItem>
  </SelectContent>
</Select>
<div className="flex items-center gap-2">
  <Switch id="remind" /><Label htmlFor="remind">Send reminders</Label>
</div>`}
    >
      <div className="grid gap-x-6 gap-y-5 rounded-xl border border-border bg-card p-5 shadow-card md:grid-cols-2">
        <Field label="Session title" htmlFor="ds-title">
          <Input id="ds-title" placeholder="Intro to Lakehouse Governance" />
        </Field>
        <Field label="Track" htmlFor="ds-track">
          <Select defaultValue="data-engineering">
            <SelectTrigger id="ds-track" className="w-full">
              <SelectValue placeholder="Choose a track" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="data-engineering">Data Engineering</SelectItem>
              <SelectItem value="analytics">Analytics</SelectItem>
              <SelectItem value="governance">Governance</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field
          label="Capacity (invalid)"
          htmlFor="ds-cap"
          hint={<span className="text-destructive">Enter a number between 1 and 500.</span>}
        >
          <Input id="ds-cap" defaultValue="0" aria-invalid="true" inputMode="numeric" className="tabular" />
        </Field>
        <Field label="Room (disabled)" htmlFor="ds-room">
          <Input id="ds-room" defaultValue="Ballroom A" disabled />
        </Field>
        <div className="md:col-span-2">
          <Field label="Abstract" htmlFor="ds-abstract" hint="Textarea grows with its content.">
            <Textarea id="ds-abstract" placeholder="What will attendees learn?" />
          </Field>
        </div>

        <div className="space-y-3">
          <Subhead>Switch</Subhead>
          <div className="flex items-center gap-2">
            <Switch id="ds-switch-a" defaultChecked />
            <Label htmlFor="ds-switch-a">Send reminders</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="ds-switch-b" size="sm" />
            <Label htmlFor="ds-switch-b">Reservation required (sm)</Label>
          </div>
        </div>
        <div className="space-y-3">
          <Subhead>Checkbox</Subhead>
          <div className="flex items-center gap-2">
            <Checkbox id="ds-check-a" defaultChecked />
            <Label htmlFor="ds-check-a">Include speakers</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="ds-check-b" />
            <Label htmlFor="ds-check-b">Include abstracts</Label>
          </div>
        </div>
        <div className="space-y-3 md:col-span-2">
          <Subhead>RadioGroup</Subhead>
          <RadioGroup defaultValue="talk" className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Session format">
            {['Talk', 'Workshop', 'Panel'].map((f) => (
              <div key={f} className="flex items-center gap-2">
                <RadioGroupItem value={f.toLowerCase()} id={`ds-radio-${f}`} />
                <Label htmlFor={`ds-radio-${f}`}>{f}</Label>
              </div>
            ))}
          </RadioGroup>
        </div>
      </div>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ tabs */

export function TabsSpecimen() {
  return (
    <Specimen
      id="tabs"
      title="Tabs"
      description={
        <>
          <code className="font-mono text-xs">default</code> is a segmented control for in-panel switches. Use{' '}
          <code className="font-mono text-xs">variant=&quot;line&quot;</code> for page-level tabs under a PageHeader.
        </>
      }
      code={`import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

<Tabs defaultValue="attendees" className="gap-5">
  <TabsList variant="line" aria-label="Registration sections"
    className="h-11 w-full justify-start gap-2 border-b border-border p-0 group-data-horizontal/tabs:h-11">
    <TabsTrigger value="attendees"
      className="h-11 flex-none rounded-none px-3 group-data-horizontal/tabs:after:bottom-[-1px] data-active:font-semibold">
      Attendees
    </TabsTrigger>
  </TabsList>
  <TabsContent value="attendees">…</TabsContent>
</Tabs>`}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-border bg-card p-5 shadow-card">
          <Subhead>Default (segmented)</Subhead>
          <Tabs defaultValue="day1">
            <TabsList aria-label="Day">
              <TabsTrigger value="day1">Day 1</TabsTrigger>
              <TabsTrigger value="day2">Day 2</TabsTrigger>
              <TabsTrigger value="day3">Day 3</TabsTrigger>
            </TabsList>
            <TabsContent value="day1" className="pt-2 text-muted-foreground">
              Tuesday sessions.
            </TabsContent>
            <TabsContent value="day2" className="pt-2 text-muted-foreground">
              Wednesday sessions.
            </TabsContent>
            <TabsContent value="day3" className="pt-2 text-muted-foreground">
              Thursday sessions.
            </TabsContent>
          </Tabs>
        </div>
        <div className="min-w-0 rounded-xl border border-border bg-card p-5 shadow-card">
          <Subhead>Line (page-level)</Subhead>
          <Tabs defaultValue="attendees" className="gap-4">
            <TabsList
              variant="line"
              aria-label="Registration sections"
              className="h-11 w-full justify-start gap-2 overflow-x-auto border-b border-border p-0 group-data-horizontal/tabs:h-11"
            >
              {['attendees', 'tickets', 'waitlist'].map((v) => (
                <TabsTrigger
                  key={v}
                  value={v}
                  className="h-11 flex-none rounded-none px-3 capitalize group-data-horizontal/tabs:after:bottom-[-1px] data-active:font-semibold"
                >
                  {v}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="attendees" className="text-muted-foreground">
              Attendee table goes here.
            </TabsContent>
            <TabsContent value="tickets" className="text-muted-foreground">
              Ticket types go here.
            </TabsContent>
            <TabsContent value="waitlist" className="text-muted-foreground">
              Waitlist goes here.
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ chips */

const CHIP_CLASS =
  'h-8 shrink-0 gap-1.5 rounded-full! border border-border px-3 text-[0.8125rem] font-medium text-[#3B4455] data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground'

const PORTAL_CHIP_CLASS =
  'h-11 rounded-full border border-border-strong bg-card px-4 text-[0.8125rem] font-medium text-foreground shadow-[0_1px_2px_rgb(16_24_40/0.04)] hover:bg-muted data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary-hover sm:h-9'

const DAY_CHIPS = [
  { key: 'all', label: 'All days', count: 24 },
  { key: 'tue', label: 'Tue 16 Mar', count: 8 },
  { key: 'wed', label: 'Wed 17 Mar', count: 10 },
  { key: 'thu', label: 'Thu 18 Mar', count: 6 },
]

export function ChipsSpecimen() {
  const [day, setDay] = useState('all')
  const [portalDay, setPortalDay] = useState('all')
  return (
    <Specimen
      id="chips"
      title="ToggleGroup chips"
      description='Single-select filter chips (days, tracks). Always type="single" and ignore the empty value so one chip stays on. The organizer chip is compact; the portal chip is 44 px tall on mobile.'
      code={`import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

<ToggleGroup type="single" value={day} onValueChange={(v) => v && setDay(v)} aria-label="Filter by day"
  className="scrollbar-none flex w-full justify-start gap-1.5 overflow-x-auto">
  <ToggleGroupItem value="all"
    className="h-8 shrink-0 gap-1.5 rounded-full! border border-border px-3 text-[0.8125rem] font-medium data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground">
    All days <span className="tabular text-xs text-muted-foreground">24</span>
  </ToggleGroupItem>
</ToggleGroup>`}
    >
      <div>
        <Subhead>Organizer chips</Subhead>
        <ToggleGroup
          type="single"
          value={day}
          onValueChange={(v) => v && setDay(v)}
          aria-label="Filter by day"
          className="scrollbar-none flex w-full justify-start gap-1.5 overflow-x-auto"
        >
          {DAY_CHIPS.map((d) => (
            <ToggleGroupItem key={d.key} value={d.key} className={CHIP_CLASS}>
              {d.label}
              <span className="tabular text-xs text-muted-foreground">{d.count}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div>
        <Subhead>Portal chips (selected = solid brand)</Subhead>
        <div className="-mx-5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <ToggleGroup
            type="single"
            value={portalDay}
            onValueChange={(v) => v && setPortalDay(v)}
            aria-label="Choose a day"
            spacing={2}
            className="w-max"
          >
            {DAY_CHIPS.map((d) => (
              <ToggleGroupItem key={d.key} value={d.key} className={PORTAL_CHIP_CLASS}>
                {d.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </div>
    </Specimen>
  )
}

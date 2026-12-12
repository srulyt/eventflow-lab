import { useState } from 'react'
import {
  Bell,
  CalendarClock,
  CircleDollarSign,
  Download,
  Inbox,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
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
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Slider } from '@/components/ui/slider'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  DescriptionList,
  InitialsAvatar,
  MeterBar,
  PageHeader,
  Panel,
  StatCard,
  StatusPill,
  TrackBadge,
  TrackDot,
  type PillTone,
} from '@/components/shared/Page'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { EventFlowWordmark } from '@/components/shared/EventFlowWordmark'
import { getTrackColor } from '@/lib/tracks'
import { formatCurrency, formatNumber } from '@/lib/format'
import { formatEventTimeRange } from '@/lib/time'
import { Specimen, Subhead } from './design-system-kit'

/* ------------------------------------------------------------------ badges & pills */

const PILL_TONES: PillTone[] = ['neutral', 'info', 'success', 'warning', 'danger']
const PILL_SAMPLES: Record<PillTone, string> = {
  neutral: 'Draft',
  info: 'Upcoming',
  success: 'Live',
  warning: 'Sold out',
  danger: 'Cancelled',
}

export function BadgesSpecimen() {
  return (
    <Specimen
      id="badges"
      title="Badge and StatusPill"
      description="StatusPill carries state (event phase, catalog status, ticket availability) in five tones and always includes text. Badge is a small generic label from shadcn; prefer StatusPill for anything status-like."
      code={`import { StatusPill } from '@/components/shared/Page'
import { Badge } from '@/components/ui/badge'

<StatusPill tone="success">Live</StatusPill>
<StatusPill tone="warning" dot={false}>Sold out</StatusPill>
<Badge variant="secondary">Beta</Badge>`}
    >
      <div>
        <Subhead>StatusPill tones</Subhead>
        <div className="flex flex-wrap items-center gap-3">
          {PILL_TONES.map((tone) => (
            <StatusPill key={tone} tone={tone}>
              {PILL_SAMPLES[tone]}
            </StatusPill>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {PILL_TONES.map((tone) => (
            <StatusPill key={tone} tone={tone} dot={false}>
              {tone} · no dot
            </StatusPill>
          ))}
        </div>
      </div>
      <div>
        <Subhead>Badge variants</Subhead>
        <div className="flex flex-wrap items-center gap-3">
          <Badge>Default</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="destructive">Destructive</Badge>
          <Badge variant="ghost">Ghost</Badge>
          <Badge variant="link">Link</Badge>
        </div>
      </div>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ track palette */

const SAMPLE_TRACKS = [
  'Data Engineering',
  'Analytics',
  'Governance',
  'Streaming',
  'Machine Learning',
  'Security',
  'Cost Control',
  'Leadership',
]

export function TracksSpecimen() {
  return (
    <Specimen
      id="tracks"
      title="TrackBadge and TrackDot"
      description="Track colours are assigned by position in event.tracks so a track keeps its colour on every screen. The chip itself stays gray; only the dot carries the colour. Violet is excluded from the palette."
      code={`import { TrackBadge, TrackDot } from '@/components/shared/Page'
import { getTrackColor } from '@/lib/tracks'

<TrackBadge track="Analytics" tracks={event.tracks} />
<TrackDot track="Analytics" tracks={event.tracks} />
const hex = getTrackColor('Analytics', event.tracks)`}
    >
      <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {SAMPLE_TRACKS.map((track) => (
          <li
            key={track}
            className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5 shadow-card"
          >
            <TrackBadge track={track} tracks={SAMPLE_TRACKS} />
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TrackDot track={track} tracks={SAMPLE_TRACKS} />
              <span className="tabular font-mono">{getTrackColor(track, SAMPLE_TRACKS)}</span>
            </span>
          </li>
        ))}
      </ul>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ stat cards + meters */

export function StatCardsSpecimen() {
  return (
    <Specimen
      id="stat-cards"
      title="StatCard"
      description="KPI tile for the summary row under a PageHeader. Numbers are tabular; progress adds a slim meter whose tone follows the card tone."
      code={`import { StatCard } from '@/components/shared/Page'
import { Users } from 'lucide-react'

<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
  <StatCard label="Registrations" icon={<Users />} value="1,284" progress={62} hint="62% of expected" />
  <StatCard label="Gross revenue" value="$128,400" hint="Across 4 ticket types" />
</div>`}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registrations vs expected"
          icon={<Users />}
          value={
            <>
              {formatNumber(1284)}
              <span className="ml-1.5 text-base font-medium text-muted-foreground">/ {formatNumber(2000)}</span>
            </>
          }
          progress={64}
          hint="64% of expected · 716 to go"
        />
        <StatCard
          label="Gross revenue"
          icon={<CircleDollarSign />}
          value={formatCurrency(12840000)}
          hint="Ticket and add-on sales across 4 ticket types"
        />
        <StatCard
          label="Workshop seats used"
          icon={<CalendarClock />}
          value="92%"
          progress={92}
          tone="warning"
          hint="Almost full"
        />
        <StatCard label="Check-ins" value="0" tone="success" progress={0} hint="Opens on the first event day" />
      </div>
    </Specimen>
  )
}

export function MetersSpecimen() {
  const rows: { tone: 'primary' | 'success' | 'warning' | 'danger' | 'muted'; value: number; label: string }[] = [
    { tone: 'primary', value: 64, label: 'primary' },
    { tone: 'success', value: 100, label: 'success' },
    { tone: 'warning', value: 88, label: 'warning' },
    { tone: 'danger', value: 35, label: 'danger' },
    { tone: 'muted', value: 20, label: 'muted' },
  ]
  return (
    <Specimen
      id="meters"
      title="MeterBar"
      description="Slim capacity and progress bar. Pair it with a visible number or label; role=meter is added for you."
      code={`import { MeterBar } from '@/components/shared/Page'

<MeterBar value={sold} max={quantity} tone={soldOut ? 'warning' : 'primary'} label="Early bird sold" />`}
    >
      <div className="max-w-xl space-y-4 rounded-xl border border-border bg-card p-5 shadow-card">
        {rows.map((r) => (
          <div key={r.tone} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">{r.label}</span>
              <span className="tabular text-muted-foreground">{r.value} / 100</span>
            </div>
            <MeterBar value={r.value} max={100} tone={r.tone} label={`${r.label} meter`} />
          </div>
        ))}
      </div>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ panel & page header */

export function PanelSpecimen() {
  return (
    <Specimen
      id="panel"
      title="Panel"
      description="Titled card used for every content block. Use bodyClassName=&quot;p-0&quot; when the body is a list or table that should touch the edges."
      code={`import { Panel } from '@/components/shared/Page'

<Panel title="Ticket breakdown" description="Sold vs quantity" actions={<Button variant="outline" size="sm">Export</Button>}
  footer="Updated 2 min ago">
  …content…
</Panel>
<Panel title="Recent registrations" bodyClassName="p-0">
  <ul className="divide-y divide-border/80">…</ul>
</Panel>`}
    >
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel
          title="Ticket breakdown"
          description="Sold vs quantity per ticket type"
          actions={
            <Button variant="outline" size="sm">
              <Download />
              Export
            </Button>
          }
          footer="Updated 2 min ago"
        >
          <ul className="space-y-4">
            {[
              { name: 'Early bird', sold: 200, qty: 200 },
              { name: 'General admission', sold: 640, qty: 1000 },
            ].map((t) => (
              <li key={t.name} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{t.name}</span>
                  <span className="tabular text-muted-foreground">
                    {t.sold} / {t.qty}
                  </span>
                </div>
                <MeterBar value={t.sold} max={t.qty} tone={t.sold >= t.qty ? 'warning' : 'primary'} label={`${t.name} sold`} />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Recent registrations" description="Edge-to-edge list body" bodyClassName="p-0">
          <ul className="divide-y divide-border/80">
            {['Maya Okafor', 'Jonas Lindqvist', 'Priya Raman'].map((name) => (
              <li key={name} className="flex items-center gap-3 px-5 py-3">
                <InitialsAvatar name={name} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{name}</div>
                  <div className="truncate text-xs text-muted-foreground">Analyst · Northwind Labs</div>
                </div>
                <div className="tabular text-sm font-medium">{formatCurrency(49900)}</div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </Specimen>
  )
}

export function PageHeaderSpecimen() {
  return (
    <Specimen
      id="page-header"
      title="PageHeader"
      description="Every organizer and portal page opens with this: eyebrow (event name), title, optional adornment pill, one-sentence description, and actions on the right with at most one default button."
      code={`import { PageHeader, StatusPill } from '@/components/shared/Page'

<PageHeader
  eyebrow={event.name}
  title="Sessions"
  titleAdornment={<StatusPill tone="success">Published</StatusPill>}
  description="Build the program and publish it to attendees."
  actions={<><Button variant="outline">Export CSV</Button><Button><Plus /> Add session</Button></>}
/>`}
    >
      <PageHeader
        className="mb-0"
        eyebrow="DataOps Summit 2027"
        title="Sessions"
        titleAdornment={<StatusPill tone="success">Published</StatusPill>}
        description="Build the program, set rooms and capacity, then publish the catalog to attendees."
        actions={
          <>
            <Button variant="outline">
              <Download />
              Export CSV
            </Button>
            <Button>
              <Plus />
              Add session
            </Button>
          </>
        }
      />
    </Specimen>
  )
}

/* ------------------------------------------------------------------ table in card */

interface SampleSession {
  id: string
  title: string
  track: string
  room: string
  startIso: string
  endIso: string
  status: { tone: PillTone; label: string }
  capacity: number
  interest: number
}

const TZ = 'America/Chicago'
const SAMPLE_SESSIONS: SampleSession[] = [
  ['Opening keynote: the data-sharing decade', 'Leadership', 'Ballroom A', '14:00', '14:45', 'success', 'Published', 600, 512],
  ['Incremental pipelines without tears', 'Data Engineering', 'Room 201', '15:00', '15:45', 'success', 'Published', 120, 104],
  ['Metric stores in practice', 'Analytics', 'Room 202', '15:00', '15:45', 'success', 'Published', 90, 71],
  ['Streaming joins, explained', 'Streaming', 'Room 203', '16:00', '16:45', 'warning', 'Almost full', 60, 58],
  ['Access reviews at scale', 'Governance', 'Room 204', '16:00', '16:45', 'success', 'Published', 80, 39],
  ['Workshop: cost guardrails', 'Cost Control', 'Lab 1', '17:00', '18:30', 'neutral', 'Draft', 40, 22],
  ['Panel: leading data teams', 'Leadership', 'Ballroom B', '17:00', '17:45', 'info', 'Scheduled', 300, 188],
  ['Feature stores revisited', 'Machine Learning', 'Room 205', '18:00', '18:45', 'success', 'Published', 70, 44],
].map(([title, track, room, start, end, tone, label, capacity, interest], i) => ({
  id: `ds-s${i}`,
  title: title as string,
  track: track as string,
  room: room as string,
  startIso: `2027-03-16T${start}:00.000Z`,
  endIso: `2027-03-16T${end}:00.000Z`,
  status: { tone: tone as PillTone, label: label as string },
  capacity: capacity as number,
  interest: interest as number,
}))

export function TableSpecimen() {
  return (
    <Specimen
      id="table"
      title="Table inside a card"
      description="Tables live in a rounded card with a sticky, opaque header, right-aligned tabular numbers, clickable rows and a footer with an aria-live result count. Cap the height on the container so the header sticks."
      code={`import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

<section className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
  <Table containerClassName="max-h-72 overflow-auto scrollbar-thin" aria-label="Sessions">
    <TableHeader className="sticky top-0 z-10 shadow-[0_1px_0_0_var(--border)]">
      <TableRow className="hover:bg-transparent">
        <TableHead>Session</TableHead>
        <TableHead className="text-right">Capacity</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow className="cursor-pointer" onClick={() => openEditSheet(row)}>
        <TableCell className="py-3 font-medium">{row.title}</TableCell>
        <TableCell className="tabular py-3 text-right">{formatNumber(row.capacity)}</TableCell>
      </TableRow>
    </TableBody>
  </Table>
  <div className="border-t border-border/80 bg-muted/40 px-4 py-3 text-xs text-muted-foreground" aria-live="polite">8 sessions</div>
</section>`}
    >
      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <Table containerClassName="max-h-72 overflow-auto scrollbar-thin" aria-label="Sample sessions">
          <TableHeader className="sticky top-0 z-10 shadow-[0_1px_0_0_var(--border)]">
            <TableRow className="hover:bg-transparent">
              <TableHead>Session</TableHead>
              <TableHead>Track</TableHead>
              <TableHead>Time (CT)</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Capacity</TableHead>
              <TableHead className="text-right">Interest</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SAMPLE_SESSIONS.map((s) => (
              <TableRow key={s.id} className="cursor-pointer">
                <TableCell className="py-3 font-medium text-foreground">{s.title}</TableCell>
                <TableCell className="py-3">
                  <TrackBadge track={s.track} tracks={SAMPLE_TRACKS} />
                </TableCell>
                <TableCell className="tabular py-3 text-muted-foreground">
                  {formatEventTimeRange(s.startIso, s.endIso, TZ)}
                </TableCell>
                <TableCell className="py-3">
                  <StatusPill tone={s.status.tone}>{s.status.label}</StatusPill>
                </TableCell>
                <TableCell className="tabular py-3 text-right">{formatNumber(s.capacity)}</TableCell>
                <TableCell className="tabular py-3 text-right font-medium">{formatNumber(s.interest)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div
          className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/80 bg-muted/40 px-4 py-3 text-xs text-muted-foreground"
          aria-live="polite"
        >
          <span className="tabular">
            <span className="font-semibold text-foreground">{SAMPLE_SESSIONS.length}</span> sessions
          </span>
          <span>Interest = attendees who starred the session.</span>
        </div>
      </section>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ description list + avatars */

export function DescriptionListSpecimen() {
  return (
    <Specimen
      id="description-list"
      title="DescriptionList"
      description="Label and value pairs for drawers and detail panels. Values are right-aligned; wrap numbers in .tabular."
      code={`import { DescriptionList, StatusPill } from '@/components/shared/Page'

<DescriptionList items={[
  { label: 'Venue', value: 'Riverside Convention Center' },
  { label: 'Capacity', value: <span className="tabular">600</span> },
  { label: 'Status', value: <StatusPill tone="success">Published</StatusPill> },
]} />`}
    >
      <Panel title="Session details" className="max-w-xl">
        <DescriptionList
          items={[
            { label: 'Venue', value: 'Riverside Convention Center' },
            { label: 'Room', value: 'Ballroom A' },
            { label: 'Time zone', value: 'America/Chicago (CT)' },
            { label: 'Capacity', value: <span className="tabular">600</span> },
            { label: 'Status', value: <StatusPill tone="success">Published</StatusPill> },
          ]}
        />
      </Panel>
    </Specimen>
  )
}

export function AvatarsSpecimen() {
  return (
    <Specimen
      id="avatars"
      title="InitialsAvatar and wordmark"
      description="InitialsAvatar renders decorative initials (aria-hidden), so always show the name next to it. The wordmark is the only place the brand blue is hard-coded."
      code={`import { InitialsAvatar } from '@/components/shared/Page'
import { EventFlowWordmark } from '@/components/shared/EventFlowWordmark'

<InitialsAvatar name="Maya Okafor" size="lg" />
<EventFlowWordmark className="text-xl" />`}
    >
      <div className="flex flex-wrap items-center gap-8 rounded-xl border border-border bg-card p-5 shadow-card">
        {(['sm', 'md', 'lg'] as const).map((size) => (
          <div key={size} className="flex items-center gap-3">
            <InitialsAvatar name="Maya Okafor" size={size} />
            <div className="text-sm">
              <div className="font-medium">Maya Okafor</div>
              <div className="text-xs text-muted-foreground">size=&quot;{size}&quot;</div>
            </div>
          </div>
        ))}
        <EventFlowWordmark className="text-xl" />
      </div>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ states */

export function StatesSpecimen() {
  return (
    <Specimen
      id="states"
      title="Loading, empty and error states"
      description="Every data view renders all three. Use LoadingState while a query is loading, EmptyState when there is no data (with a next step), and ErrorState with a retry."
      code={`import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'

if (isLoading) return <LoadingState rows={6} label="Loading sessions" />
if (isError) return <ErrorState message={error.message} onRetry={() => void refetch()} />
if (data.length === 0) return <EmptyState title="No sessions yet" description="Add your first session." action={<Button size="sm">Add session</Button>} />`}
    >
      <div>
        <Subhead>LoadingState</Subhead>
        <LoadingState rows={3} label="Loading sample table" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <Subhead>EmptyState</Subhead>
          <EmptyState
            icon={<Inbox />}
            title="No sessions in this event yet"
            description="Add your first session or import a draft schedule CSV to build the catalog."
            action={
              <Button size="sm">
                <Plus />
                Add session
              </Button>
            }
          />
        </div>
        <div>
          <Subhead>ErrorState</Subhead>
          <ErrorState
            title="Unable to load sessions"
            message="The mock API did not respond. Check your connection and try again."
            onRetry={() => toast.info('Retry clicked (demo only)')}
          />
        </div>
      </div>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ overlays */

export function OverlaysSpecimen() {
  return (
    <Specimen
      id="overlays"
      title="Sheet and Dialog"
      description="Use a Sheet (right side) for create and edit forms with a sticky footer. Use a Dialog for short confirmations, especially destructive or attendee-visible actions."
      code={`import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

<Sheet open={open} onOpenChange={setOpen}>
  <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-xl">
    <SheetHeader className="border-b border-border px-6 py-5">
      <SheetTitle className="text-lg">Add session</SheetTitle>
      <SheetDescription>Add a new session to the catalog.</SheetDescription>
    </SheetHeader>
    <form className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-7 overflow-y-auto px-6 py-5 scrollbar-thin">…fields…</div>
      <SheetFooter className="flex-row justify-end gap-2 border-t border-border bg-card px-6 py-4">
        <Button type="button" variant="outline">Cancel</Button><Button type="submit">Create session</Button>
      </SheetFooter>
    </form>
  </SheetContent>
</Sheet>

<Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
  <DialogContent>
    <DialogHeader><DialogTitle>Cancel this registration?</DialogTitle>
      <DialogDescription>The attendee is emailed and refunded.</DialogDescription></DialogHeader>
    <DialogFooter>
      <DialogClose asChild><Button variant="outline">Keep registration</Button></DialogClose>
      <Button variant="destructive" onClick={confirm}>Cancel registration</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Sheet>
          <SheetTrigger asChild>
            <Button>
              <Plus />
              Open sheet (create/edit)
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-xl">
            <SheetHeader className="border-b border-border px-6 py-5">
              <SheetTitle className="text-lg">Add session</SheetTitle>
              <SheetDescription>Add a new session to the event catalog.</SheetDescription>
            </SheetHeader>
            <form
              className="flex min-h-0 flex-1 flex-col"
              onSubmit={(e) => {
                e.preventDefault()
                toast.success('Session created (demo only)')
              }}
            >
              <div className="scrollbar-thin flex-1 space-y-7 overflow-y-auto px-6 py-5">
                <fieldset className="space-y-3">
                  <legend className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Details
                  </legend>
                  <div className="space-y-1.5">
                    <Label htmlFor="ds-sheet-title">Title</Label>
                    <Input id="ds-sheet-title" placeholder="Intro to Lakehouse Governance" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ds-sheet-abstract">Abstract</Label>
                    <Textarea id="ds-sheet-abstract" placeholder="What will attendees learn?" />
                  </div>
                </fieldset>
                <fieldset className="space-y-3">
                  <legend className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Notifications
                  </legend>
                  <div className="flex items-center gap-2">
                    <Checkbox id="ds-sheet-notify" defaultChecked />
                    <Label htmlFor="ds-sheet-notify">Notify attendees who starred this session</Label>
                  </div>
                </fieldset>
              </div>
              <SheetFooter className="flex-row justify-end gap-2 border-t border-border bg-card px-6 py-4">
                <Button type="button" variant="outline" onClick={() => toast.info('Cancelled (demo only)')}>
                  Cancel
                </Button>
                <Button type="submit">Create session</Button>
              </SheetFooter>
            </form>
          </SheetContent>
        </Sheet>

        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline">
              <Trash2 />
              Open confirm dialog
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cancel this registration?</DialogTitle>
              <DialogDescription>
                Maya Okafor will be emailed and refunded $499. This cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Keep registration</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="destructive" onClick={() => toast.success('Registration cancelled (demo only)')}>
                  Cancel registration
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ tooltip + dropdown */

export function MenusSpecimen() {
  const [showTrack, setShowTrack] = useState(true)
  const [showRoom, setShowRoom] = useState(false)
  return (
    <Specimen
      id="menus"
      title="Tooltip and DropdownMenu"
      description="Tooltips label icon-only controls and never hold essential info (TooltipProvider is mounted in App). DropdownMenu holds row actions; destructive items go last, after a separator. Set a width on the content, since it defaults to the trigger width."
      code={`import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

<Tooltip>
  <TooltipTrigger asChild><Button size="icon-sm" variant="ghost" aria-label="Notify"><Bell /></Button></TooltipTrigger>
  <TooltipContent>Notify attendees</TooltipContent>
</Tooltip>

<DropdownMenu>
  <DropdownMenuTrigger asChild><Button size="icon-sm" variant="ghost" aria-label="Row actions"><MoreHorizontal /></Button></DropdownMenuTrigger>
  <DropdownMenuContent align="end" className="w-48">
    <DropdownMenuItem><Pencil /> Edit</DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem variant="destructive"><Trash2 /> Delete</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>`}
    >
      <div className="flex flex-wrap items-center gap-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button size="icon" variant="outline" aria-label="Notify attendees">
              <Bell />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Notify attendees</TooltipContent>
        </Tooltip>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="outline" aria-label="Row actions">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel>Session actions</DropdownMenuLabel>
            <DropdownMenuItem>
              <Pencil />
              Edit
              <DropdownMenuShortcut>E</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Download />
              Export attendees
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={showTrack} onCheckedChange={setShowTrack}>
              Show track
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={showRoom} onCheckedChange={setShowRoom}>
              Show room
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">
              <Trash2 />
              Delete session
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </Specimen>
  )
}

/* ------------------------------------------------------------------ more primitives */

export function MorePrimitivesSpecimen() {
  const [slider, setSlider] = useState([40])
  return (
    <Specimen
      id="more"
      title="More shadcn primitives"
      description="Alert, Card, Progress, Slider, Avatar, Popover, Separator, Skeleton and toasts. Prefer Panel over Card for page content and MeterBar over Progress for capacity; these are here for completeness."
      code={`import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { toast } from 'sonner'

<Alert><AlertTitle>Heads up</AlertTitle><AlertDescription>Changes notify starred attendees.</AlertDescription></Alert>
toast.success('Session created')   // Toaster is mounted in App`}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <Alert>
            <Bell />
            <AlertTitle>Heads up</AlertTitle>
            <AlertDescription>Changing time or room notifies attendees who starred this session.</AlertDescription>
          </Alert>
          <Alert variant="destructive">
            <Trash2 />
            <AlertTitle>Cannot delete</AlertTitle>
            <AlertDescription>This session has 104 reservations.</AlertDescription>
          </Alert>
          <Card size="sm">
            <CardHeader>
              <CardTitle>Card</CardTitle>
              <CardDescription>shadcn Card with header and content.</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">Prefer Panel for page content.</CardContent>
          </Card>
        </div>
        <div className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="space-y-2">
            <Label htmlFor="ds-progress">Progress (64%)</Label>
            <Progress id="ds-progress" value={64} aria-label="Import progress" />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <Label htmlFor="ds-slider">Slider</Label>
              <span className="tabular text-muted-foreground">{slider[0]}</span>
            </div>
            <Slider id="ds-slider" value={slider} onValueChange={setSlider} max={100} step={5} aria-label="Capacity" />
          </div>
          <Separator />
          <div className="flex flex-wrap items-center gap-4">
            <AvatarGroup>
              {['MO', 'JL', 'PR'].map((i) => (
                <Avatar key={i}>
                  <AvatarFallback className="text-xs">{i}</AvatarFallback>
                </Avatar>
              ))}
              <AvatarGroupCount>+4</AvatarGroupCount>
            </AvatarGroup>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  Popover
                </Button>
              </PopoverTrigger>
              <PopoverContent>
                <PopoverHeader>
                  <PopoverTitle>Interest count</PopoverTitle>
                  <PopoverDescription>Attendees who starred this session.</PopoverDescription>
                </PopoverHeader>
              </PopoverContent>
            </Popover>
            <Button variant="outline" size="sm" onClick={() => toast.success('Session created (demo only)')}>
              Show toast
            </Button>
          </div>
          <div className="flex items-center gap-3" aria-hidden="true">
            <Skeleton className="size-9 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        </div>
      </div>
    </Specimen>
  )
}

#!/usr/bin/env node
/**
 * Scaffold a feature-flagged idea that works inside the EventFlow prototype.
 *
 *   npm run new-idea -- <idea-id> --title "Sponsor lead capture" --shell organizer [--group "Event day"] [--nav "Leads"]
 *
 * --shell organizer   New page in the Organizer dashboard (/organizer/:eventId/<idea-id>) + sidebar entry
 * --shell portal      New page in the Attendee Portal (/portal/:eventId/<idea-id>) + nav tab
 * --shell standalone  Full-page screen at /ideas/<idea-id> (no product shell)
 * --shell inline      No new page: a flag-gated component you place inside an existing screen
 *
 * The idea is auto-discovered (no registry edits). See docs/IDEAS.md.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SHELLS = ['organizer', 'portal', 'standalone', 'inline']
const GROUPS = ['Plan', 'Event day', 'Insights', 'Setup']
const USAGE =
  'Usage: npm run new-idea -- <idea-id> --title "Idea title" --shell organizer|portal|standalone|inline [--group "Event day"] [--nav "Short nav label"]'

function fail(message) {
  console.error(`\n✖ ${message}\n\n${USAGE}\n`)
  process.exit(1)
}

const args = process.argv.slice(2)
const options = {}
const positional = []
for (let i = 0; i < args.length; i += 1) {
  if (args[i].startsWith('--')) {
    options[args[i].slice(2)] = args[i + 1]
    i += 1
  } else {
    positional.push(args[i])
  }
}

const id = positional[0]
if (!id) fail('Missing <idea-id>.')
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) fail(`"${id}" must be kebab-case, e.g. sponsor-lead-capture.`)
const shell = options.shell ?? 'organizer'
if (!SHELLS.includes(shell)) fail(`--shell must be one of: ${SHELLS.join(', ')}.`)
const group = options.group ?? 'Plan'
if (!GROUPS.includes(group)) fail(`--group must be one of: ${GROUPS.join(', ')}.`)
const title = options.title ?? id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')
const navLabel = options.nav ?? (title.length > 22 ? title.split(' ').slice(0, 2).join(' ') : title)

const dir = join(root, 'src', 'ideas', id)
if (existsSync(dir)) fail(`src/ideas/${id}/ already exists.`)

const pascal = id
  .split('-')
  .map((w) => w[0].toUpperCase() + w.slice(1))
  .join('')
  .replace(/^(\d)/, 'Idea$1')
/** Escape for a single-quoted TS string. */
const q = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
/** Escape for JSX text / attribute content. */
const jsx = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/[{}<>]/g, '')

const routeUrl =
  shell === 'organizer'
    ? `/organizer/evt-dataops-2027/${id}`
    : shell === 'portal'
      ? `/portal/evt-dataops-2027/${id}`
      : shell === 'standalone'
        ? `/ideas/${id}`
        : '/organizer/evt-dataops-2027/overview'
const persona = shell === 'portal' ? 'attendee' : 'organizer-enterprise'
const surfaceLabel =
  shell === 'organizer'
    ? `Organizer › ${group} › ${navLabel}`
    : shell === 'portal'
      ? `Attendee Portal › ${navLabel}`
      : shell === 'standalone'
        ? title
        : 'TODO: the existing screen this idea changes'

const files = {}

// ---------- idea.ts ----------
const imports = []
if (shell !== 'inline') imports.push("import { lazy } from 'react'")
if (shell === 'organizer' || shell === 'portal') imports.push("import { Lightbulb } from 'lucide-react'")
imports.push("import { defineIdea } from '@/ideas/define'")

const nav =
  shell === 'organizer'
    ? `\n      nav: { label: '${q(navLabel)}', icon: Lightbulb, group: '${group}' },`
    : shell === 'portal'
      ? `\n      nav: { label: '${q(navLabel)}', icon: Lightbulb },`
      : ''
const routeBlock =
  shell === 'inline'
    ? ''
    : `
  routes: [
    {
      shell: '${shell}',
      path: '${shell === 'standalone' ? `/ideas/${id}` : id}',
      component: lazy(() => import('./${pascal}Page')),${nav}
    },
  ],`

files['idea.ts'] = `${imports.join('\n')}

/**
 * ${title}. Auto-discovered; off by default (December 2026 baseline).
 * Replace every TODO with the business concept. Guide: docs/IDEAS.md
 */
export default defineIdea({
  id: '${id}',
  title: '${q(title)}',
  owner: 'TODO: your name or team',
  status: 'Concept',
  problem: 'TODO: Who struggles today, with what, and what does it cost them?',
  hypothesis: 'TODO: If we ..., then ... will ..., measured by ...',
  evidence: 'TODO: Interviews, tickets or data that suggest this matters (fictional is fine).',
  feedbackTags: ['${id}'],
  // For A/B ideas add: variants: [{ value: 'variant-a', label: 'Variant A', description: '...' }],
  surfaces: [{ label: '${q(surfaceLabel)}', route: '${routeUrl}', persona: '${persona}' }],${routeBlock}
})
`

// ---------- README.md ----------
files['README.md'] = `# Idea: ${title} (\`${id}\`)

- **Owner:** TODO
- **Status:** Concept
- **Flag:** \`${id}\` (off by default and not part of December 2026 EventFlow)
- **Variants:** on / off

## Problem
TODO: Who struggles today, with what, and what does it cost them?

## Hypothesis
TODO: If we ..., then ... will ..., measured by ...

## Evidence
- TODO: Interviews, tickets or data (fictional is fine).

## Where to see it
| Persona | Screen | Route |
|---|---|---|
| ${persona === 'attendee' ? 'Priyanka (Attendee)' : 'Nina (Organizer)'} | ${surfaceLabel} | \`${routeUrl}\` |

Turn it on with the Demo Panel (⇧D), on \`/prototype/ideas\`, or with \`?flags=${id}\`.

## Feedback Tags
\`${id}\`
`

if (shell !== 'inline') {
  files['types.ts'] = `/** Types shared by this idea's UI, hooks, seed and mock handlers. */
export const IDEA_ID = '${id}'

/** TODO: rename and reshape for your concept. */
export interface ${pascal}Item {
  id: string
  eventId: string
  name: string
  owner: string
  status: 'Open' | 'Done'
  /** UTC ISO, from the demo clock */
  createdAt: string
}

export interface Create${pascal}ItemInput {
  name: string
  owner: string
}
`

  files['seed.ts'] = `import type { MockDatabase } from '@/mocks/db/schema'
import { ideaTable } from '@/mocks/db/idea-store'
import { IDEA_ID, type ${pascal}Item } from './types'

/** Fictional, deterministic seed data. Runs on every reset and scenario load. */
export function seed(db: MockDatabase): void {
  const items = ideaTable<${pascal}Item>(db, IDEA_ID, 'items')
  const rows: [name: string, owner: string, status: ${pascal}Item['status']][] = [
    ['TODO: first example record', 'Jess Tan', 'Open'],
    ['TODO: second example record', 'Omar Haddad', 'Open'],
    ['TODO: third example record', 'Nina Petrova', 'Done'],
  ]
  rows.forEach(([name, owner, status], index) => {
    const id = \`item-\${index + 1}\`
    items[id] = { id, eventId: 'evt-dataops-2027', name, owner, status, createdAt: '2027-03-01T15:00:00.000Z' }
  })
}
`

  files['handlers.ts'] = `import { http, HttpResponse } from 'msw'
import { ideaApi, ideaError, ideaTable, nextIdeaId, openIdeaDb } from '@/mocks/ideas-kit'
import { IDEA_ID, type Create${pascal}ItemInput, type ${pascal}Item } from './types'

/** Mock API under /api/v2/ideas/${id}/. Persisted in db.ideas['${id}'] and reset with the demo. */
export const handlers = [
  http.get(ideaApi(IDEA_ID, '/events/:eventId/items'), async ({ params }) => {
    const ctx = await openIdeaDb()
    if (ctx.err) return ctx.err
    const items = Object.values(ideaTable<${pascal}Item>(ctx.db, IDEA_ID, 'items'))
      .filter((item) => item.eventId === params.eventId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    return HttpResponse.json(items)
  }),

  http.post(ideaApi(IDEA_ID, '/events/:eventId/items'), async ({ params, request }) => {
    const ctx = await openIdeaDb()
    if (ctx.err) return ctx.err
    const body = (await request.json()) as Partial<Create${pascal}ItemInput>
    if (!body.name?.trim()) return ideaError(422, 'invalid_item', 'Name is required.')
    const items = ideaTable<${pascal}Item>(ctx.db, IDEA_ID, 'items')
    const item: ${pascal}Item = {
      id: nextIdeaId('item', items),
      eventId: String(params.eventId),
      name: body.name.trim(),
      owner: body.owner?.trim() || 'Unassigned',
      status: 'Open',
      createdAt: ctx.nowIso,
    }
    items[item.id] = item
    await ctx.save()
    return HttpResponse.json(item, { status: 201 })
  }),

  http.patch(ideaApi(IDEA_ID, '/items/:itemId'), async ({ params, request }) => {
    const ctx = await openIdeaDb()
    if (ctx.err) return ctx.err
    const item = ideaTable<${pascal}Item>(ctx.db, IDEA_ID, 'items')[String(params.itemId)]
    if (!item) return ideaError(404, 'not_found', 'Item not found.')
    const patch = (await request.json()) as Partial<Pick<${pascal}Item, 'status'>>
    if (patch.status) item.status = patch.status
    await ctx.save()
    return HttpResponse.json(item)
  }),
]
`

  files['api.ts'] = `import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/api/client'
import { IDEA_ID, type Create${pascal}ItemInput, type ${pascal}Item } from './types'

/** Typed hooks for this idea's mock API. Components use these, never src/mocks. */
const itemsKey = (eventId: string | undefined) => ['ideas', IDEA_ID, 'items', eventId] as const

export function use${pascal}Items(eventId: string | undefined) {
  return useQuery({
    queryKey: itemsKey(eventId),
    queryFn: () => apiFetch<${pascal}Item[]>(\`/ideas/\${IDEA_ID}/events/\${eventId}/items\`),
    enabled: Boolean(eventId),
  })
}

export function useCreate${pascal}Item(eventId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: Create${pascal}ItemInput) =>
      apiFetch<${pascal}Item>(\`/ideas/\${IDEA_ID}/events/\${eventId}/items\`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: itemsKey(eventId) }),
  })
}

export function useUpdate${pascal}Item(eventId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: ${pascal}Item['status'] }) =>
      apiFetch<${pascal}Item>(\`/ideas/\${IDEA_ID}/items/\${itemId}\`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: itemsKey(eventId) }),
  })
}
`

  const where = shell === 'organizer' ? 'Organizer dashboard' : shell === 'portal' ? 'Attendee Portal' : 'standalone'
  files[`${pascal}Page.tsx`] = `import { useState } from 'react'
${shell === 'standalone' ? '' : "import { useParams } from 'react-router-dom'\n"}import { CheckCircle2, Lightbulb, ListTodo, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { PageHeader, Panel, StatCard, StatusPill } from '@/components/shared/Page'
import { useEventDetail } from '@/api/hooks'
import { useCreate${pascal}Item, use${pascal}Items, useUpdate${pascal}Item } from './api'

/**
 * ${title} (${where} screen).
 * Built only from the design system (docs/DESIGN.md, docs/COMPONENTS.md, /prototype/design-system).
 * Replace the TODO copy and the example "items" with your concept; keep loading, empty and error states.
 */
export default function ${pascal}Page() {
${shell === 'standalone' ? "  const eventId = 'evt-dataops-2027'" : '  const { eventId } = useParams<{ eventId: string }>()'}
  const { data: eventData } = useEventDetail(eventId)
  const { data: items, isLoading, isError, error, refetch } = use${pascal}Items(eventId)
  const updateItem = useUpdate${pascal}Item(eventId)
  const [dialogOpen, setDialogOpen] = useState(false)

  const done = (items ?? []).filter((item) => item.status === 'Done').length

  return (
    <div>
      <PageHeader
        eyebrow={eventData?.event.name}
        title="${jsx(title)}"
        description="TODO: One sentence that tells the user what this screen helps them do."
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus />
            Add item
          </Button>
        }
      />

      {isLoading ? (
        <LoadingState rows={4} label="Loading ${jsx(title)}" />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => void refetch()} />
      ) : !items || items.length === 0 ? (
        <EmptyState
          icon={<Lightbulb />}
          title="Nothing here yet"
          description="TODO: Explain what will appear here and how to add the first one."
          action={
            <Button size="sm" onClick={() => setDialogOpen(true)}>
              <Plus />
              Add item
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard label="Items" icon={<ListTodo />} value={items.length} />
            <StatCard
              label="Done"
              icon={<CheckCircle2 />}
              value={done}
              progress={Math.round((done / items.length) * 100)}
            />
          </div>
          <Panel title="Items" description="TODO: describe this list" bodyClassName="p-0">
            <ul className="divide-y divide-border/80">
              {items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-foreground">{item.name}</div>
                    <div className="text-sm text-muted-foreground">{item.owner}</div>
                  </div>
                  <StatusPill tone={item.status === 'Done' ? 'success' : 'info'}>{item.status}</StatusPill>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={updateItem.isPending}
                    onClick={() =>
                      updateItem.mutate({ itemId: item.id, status: item.status === 'Done' ? 'Open' : 'Done' })
                    }
                  >
                    {item.status === 'Done' ? 'Reopen' : 'Mark done'}
                  </Button>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}

      <AddItemDialog open={dialogOpen} onOpenChange={setDialogOpen} eventId={eventId} />
    </div>
  )
}

function AddItemDialog({
  open,
  onOpenChange,
  eventId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: string | undefined
}) {
  const createItem = useCreate${pascal}Item(eventId)
  const [name, setName] = useState('')
  const [owner, setOwner] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createItem.mutateAsync({ name, owner })
      toast.success('Item added')
      setName('')
      setOwner('')
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add item')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add item</DialogTitle>
            <DialogDescription>TODO: say what adding an item does.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="${id}-name">Name</Label>
            <Input id="${id}-name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="${id}-owner">Owner</Label>
            <Input id="${id}-owner" value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Jess Tan" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createItem.isPending}>
              Add item
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
`

  files[`${id}.test.tsx`] = `import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { renderRoute, setFlags, setupMockApi } from '@/test/utils'

setupMockApi()

describe('${id} idea', () => {
  it('stays out of the December 2026 baseline (flag off)', async () => {
    renderRoute('${routeUrl}')
    expect(await screen.findByText(/is switched off/i, {}, { timeout: 8000 })).toBeInTheDocument()
  }, 15000)

  it('renders its screen with seeded data when the flag is on', async () => {
    setFlags({ '${id}': true })
    renderRoute('${routeUrl}')
    expect(await screen.findByRole('heading', { name: '${q(title)}' }, { timeout: 8000 })).toBeInTheDocument()
    expect(await screen.findByText('TODO: first example record')).toBeInTheDocument()
  }, 15000)
})
`
} else {
  files[`${pascal}.tsx`] = `import { Lightbulb } from 'lucide-react'
import { useIdeaFlag } from '@/ideas/useIdeaFlag'

/**
 * Inline idea component. Render it inside the existing screen it changes, for example in
 * src/features/portal/PortalAgendaPage.tsx: <${pascal} />
 * It renders nothing while the flag is off, so the December 2026 baseline is unchanged.
 */
export function ${pascal}() {
  const { enabled } = useIdeaFlag('${id}')
  if (!enabled) return null
  return (
    <div className="flex gap-3 rounded-xl border border-[#C9D9FB] bg-info-soft/70 p-4 text-sm">
      <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
      <p className="text-foreground">TODO: ${jsx(title)}</p>
    </div>
  )
}
`
  files[`${id}.test.tsx`] = `import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { setFlags, setupMockApi } from '@/test/utils'
import { ${pascal} } from './${pascal}'

setupMockApi()

describe('${id} idea', () => {
  it('renders nothing in the December 2026 baseline (flag off)', () => {
    const { container } = render(<${pascal} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders when the flag is on', () => {
    setFlags({ '${id}': true })
    render(<${pascal} />)
    expect(screen.getByText(/TODO/)).toBeInTheDocument()
  })
})
`
}

mkdirSync(dir, { recursive: true })
for (const [name, content] of Object.entries(files)) {
  writeFileSync(join(dir, name), content)
}

const preview =
  shell === 'inline'
    ? `place <${pascal} /> in the screen it changes, then open that screen with ?flags=${id}`
    : `open http://localhost:5173/?flags=${id}#${routeUrl}`
console.log(`\n✔ Created src/ideas/${id}/ (${shell} idea, flag "${id}", off by default)\n`)
for (const name of Object.keys(files)) console.log(`  • src/ideas/${id}/${name}`)
console.log(`
Next steps
  1. Replace every TODO in src/ideas/${id}/ with your business concept.
  2. ${shell === 'inline' ? `Render <${pascal} /> in the existing screen it changes.` : 'Rewrite the example "items" (types.ts, seed.ts, handlers.ts, api.ts, page) for your domain.'}
     Closest examples: src/ideas/sponsor-lead-capture (list → detail, export, time-based data),
     src/ideas/volunteer-shifts (forms, sign-ups), src/ideas/agenda-overlap-warning (inline A/B).
  3. npm run dev, then ${preview}
     (add &scenario=event-day if your data depends on the demo clock)
  4. npm run check
Guide: docs/IDEAS.md · Design system: docs/DESIGN.md, docs/COMPONENTS.md, /prototype/design-system
`)

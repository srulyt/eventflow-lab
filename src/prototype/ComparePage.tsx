import { useState } from 'react'
import { Columns2 } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { usePrototypeStore } from './store'
import { FLAG_REGISTRY } from './flags'
import { IDEAS_REGISTRY } from '@/ideas'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { ToolkitPage, ToolkitHeader, ToolkitCard } from './ToolkitLayout'

const COMPARE_ROUTES = [
  ...new Map(IDEAS_REGISTRY.flatMap((idea) => idea.surfaces).map((surface) => [surface.route, surface])).values(),
  { label: 'Attendee Portal › Sessions (DataOps 2027)', route: '/portal/evt-dataops-2027/sessions', persona: 'attendee' },
  { label: 'Organizer › Sessions (DataOps 2027)', route: '/organizer/evt-dataops-2027/sessions', persona: 'organizer-enterprise' },
]

const FLAG_PRESETS = [
  { label: 'Baseline (All flags off)', param: '' },
  ...Object.values(FLAG_REGISTRY).flatMap((flag) =>
    flag.type === 'variant'
      ? (flag.variants ?? []).filter((v) => v.value !== 'off').map((v) => ({ label: `${flag.name}: ${v.label}`, param: `${flag.id}:${v.value}` }))
      : [{ label: flag.name, param: flag.id }],
  ),
]

function PaneSelect({
  id,
  label,
  value,
  onChange,
  tone,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  tone: 'baseline' | 'idea'
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id} className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-600 uppercase">
        <span
          aria-hidden="true"
          className={cn('size-2 rounded-full', tone === 'baseline' ? 'bg-slate-400' : 'bg-violet-600')}
        />
        {label}
      </Label>
      <Select value={value || '__none__'} onValueChange={(v) => onChange(v === '__none__' ? '' : v)}>
        <SelectTrigger id={id} className="w-full min-w-0 bg-white">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {FLAG_PRESETS.map((p) => (
            <SelectItem key={p.label} value={p.param || '__none__'}>
              {p.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function Frame({
  side,
  label,
  title,
  src,
  tone,
}: {
  side: string
  label?: string
  title: string
  src: string
  tone: 'baseline' | 'idea'
}) {
  return (
    <ToolkitCard className={cn('flex flex-col', tone === 'idea' && 'border-violet-400 ring-1 ring-violet-300')}>
      <div
        className={cn(
          'flex items-center gap-2 border-b px-3 py-2 text-xs',
          tone === 'idea' ? 'border-violet-200 bg-violet-50 text-violet-950' : 'border-slate-200 bg-slate-50 text-slate-800',
        )}
      >
        <span aria-hidden="true" className="flex gap-1">
          <span className="size-2 rounded-full bg-slate-300" />
          <span className="size-2 rounded-full bg-slate-300" />
          <span className="size-2 rounded-full bg-slate-300" />
        </span>
        <span
          className={cn(
            'rounded px-1.5 py-0.5 font-semibold uppercase',
            tone === 'idea' ? 'bg-violet-600 text-white' : 'bg-slate-200 text-slate-700',
          )}
        >
          {side}
        </span>
        <span className="truncate font-medium">{label}</span>
      </div>
      <iframe title={title} src={src} className="h-[44rem] w-full border-0 bg-white" />
    </ToolkitCard>
  )
}

export function ComparePage() {
  const clockIso = usePrototypeStore((state) => state.clockIso)
  const [routeIdx, setRouteIdx] = useState('0')
  const [leftFlags, setLeftFlags] = useState('')
  const [rightFlags, setRightFlags] = useState('agenda-overlap-warning:variant-a')

  const chosen = COMPARE_ROUTES[Number(routeIdx)] ?? COMPARE_ROUTES[0]

  const buildIframeSrc = (flagsParam: string) => {
    const base = window.location.origin + window.location.pathname
    const sp = new URLSearchParams()
    sp.set('persona', chosen.persona ?? 'organizer-enterprise')
    sp.set('present', '1')
    sp.set('compare', '1')
    sp.set('clock', clockIso)
    sp.set('flags', flagsParam)
    return `${base}?${sp.toString()}#${chosen.route}`
  }

  return (
    <ToolkitPage width="max-w-[96rem]">
      <ToolkitHeader
        icon={<Columns2 />}
        title="Side-by-side Compare"
        description="Load the same screen twice with different flag settings to see what an idea changes, using the same demo clock."
        back={{ to: '/prototype/ideas', label: 'Back to Ideas' }}
      />

      <ToolkitCard className="mb-5 p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="compare-screen" className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
              Screen to compare
            </Label>
            <Select value={routeIdx} onValueChange={setRouteIdx}>
              <SelectTrigger id="compare-screen" className="w-full min-w-0 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COMPARE_ROUTES.map((r, i) => (
                  <SelectItem key={r.route} value={String(i)}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <PaneSelect id="compare-left" label="Left pane" value={leftFlags} onChange={setLeftFlags} tone="baseline" />
          <PaneSelect id="compare-right" label="Right pane" value={rightFlags} onChange={setRightFlags} tone="idea" />
        </div>
      </ToolkitCard>

      <div className="grid gap-5 md:grid-cols-2">
        <Frame
          side="Left"
          tone="baseline"
          label={FLAG_PRESETS.find((p) => p.param === leftFlags)?.label}
          title="Compare left pane"
          src={buildIframeSrc(leftFlags)}
        />
        <Frame
          side="Right"
          tone="idea"
          label={FLAG_PRESETS.find((p) => p.param === rightFlags)?.label}
          title="Compare right pane"
          src={buildIframeSrc(rightFlags)}
        />
      </div>
    </ToolkitPage>
  )
}

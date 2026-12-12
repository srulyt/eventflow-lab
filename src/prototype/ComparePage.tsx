import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Columns2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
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
    <div className="min-h-screen bg-neutral-100 flex flex-col">
      <div className="border-b border-violet-200 bg-white px-6 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to="/prototype/ideas"
              className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline mb-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Ideas
            </Link>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-neutral-950 flex items-center gap-2">
                <Columns2 className="h-5 w-5 text-violet-600" />
                Side-by-side Compare
              </h1>
              <Badge className="bg-violet-600 text-white border-0 hover:bg-violet-600">
                Prototype tool
              </Badge>
            </div>
          </div>

          <div className="w-full min-w-0 sm:w-80">
            <Label className="text-xs text-neutral-500">Screen to compare</Label>
            <Select value={routeIdx} onValueChange={setRouteIdx}>
              <SelectTrigger className="mt-1 w-full min-w-0">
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
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0">
            <Label className="text-xs text-neutral-500">Left pane</Label>
            <Select value={leftFlags || '__none__'} onValueChange={(v) => setLeftFlags(v === '__none__' ? '' : v)}>
              <SelectTrigger className="mt-1 w-full min-w-0">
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

          <div className="min-w-0">
            <Label className="text-xs text-neutral-500">Right pane</Label>
            <Select value={rightFlags || '__none__'} onValueChange={(v) => setRightFlags(v === '__none__' ? '' : v)}>
              <SelectTrigger className="mt-1 w-full min-w-0">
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
        </div>
      </div>

      <div className="flex-1 grid gap-4 p-4 md:grid-cols-2 min-h-[75vh]">
        <div className="flex flex-col rounded-lg border border-neutral-300 bg-white overflow-hidden shadow-xs">
          <div className="border-b bg-neutral-50 px-3 py-1.5 text-xs font-medium text-neutral-700">
            Left: {FLAG_PRESETS.find((p) => p.param === leftFlags)?.label}
          </div>
          <iframe
            title="Compare left pane"
            src={buildIframeSrc(leftFlags)}
            className="flex-1 w-full min-h-[680px] border-0"
          />
        </div>

        <div className="flex flex-col rounded-lg border border-violet-300 bg-white overflow-hidden shadow-xs">
          <div className="border-b bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-900">
            Right: {FLAG_PRESETS.find((p) => p.param === rightFlags)?.label}
          </div>
          <iframe
            title="Compare right pane"
            src={buildIframeSrc(rightFlags)}
            className="flex-1 w-full min-h-[680px] border-0"
          />
        </div>
      </div>
    </div>
  )
}

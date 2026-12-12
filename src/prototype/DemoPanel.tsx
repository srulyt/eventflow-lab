import { useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  Check,
  Clock,
  Database,
  Download,
  EyeOff,
  Flame,
  FlaskConical,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Upload,
  UserRound,
  Wifi,
  X,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { usePrototypeStore } from './store'
import { PERSONA_LIST, PERSONAS, type PersonaId } from './personas'
import { CLOCK_PRESETS } from './clock'
import { FLAG_REGISTRY } from './flags'
import { SCENARIO_LIST, SCENARIOS, type ScenarioId } from '@/mocks/scenarios'
import { exportPrototypeData, importPrototypeData } from '@/api/prototype'
import {
  formatEventDayLong,
  formatEventTime,
  localToUtcIso,
  toZoned,
  tzShortLabel,
} from '@/lib/time'
import { initialsFromName, triggerFileDownload } from '@/lib/format'
import { useAccounts, useAccountDetail } from '@/api/hooks'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'

const TZ = 'America/Chicago'

function Section({
  icon: Icon,
  title,
  aside,
  children,
}: {
  icon: LucideIcon
  title: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="space-y-3 border-b border-violet-100 px-5 py-5 last:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-violet-800 uppercase">
          <Icon className="size-3.5 text-violet-600" />
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  )
}

function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <ToggleGroup
      type="single"
      value={String(value)}
      onValueChange={(v) => {
        const match = options.find((o) => String(o.value) === v)
        if (match) onChange(match.value)
      }}
      aria-label={label}
      spacing={1}
      className="grid w-full grid-cols-4"
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={String(o.value)}
          value={String(o.value)}
          className="h-8 rounded-md border border-violet-200 bg-white text-xs text-violet-900 hover:bg-violet-50 data-[state=on]:border-violet-600 data-[state=on]:bg-violet-600 data-[state=on]:text-white"
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

const quietButton =
  'border-violet-200 bg-white text-violet-800 hover:bg-violet-50 hover:text-violet-900'

export function DemoPanel() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const {
    personaId,
    accountId,
    eventId,
    clockIso,
    clockPlaying,
    scenarioId,
    flags,
    network,
    demoPanelOpen,
    setDemoPanelOpen,
    setPersona,
    setAccountAndEvent,
    setClockIso,
    advanceClock,
    setClockPlaying,
    setFlag,
    setPresentationMode,
    setNetwork,
    triggerFailNextRequest,
    applyScenario,
    resetAll,
  } = usePrototypeStore()

  const { data: accounts } = useAccounts()
  const { data: accountDetail } = useAccountDetail(accountId)

  const localDatetimeValue = format(toZoned(clockIso, TZ), "yyyy-MM-dd'T'HH:mm")

  const invalidateAll = () => {
    void qc.invalidateQueries()
  }

  const handlePersonaChange = (nextId: PersonaId) => {
    setPersona(nextId)
    const def = PERSONAS[nextId]
    navigate(def.defaultRoute)
    invalidateAll()
    toast.success(`Switched persona to ${def.name}`)
  }

  const handleClockInput = (val: string) => {
    if (!val || !val.includes('T')) return
    const [d, t] = val.split('T')
    setClockIso(localToUtcIso(d, t, TZ))
    invalidateAll()
  }

  const handleAdvance = (minutes: number) => {
    advanceClock(minutes)
    invalidateAll()
  }

  const handleApplyScenario = async (id: ScenarioId) => {
    setBusy(true)
    try {
      await applyScenario(id)
      const def = SCENARIOS[id]
      invalidateAll()
      navigate(def.route)
      toast.success(`Loaded scenario: ${def.name}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load scenario')
    } finally {
      setBusy(false)
    }
  }

  const handleReset = async () => {
    setBusy(true)
    try {
      await resetAll()
      invalidateAll()
      navigate('/organizer/evt-dataops-2027/sessions')
      toast.success('Demo reset to default state')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not reset demo')
    } finally {
      setBusy(false)
    }
  }

  const handleExport = async () => {
    try {
      const data = await exportPrototypeData()
      triggerFileDownload(JSON.stringify(data, null, 2), 'eventflow-prototype-state.json', 'application/json')
      toast.success('Exported mock database JSON')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not export demo state')
    }
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      await importPrototypeData(text)
      invalidateAll()
      toast.success('Imported state JSON successfully')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to import JSON')
    } finally {
      e.target.value = ''
    }
  }

  return (
    <Sheet open={demoPanelOpen} onOpenChange={setDemoPanelOpen}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full gap-0 border-l border-violet-300 bg-[#FBFAFD] p-0 sm:max-w-md"
      >
        <SheetHeader className="shrink-0 gap-1 bg-[#24123F] px-5 py-4 text-violet-50">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.6875rem] font-semibold tracking-wide text-violet-300 uppercase">
              Prototype controls
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="xs"
                className="text-violet-200 hover:bg-white/10 hover:text-white"
                onClick={() => setPresentationMode(true)}
              >
                <EyeOff />
                Presentation mode
                <kbd className="rounded bg-black/25 px-1 font-sans text-[10px]">⇧P</kbd>
              </Button>
              <SheetClose asChild>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Close demo panel"
                  className="text-violet-200 hover:bg-white/10 hover:text-white"
                >
                  <X />
                </Button>
              </SheetClose>
            </div>
          </div>
          <SheetTitle className="text-lg font-semibold text-white">Demo panel</SheetTitle>
          <SheetDescription className="text-[0.8125rem] text-violet-200">
            Switch personas, travel in time, load scenarios, toggle idea flags, or simulate network conditions.
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {/* Persona */}
          <Section icon={UserRound} title="Persona">
            <div className="space-y-1.5" role="radiogroup" aria-label="Persona">
              {PERSONA_LIST.map((p) => {
                const selected = personaId === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handlePersonaChange(p.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none',
                      selected
                        ? 'border-violet-600 bg-violet-50 ring-1 ring-violet-600'
                        : 'border-slate-200 bg-white hover:border-violet-300 hover:bg-violet-50/50',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex size-8 shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-semibold',
                        selected ? 'bg-violet-600 text-white' : 'bg-violet-100 text-violet-800',
                      )}
                    >
                      {initialsFromName(p.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">
                        {p.name} <span className="text-xs font-normal text-slate-500">· {p.shortLabel}</span>
                      </span>
                      <span className="block truncate text-xs text-slate-600">
                        {p.role}, {p.organization}
                      </span>
                    </span>
                    {selected && <Check aria-hidden="true" className="size-4 shrink-0 text-violet-600" />}
                  </button>
                )
              })}
            </div>

            <div className="grid grid-cols-1 gap-2 pt-1">
              <div className="min-w-0 space-y-1">
                <Label className="text-xs text-slate-600">Account</Label>
                <Select
                  value={accountId}
                  onValueChange={(nextAcct) => {
                    const nextEv =
                      nextAcct === 'acct-riverbend' ? 'evt-riverbend-annual-2027' : 'evt-dataops-2027'
                    setAccountAndEvent(nextAcct, nextEv)
                    navigate(`/organizer/${nextEv}/overview`)
                    invalidateAll()
                  }}
                >
                  <SelectTrigger className="w-full min-w-0 bg-white" aria-label="Account">
                    <SelectValue placeholder="Select account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts?.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name} ({a.plan})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="min-w-0 space-y-1">
                <Label className="text-xs text-slate-600">Event</Label>
                <Select
                  value={eventId}
                  onValueChange={(nextEv) => {
                    setAccountAndEvent(accountId, nextEv)
                    if (personaId === 'attendee') {
                      navigate(`/portal/${nextEv}`)
                    } else if (personaId !== 'staff') {
                      navigate(`/organizer/${nextEv}/sessions`)
                    }
                    invalidateAll()
                  }}
                >
                  <SelectTrigger className="w-full min-w-0 bg-white" aria-label="Event">
                    <SelectValue placeholder="Select event" />
                  </SelectTrigger>
                  <SelectContent>
                    {accountDetail?.events.map((ev) => (
                      <SelectItem key={ev.id} value={ev.id}>
                        {ev.name} ({ev.startDate})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Section>

          {/* Demo clock */}
          <Section
            icon={Clock}
            title={`Demo clock (${tzShortLabel(TZ)})`}
            aside={
              <Button
                variant={clockPlaying ? 'default' : 'outline'}
                size="xs"
                className={clockPlaying ? 'bg-violet-600 text-white hover:bg-violet-700' : quietButton}
                onClick={() => setClockPlaying(!clockPlaying)}
              >
                {clockPlaying ? <Pause /> : <Play />}
                {clockPlaying ? 'Pause 60×' : 'Play 60×'}
              </Button>
            }
          >
            <div className="rounded-xl bg-[#24123F] px-4 py-3.5 text-white">
              <div className="tabular text-3xl font-semibold tracking-tight">{formatEventTime(clockIso, TZ)}</div>
              <div className="mt-0.5 text-[0.8125rem] text-violet-200">{formatEventDayLong(clockIso, TZ)}</div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <Button variant="outline" size="sm" className={quietButton} onClick={() => handleAdvance(15)}>
                +15 min
              </Button>
              <Button variant="outline" size="sm" className={quietButton} onClick={() => handleAdvance(60)}>
                +1 hour
              </Button>
              <Button variant="outline" size="sm" className={quietButton} onClick={() => handleAdvance(24 * 60)}>
                +1 day
              </Button>
            </div>

            <div className="space-y-1">
              <Label htmlFor="demo-clock-input" className="text-xs text-slate-600">
                Set exact time
              </Label>
              <Input
                id="demo-clock-input"
                type="datetime-local"
                className="bg-white"
                value={localDatetimeValue}
                onChange={(e) => handleClockInput(e.target.value)}
              />
            </div>

            <Select
              onValueChange={(iso) => {
                setClockIso(iso)
                invalidateAll()
              }}
            >
              <SelectTrigger className="w-full bg-white text-xs" aria-label="Clock preset">
                <SelectValue placeholder="Jump to a clock preset..." />
              </SelectTrigger>
              <SelectContent>
                {CLOCK_PRESETS.map((pr) => (
                  <SelectItem key={pr.id} value={pr.iso} className="text-xs">
                    {pr.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Section>

          {/* Scenario */}
          <Section icon={Layers} title="Scenario">
            <p className="text-[0.8125rem] text-slate-600">
              Loading a scenario resets the mock database and applies its persona, clock, and data patch.
            </p>
            <div className="space-y-2">
              {SCENARIO_LIST.map((sc) => {
                const active = scenarioId === sc.id
                return (
                  <div
                    key={sc.id}
                    className={cn(
                      'rounded-lg border p-3',
                      active ? 'border-violet-600 bg-violet-50' : 'border-slate-200 bg-white',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">{sc.name}</span>
                      <Button
                        size="xs"
                        variant={active ? 'default' : 'outline'}
                        className={active ? 'bg-violet-600 text-white hover:bg-violet-700' : quietButton}
                        disabled={busy}
                        onClick={() => void handleApplyScenario(sc.id)}
                      >
                        {active ? 'Reload' : 'Load'}
                      </Button>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{sc.shortDescription}</p>
                  </div>
                )
              })}
            </div>
          </Section>

          {/* Flags */}
          <Section icon={FlaskConical} title="Feature flags">
            <p className="text-[0.8125rem] text-slate-600">
              All new product ideas live behind flags and are <strong>off by default</strong> to keep the Dec
              2026 baseline faithful.
            </p>
            <div className="space-y-2">
              {Object.values(FLAG_REGISTRY).map((def) => (
                <div key={def.id} className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900">{def.name}</div>
                      <div className="font-mono text-[0.6875rem] text-slate-500">{def.id}</div>
                    </div>
                    {def.type !== 'variant' && (
                      <Switch
                        checked={Boolean(flags[def.id])}
                        onCheckedChange={(checked) => setFlag(def.id, checked)}
                        aria-label={`Toggle ${def.name}`}
                        className="data-checked:bg-violet-600"
                      />
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">{def.description}</p>
                  {def.type === 'variant' && def.variants && (
                    <Select
                      value={String(flags[def.id] ?? def.defaultValue)}
                      onValueChange={(val) => setFlag(def.id, val)}
                    >
                      <SelectTrigger className="w-full bg-white text-xs" aria-label={`${def.name} variant`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {def.variants.map((v) => (
                          <SelectItem key={v.value} value={v.value} className="text-xs">
                            {v.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              className={cn('w-full', quietButton)}
              onClick={() => {
                setDemoPanelOpen(false)
                navigate('/prototype/ideas')
              }}
            >
              Open Ideas & Compare page
            </Button>
          </Section>

          {/* Network */}
          <Section icon={Wifi} title="Network simulation">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800">Latency</span>
                <span className="font-mono text-slate-600">
                  {network.latencyMs === 250 ? '150–450 ms (default)' : `${network.latencyMs} ms`}
                </span>
              </div>
              <Segmented
                label="Latency"
                value={network.latencyMs}
                onChange={(ms) => setNetwork({ latencyMs: ms })}
                options={[
                  { value: 0, label: '0 ms' },
                  { value: 250, label: 'Default' },
                  { value: 800, label: '800 ms' },
                  { value: 1500, label: '1500 ms' },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800">Error rate</span>
                <span className="font-mono text-slate-600">{Math.round(network.errorRate * 100)}%</span>
              </div>
              <Segmented
                label="Error rate"
                value={network.errorRate}
                onChange={(rate) => setNetwork({ errorRate: rate })}
                options={[0, 0.1, 0.25, 0.5].map((rate) => ({
                  value: rate,
                  label: `${Math.round(rate * 100)}%`,
                }))}
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
              <div>
                <Label htmlFor="demo-offline" className="text-sm font-medium text-slate-900">
                  Simulate offline
                </Label>
                <div className="text-xs text-slate-600">All product API requests return 503</div>
              </div>
              <Switch
                id="demo-offline"
                checked={network.offline}
                onCheckedChange={(offline) => setNetwork({ offline })}
                className="data-checked:bg-violet-600"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              className="w-full border-amber-300 bg-white text-amber-800 hover:bg-amber-50 hover:text-amber-900"
              onClick={() => {
                triggerFailNextRequest()
                toast.warning('Next product API request will fail with 500')
              }}
            >
              <Flame />
              Fail the next request
            </Button>
          </Section>

          {/* Data */}
          <Section icon={Database} title="Data (IndexedDB)">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" className={quietButton} onClick={() => void handleExport()}>
                <Download />
                Export JSON
              </Button>
              <Button variant="outline" size="sm" className={quietButton} onClick={() => fileRef.current?.click()}>
                <Upload />
                Import JSON
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                className="hidden"
                aria-label="Import prototype state JSON"
                onChange={handleImportFile}
              />
            </div>
            <Button
              variant="destructive"
              size="sm"
              className="w-full"
              disabled={busy}
              onClick={() => void handleReset()}
            >
              <RotateCcw />
              Reset demo to default seed
            </Button>
          </Section>
        </div>
      </SheetContent>
    </Sheet>
  )
}

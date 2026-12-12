import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  Clock,
  Download,
  EyeOff,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
  Wifi,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
import { formatEventDateTimeFull, localToUtcIso, toZoned } from '@/lib/time'
import { triggerFileDownload } from '@/lib/format'
import { useAccounts, useAccountDetail } from '@/api/hooks'
import { format } from 'date-fns'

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

  const localDatetimeValue = format(toZoned(clockIso, 'America/Chicago'), "yyyy-MM-dd'T'HH:mm")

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
    setClockIso(localToUtcIso(d, t, 'America/Chicago'))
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
        className="w-full sm:max-w-md overflow-y-auto border-l-2 border-violet-500 p-0"
      >
        <SheetHeader className="bg-violet-950 px-5 py-4 text-violet-50">
          <div className="flex items-center justify-between">
            <Badge className="bg-violet-600 text-white border-0 text-[10px] uppercase">
              Prototype Controls
            </Badge>
            <Button
              variant="ghost"
              size="xs"
              className="text-violet-200 hover:bg-violet-800 hover:text-white"
              onClick={() => setPresentationMode(true)}
            >
              <EyeOff className="h-3.5 w-3.5 mr-1" />
              Presentation mode (⇧P)
            </Button>
          </div>
          <SheetTitle className="text-white text-base mt-1">Demo Panel</SheetTitle>
          <SheetDescription className="text-violet-200 text-xs">
            Switch personas, travel in time, load scenarios, toggle idea flags, or simulate network conditions.
          </SheetDescription>
        </SheetHeader>

        <div className="p-4">
          <Tabs defaultValue="session">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="session" className="text-xs">Context</TabsTrigger>
              <TabsTrigger value="scenarios" className="text-xs">Scenarios</TabsTrigger>
              <TabsTrigger value="flags" className="text-xs">Flags</TabsTrigger>
              <TabsTrigger value="network" className="text-xs">Net & Data</TabsTrigger>
            </TabsList>

            <TabsContent value="session" className="space-y-4 pt-3">
              {/* Persona */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Persona
                </Label>
                <div className="grid grid-cols-1 gap-1.5">
                  {PERSONA_LIST.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePersonaChange(p.id)}
                      className={`flex items-start justify-between rounded-md border p-2.5 text-left transition ${
                        personaId === p.id
                          ? 'border-violet-600 bg-violet-50/80 ring-1 ring-violet-600'
                          : 'border-neutral-200 hover:bg-neutral-50'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-medium text-neutral-900">
                          {p.name}{' '}
                          <span className="text-xs font-normal text-neutral-500">
                            · {p.shortLabel}
                          </span>
                        </div>
                        <div className="text-xs text-neutral-600">
                          {p.role}, {p.organization}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Account & Event */}
              <div className="space-y-2.5">
                <Label className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Account & Event
                </Label>
                <div className="space-y-2">
                  <Select
                    value={accountId}
                    onValueChange={(nextAcct) => {
                      const nextEv =
                        nextAcct === 'acct-riverbend'
                          ? 'evt-riverbend-annual-2027'
                          : 'evt-dataops-2027'
                      setAccountAndEvent(nextAcct, nextEv)
                      navigate(`/organizer/${nextEv}/overview`)
                      invalidateAll()
                    }}
                  >
                    <SelectTrigger className="w-full">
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
                    <SelectTrigger className="w-full">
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

              <Separator />

              {/* Demo Clock */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-neutral-500 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-violet-600" />
                    Demo Clock (CT)
                  </Label>
                  <Button
                    variant={clockPlaying ? 'default' : 'outline'}
                    size="xs"
                    className={clockPlaying ? 'bg-violet-600 hover:bg-violet-700' : ''}
                    onClick={() => setClockPlaying(!clockPlaying)}
                  >
                    {clockPlaying ? <Pause className="h-3 w-3 mr-1" /> : <Play className="h-3 w-3 mr-1" />}
                    {clockPlaying ? 'Pause 60×' : 'Play 60×'}
                  </Button>
                </div>

                <div className="text-xs text-neutral-600">
                  Current: <strong className="text-neutral-900">{formatEventDateTimeFull(clockIso, 'America/Chicago')}</strong>
                </div>

                <Input
                  type="datetime-local"
                  value={localDatetimeValue}
                  onChange={(e) => handleClockInput(e.target.value)}
                />

                <div className="grid grid-cols-3 gap-1.5">
                  <Button variant="outline" size="xs" onClick={() => handleAdvance(15)}>
                    +15 min
                  </Button>
                  <Button variant="outline" size="xs" onClick={() => handleAdvance(60)}>
                    +1 hour
                  </Button>
                  <Button variant="outline" size="xs" onClick={() => handleAdvance(24 * 60)}>
                    +1 day
                  </Button>
                </div>

                <Select
                  onValueChange={(iso) => {
                    setClockIso(iso)
                    invalidateAll()
                  }}
                >
                  <SelectTrigger className="w-full text-xs">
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
              </div>
            </TabsContent>

            <TabsContent value="scenarios" className="space-y-2 pt-3">
              <p className="text-xs text-neutral-600">
                Loading a scenario resets the mock database and applies its persona, clock, and data patch.
              </p>
              <div className="space-y-2">
                {SCENARIO_LIST.map((sc) => (
                  <div
                    key={sc.id}
                    className={`rounded-md border p-2.5 ${
                      scenarioId === sc.id
                        ? 'border-violet-600 bg-violet-50/70'
                        : 'border-neutral-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-neutral-900">{sc.name}</span>
                      <Button
                        size="xs"
                        variant={scenarioId === sc.id ? 'default' : 'outline'}
                        className={scenarioId === sc.id ? 'bg-violet-600 hover:bg-violet-700' : ''}
                        disabled={busy}
                        onClick={() => void handleApplyScenario(sc.id)}
                      >
                        {scenarioId === sc.id ? 'Reload' : 'Load'}
                      </Button>
                    </div>
                    <p className="mt-1 text-xs text-neutral-600">{sc.shortDescription}</p>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="flags" className="space-y-3 pt-3">
              <p className="text-xs text-neutral-600">
                All new product ideas live behind flags and are <strong>off by default</strong> to keep the Dec 2026 baseline faithful.
              </p>
              {Object.values(FLAG_REGISTRY).map((def) => (
                <div key={def.id} className="rounded-md border border-neutral-200 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-neutral-900 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                      {def.name}
                    </span>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      {def.id}
                    </Badge>
                  </div>
                  <p className="text-xs text-neutral-600">{def.description}</p>
                  {def.type === 'variant' && def.variants ? (
                    <Select
                      value={String(flags[def.id] ?? def.defaultValue)}
                      onValueChange={(val) => setFlag(def.id, val)}
                    >
                      <SelectTrigger className="w-full text-xs">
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
                  ) : (
                    <Switch
                      checked={Boolean(flags[def.id])}
                      onCheckedChange={(checked) => setFlag(def.id, checked)}
                    />
                  )}
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  setDemoPanelOpen(false)
                  navigate('/prototype/ideas')
                }}
              >
                Open Ideas & Compare page
              </Button>
            </TabsContent>

            <TabsContent value="network" className="space-y-4 pt-3">
              {/* Network simulation */}
              <div className="space-y-3">
                <Label className="text-xs font-semibold uppercase tracking-wide text-neutral-500 flex items-center gap-1">
                  <Wifi className="h-3.5 w-3.5 text-violet-600" />
                  Mock API Network
                </Label>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>Latency</span>
                    <span className="font-mono text-neutral-600">
                      {network.latencyMs === 250 ? '150–450 ms (default)' : `${network.latencyMs} ms`}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {[0, 250, 800, 1500].map((ms) => (
                      <Button
                        key={ms}
                        size="xs"
                        variant={network.latencyMs === ms ? 'default' : 'outline'}
                        className={network.latencyMs === ms ? 'bg-violet-600 hover:bg-violet-700' : ''}
                        onClick={() => setNetwork({ latencyMs: ms })}
                      >
                        {ms === 0 ? '0 ms' : ms === 250 ? 'Default' : `${ms} ms`}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>Error rate</span>
                    <span className="font-mono text-neutral-600">{Math.round(network.errorRate * 100)}%</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {[0, 0.1, 0.25, 0.5].map((rate) => (
                      <Button
                        key={rate}
                        size="xs"
                        variant={network.errorRate === rate ? 'default' : 'outline'}
                        className={network.errorRate === rate ? 'bg-violet-600 hover:bg-violet-700' : ''}
                        onClick={() => setNetwork({ errorRate: rate })}
                      >
                        {Math.round(rate * 100)}%
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-md border p-2.5">
                  <div>
                    <div className="text-xs font-medium">Simulate offline</div>
                    <div className="text-[11px] text-neutral-500">All product API requests return 503</div>
                  </div>
                  <Switch
                    checked={network.offline}
                    onCheckedChange={(offline) => setNetwork({ offline })}
                  />
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-amber-700 border-amber-300 hover:bg-amber-50"
                  onClick={() => {
                    triggerFailNextRequest()
                    toast.warning('Next product API request will fail with 500')
                  }}
                >
                  <Flame className="h-3.5 w-3.5 mr-1.5" />
                  Fail the next request
                </Button>
              </div>

              <Separator />

              {/* Data controls */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Demo Data (IndexedDB)
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" onClick={() => void handleExport()}>
                    <Download className="h-3.5 w-3.5 mr-1.5" />
                    Export JSON
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5 mr-1.5" />
                    Import JSON
                  </Button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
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
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                  Reset demo to default seed
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  )
}

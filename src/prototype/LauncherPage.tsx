import { Link, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  ArrowRight,
  Columns2,
  Database,
  FlaskConical,
  Globe,
  Keyboard,
  Mail,
  MapPin,
  MessageSquareText,
  Palette,
  Play,
  RotateCcw,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PERSONA_LIST, type PersonaId } from './personas'
import { SCENARIO_LIST, SCENARIOS, type ScenarioId } from '@/mocks/scenarios'
import { usePrototypeStore } from './store'
import { formatEventDateTimeFull } from '@/lib/time'
import { initialsFromName } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ToolkitPage, ToolkitCard } from './ToolkitLayout'

const PERSONA_LANDING: Record<PersonaId, string> = {
  'organizer-enterprise': 'Organizer dashboard · Sessions',
  'organizer-small': 'Organizer dashboard · Overview',
  attendee: 'Attendee portal · Home',
  staff: 'Door staff app',
}

const tileClass =
  'group flex items-start gap-3 rounded-xl border border-violet-100 bg-white p-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-raised focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60'

function ToolTile({
  icon: Icon,
  title,
  description,
  badge,
}: {
  icon: LucideIcon
  title: string
  description: string
  badge?: string
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700 transition-colors group-hover:bg-violet-600 group-hover:text-white"
      >
        <Icon className="size-4.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          {title}
          {badge && (
            <span className="tabular rounded-full bg-violet-600 px-1.5 py-px text-[0.6875rem] font-semibold text-white">
              {badge}
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-[0.8125rem] leading-snug text-slate-600">{description}</span>
      </span>
    </>
  )
}

export function LauncherPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { setPersona, applyScenario, resetAll, feedbackEntries, scenarioId: activeScenarioId } =
    usePrototypeStore()
  const [busyScenario, setBusyScenario] = useState<ScenarioId | null>(null)
  const [resetting, setResetting] = useState(false)

  const scenarios = [...SCENARIO_LIST].sort(
    (a, b) => new Date(a.clockIso).getTime() - new Date(b.clockIso).getTime(),
  )

  const handleSelectPersona = (id: PersonaId, route: string) => {
    setPersona(id)
    void qc.invalidateQueries()
    navigate(route)
  }

  const handleLaunchScenario = async (id: ScenarioId) => {
    setBusyScenario(id)
    try {
      await applyScenario(id)
      void qc.invalidateQueries()
      const def = SCENARIOS[id]
      toast.success(`Scenario loaded: ${def.name}`)
      navigate(def.route)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load scenario')
    } finally {
      setBusyScenario(null)
    }
  }

  const handleReset = async () => {
    setResetting(true)
    try {
      await resetAll()
      void qc.invalidateQueries()
      toast.success('Demo reset to default state')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not reset demo')
    } finally {
      setResetting(false)
    }
  }

  return (
    <ToolkitPage>
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-[#24123F] px-6 py-10 text-white shadow-raised sm:px-10 sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-violet-500/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/3 size-72 rounded-full bg-fuchsia-500/10 blur-3xl"
        />
        <div className="relative max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-violet-100 uppercase">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            Dec 2026 baseline
          </div>
          <h1 className="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
            EventFlow prototype
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-violet-100">
            A clickable December 2026 baseline of EventFlow. Fictional data, mocked API, resettable.
          </p>
        </div>
      </section>

      {/* Personas */}
      <section aria-labelledby="personas-heading" className="mt-10 space-y-4">
        <div className="space-y-1">
          <h2 id="personas-heading" className="text-xl font-semibold text-violet-950">
            Start as a persona
          </h2>
          <p className="text-sm text-slate-600">
            No sign-in. Pick who you are demoing as and land on their default screen.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {PERSONA_LIST.map((p) => (
            <article
              key={p.id}
              className="flex flex-col rounded-2xl border border-violet-100 bg-white p-5 shadow-card transition-shadow hover:shadow-raised"
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-violet-800 text-sm font-semibold text-white"
                >
                  {initialsFromName(p.name)}
                </span>
                <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-violet-800">
                  {p.shortLabel}
                </span>
              </div>
              <div className="mt-4 min-w-0">
                <h3 className="text-base font-semibold text-slate-900">{p.name}</h3>
                <p className="mt-0.5 text-[0.8125rem] leading-snug text-slate-700">{p.role}</p>
                <p className="text-[0.8125rem] leading-snug text-slate-500">{p.organization}</p>
              </div>

              <p className="mt-4 flex-1 text-sm leading-relaxed text-slate-700">{p.description}</p>

              <div className="mt-4 flex min-h-11 items-center gap-1.5 rounded-lg bg-violet-50 px-2.5 py-2 text-xs text-violet-900">
                <MapPin className="size-3.5 shrink-0 text-violet-600" />
                <span className="font-medium">{PERSONA_LANDING[p.id]}</span>
              </div>

              <Button
                className="mt-4 w-full bg-violet-600 text-white hover:bg-violet-700 focus-visible:ring-violet-500/40"
                onClick={() => handleSelectPersona(p.id, p.defaultRoute)}
              >
                Open as {p.name.split(' ')[0]}
                <ArrowRight />
              </Button>
            </article>
          ))}
        </div>
      </section>

      <div className="mt-10 grid gap-8 lg:grid-cols-5">
        {/* Scenario timeline */}
        <section aria-labelledby="scenarios-heading" className="space-y-4 lg:col-span-3">
          <div className="space-y-1">
            <h2 id="scenarios-heading" className="text-xl font-semibold text-violet-950">
              Demo moments
            </h2>
            <p className="text-sm text-slate-600">
              Each scenario resets the demo data and jumps the clock to a focused moment in time.
            </p>
          </div>

          <ol className="relative space-y-3 border-l-2 border-violet-200 pl-6">
            {scenarios.map((sc) => {
              const active = activeScenarioId === sc.id
              return (
                <li key={sc.id} className="relative">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute top-5 -left-[1.9375rem] size-3 rounded-full border-2 border-[#F6F4FA]',
                      active ? 'bg-violet-600 ring-4 ring-violet-200' : 'bg-violet-300',
                    )}
                  />
                  <div
                    className={cn(
                      'flex flex-col gap-3 rounded-xl border bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between',
                      active ? 'border-violet-400' : 'border-violet-100',
                    )}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="tabular text-xs font-semibold text-violet-700">
                        {formatEventDateTimeFull(sc.clockIso, 'America/Chicago')}
                        {active && (
                          <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 text-[0.6875rem] text-violet-800">
                            Loaded
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900">{sc.name}</h3>
                      <p className="text-[0.8125rem] leading-relaxed text-slate-600">{sc.shortDescription}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="shrink-0 border-violet-200 text-violet-800 hover:bg-violet-50 hover:text-violet-900"
                      disabled={busyScenario !== null}
                      onClick={() => void handleLaunchScenario(sc.id)}
                    >
                      <Play />
                      Load scenario
                    </Button>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        {/* Tools */}
        <div className="space-y-8 lg:col-span-2">
          <section aria-labelledby="tools-heading" className="space-y-4">
            <div className="space-y-1">
              <h2 id="tools-heading" className="text-xl font-semibold text-violet-950">
                Toolkit
              </h2>
              <p className="text-sm text-slate-600">Everything you need to run a feedback session.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <Link to="/prototype/outbox" className={tileClass}>
                <ToolTile icon={Mail} title="Outbox" description="Emails and web pushes EventFlow sent." />
              </Link>
              <Link to="/prototype/ideas" className={tileClass}>
                <ToolTile icon={FlaskConical} title="Ideas" description="Feature flags and variants." />
              </Link>
              <Link to="/prototype/feedback" className={tileClass}>
                <ToolTile
                  icon={MessageSquareText}
                  title="Feedback"
                  description="Review and export comments."
                  badge={feedbackEntries.length > 0 ? String(feedbackEntries.length) : undefined}
                />
              </Link>
              <Link to="/prototype/compare" className={tileClass}>
                <ToolTile icon={Columns2} title="Compare" description="Baseline vs. idea, side by side." />
              </Link>
              <Link to="/prototype/design-system" className={tileClass}>
                <ToolTile icon={Palette} title="Design system" description="Tokens, controls and states." />
              </Link>
              <Link to="/register/evt-dataops-2027" className={tileClass}>
                <ToolTile
                  icon={Globe}
                  title="Public registration page"
                  description="What a visitor sees, no sign-in."
                />
              </Link>
              <button
                type="button"
                className={tileClass}
                disabled={resetting}
                onClick={() => void handleReset()}
              >
                <ToolTile
                  icon={RotateCcw}
                  title="Reset demo"
                  description="Restore the default seed data."
                />
              </button>
            </div>
          </section>

          <ToolkitCard className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-violet-950">
              <Database className="size-4 text-violet-600" />
              Public registration flows
            </h3>
            <p className="mt-1 text-[0.8125rem] text-slate-600">
              Try checkout in Test mode, conditional questions, discount codes, or a sold-out waitlist.
            </p>
            <div className="mt-3 flex flex-col gap-1.5">
              {[
                { to: '/register/evt-dataops-2027', label: 'DataOps Summit 2027' },
                { to: '/register/evt-riverbend-annual-2027', label: 'Riverbend Annual Meeting' },
                { to: '/register/evt-riverbend-golf-2027', label: 'Golf Outing 2027 (Sold out · Waitlist)' },
              ].map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="flex items-center justify-between rounded-lg border border-violet-100 px-3 py-2 text-sm font-medium text-violet-900 transition-colors hover:bg-violet-50 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none"
                >
                  {l.label}
                  <ArrowRight className="size-3.5 text-violet-500" />
                </Link>
              ))}
            </div>
          </ToolkitCard>

          <div className="flex items-start gap-3 rounded-xl border border-dashed border-violet-300 bg-violet-50/60 p-4">
            <Keyboard aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-violet-700" />
            <div className="space-y-1 text-[0.8125rem] text-slate-700">
              <div className="font-semibold text-violet-950">Keyboard shortcuts</div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  <kbd className="rounded border border-violet-200 bg-white px-1.5 py-0.5 font-sans text-xs font-semibold text-violet-900">
                    ⇧D
                  </kbd>{' '}
                  Demo panel
                </span>
                <span>
                  <kbd className="rounded border border-violet-200 bg-white px-1.5 py-0.5 font-sans text-xs font-semibold text-violet-900">
                    ⇧P
                  </kbd>{' '}
                  Presentation mode
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolkitPage>
  )
}

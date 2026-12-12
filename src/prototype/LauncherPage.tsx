import { Link, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowRight,
  Columns2,
  FlaskConical,
  Mail,
  MessageSquareText,
  Smartphone,
  Ticket,
  UserCheck,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EventFlowWordmark } from '@/components/shared/EventFlowWordmark'
import { PERSONA_LIST, type PersonaId } from './personas'
import { SCENARIO_LIST, SCENARIOS, type ScenarioId } from '@/mocks/scenarios'
import { usePrototypeStore } from './store'

export function LauncherPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { setPersona, applyScenario, feedbackEntries } = usePrototypeStore()

  const handleSelectPersona = (id: PersonaId, route: string) => {
    setPersona(id)
    void qc.invalidateQueries()
    navigate(route)
  }

  const handleLaunchScenario = async (id: ScenarioId) => {
    try {
      await applyScenario(id)
      void qc.invalidateQueries()
      const def = SCENARIOS[id]
      toast.success(`Scenario loaded: ${def.name}`)
      navigate(def.route)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load scenario')
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50 pb-16">
      <div className="border-b border-violet-200 bg-gradient-to-b from-violet-50 to-white">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <EventFlowWordmark className="text-2xl" />
                <Badge className="bg-violet-600 text-white hover:bg-violet-600 border-0">
                  Clickable Prototype · Dec 2026 Baseline
                </Badge>
              </div>
              <p className="max-w-2xl text-sm text-neutral-600">
                High-fidelity frontend prototype of EventFlow with deterministic fictional data and
                an in-browser Mock Service Worker API. Switch personas below, launch a PM scenario,
                or test new ideas behind feature flags.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link to="/prototype/ideas">
                  <FlaskConical className="h-4 w-4 mr-1.5 text-violet-600" />
                  Ideas & Flags
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link to="/prototype/compare">
                  <Columns2 className="h-4 w-4 mr-1.5 text-violet-600" />
                  Compare View
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link to="/prototype/outbox">
                  <Mail className="h-4 w-4 mr-1.5 text-violet-600" />
                  Outbox
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link to="/prototype/feedback">
                  <MessageSquareText className="h-4 w-4 mr-1.5 text-violet-600" />
                  Feedback ({feedbackEntries.length})
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-10 px-6 pt-8">
        {/* Personas */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">Start as a persona</h2>
              <p className="text-sm text-neutral-600">
                No login required — picking a persona opens their default EventFlow surface.
              </p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/register/evt-dataops-2027">
                <Ticket className="h-4 w-4 mr-1.5 text-[#2563EB]" />
                Public registration (DataOps 2027)
              </Link>
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PERSONA_LIST.map((p) => (
              <Card
                key={p.id}
                className="flex flex-col justify-between transition hover:border-[#2563EB]/60 hover:shadow-sm"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="text-xs font-medium">
                      {p.shortLabel}
                    </Badge>
                    {p.id === 'staff' ? (
                      <Smartphone className="h-4 w-4 text-neutral-400" />
                    ) : p.id === 'attendee' ? (
                      <UserCheck className="h-4 w-4 text-[#2563EB]" />
                    ) : (
                      <Users className="h-4 w-4 text-neutral-400" />
                    )}
                  </div>
                  <CardTitle className="text-base pt-2">{p.name}</CardTitle>
                  <CardDescription className="text-xs">
                    {p.role}, {p.organization}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  <p className="text-xs text-neutral-600 leading-relaxed">{p.description}</p>
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => handleSelectPersona(p.id, p.defaultRoute)}
                  >
                    Open as {p.name.split(' ')[0]}
                    <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Scenarios */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">PM walkthrough scenarios</h2>
            <p className="text-sm text-neutral-600">
              Each scenario resets the demo database and sets up a focused moment in time. Press{' '}
              <kbd className="rounded border bg-white px-1.5 py-0.5 text-xs">Shift+D</kbd> anywhere
              to open the Demo Panel or{' '}
              <kbd className="rounded border bg-white px-1.5 py-0.5 text-xs">Shift+P</kbd> for clean
              Presentation mode.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {SCENARIO_LIST.map((sc, idx) => (
              <Card
                key={sc.id}
                className="flex flex-col justify-between hover:border-violet-400 transition"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-violet-700">Scenario {idx + 1}</span>
                    {idx === 0 && (
                      <Badge variant="outline" className="text-[10px] border-violet-300 text-violet-700">
                        Default
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-sm font-semibold">{sc.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  <p className="text-xs text-neutral-600">{sc.shortDescription}</p>
                  <Button
                    variant="outline"
                    size="xs"
                    className="w-full border-violet-200 text-violet-800 hover:bg-violet-50"
                    onClick={() => void handleLaunchScenario(sc.id)}
                  >
                    Launch scenario
                    <ArrowRight className="h-3 w-3 ml-1" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Public Registration quick links */}
        <section className="rounded-lg border border-neutral-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-neutral-900">Public registration flows</h3>
              <p className="text-xs text-neutral-600 mt-0.5">
                Test end-to-end checkout (Test mode), conditional dietary questions, discount codes,
                or joining a sold-out ticket waitlist.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link to="/register/evt-dataops-2027">DataOps Summit 2027</Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link to="/register/evt-riverbend-annual-2027">Riverbend Annual Meeting</Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link to="/register/evt-riverbend-golf-2027">Golf Outing 2027 (Sold out · Waitlist)</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Columns2, FlaskConical, Flag, Lightbulb, Target, FileSearch } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { IDEAS_REGISTRY } from '@/ideas'
import { FLAG_REGISTRY } from './flags'
import { usePrototypeStore } from './store'
import { cn } from '@/lib/utils'
import { ToolkitPage, ToolkitHeader, ToolkitCard } from './ToolkitLayout'

const STATUS_STYLES: Record<string, string> = {
  Concept: 'bg-slate-100 text-slate-700',
  'In Review': 'bg-amber-100 text-amber-900',
  Experiment: 'bg-emerald-100 text-emerald-900',
}

function Insight({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Lightbulb
  label: string
  children: string
}) {
  return (
    <div className="rounded-lg bg-violet-50/60 p-3.5">
      <div className="mb-1.5 flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-wide text-violet-700 uppercase">
        <Icon className="size-3.5" />
        {label}
      </div>
      <p className="text-[0.8125rem] leading-relaxed text-slate-700">{children}</p>
    </div>
  )
}

export function IdeasPage() {
  const navigate = useNavigate()
  const { flags, setFlag, setPersona } = usePrototypeStore()

  return (
    <ToolkitPage width="max-w-5xl">
      <ToolkitHeader
        icon={<FlaskConical />}
        title="Product Ideas & Feature Flags"
        description={
          <>
            All new product ideas live behind feature flags and default to <strong>off</strong> so the
            December 2026 baseline stays faithful. Toggle variants below or compare them side by side.
          </>
        }
        actions={
          <Button
            variant="outline"
            className="border-violet-200 bg-white text-violet-800 hover:bg-violet-50 hover:text-violet-900"
            asChild
          >
            <Link to="/prototype/compare">
              <Columns2 />
              Open Compare view
            </Link>
          </Button>
        }
      />

      <div className="space-y-5">
        {IDEAS_REGISTRY.map((idea) => {
          const flagDef = FLAG_REGISTRY[idea.flagId]
          const currentVal = flags[idea.flagId] ?? flagDef?.defaultValue ?? 'off'
          const isVariant = flagDef?.type === 'variant' && Boolean(flagDef.variants)
          const isOn = isVariant ? currentVal !== 'off' : Boolean(currentVal)
          const switchId = `flag-${idea.flagId}`

          return (
            <ToolkitCard key={idea.id}>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-violet-100 px-6 py-5">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-violet-950">{idea.title}</h2>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                        STATUS_STYLES[idea.status] ?? 'bg-slate-100 text-slate-700',
                      )}
                    >
                      {idea.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-slate-600">
                    <span>
                      Owner: <span className="font-medium text-slate-800">{idea.owner}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
                      <Flag className="size-3" />
                      {idea.flagId}
                    </span>
                  </div>
                </div>

                {!isVariant && (
                  <div className="flex items-center gap-3 rounded-xl border border-violet-100 bg-violet-50/50 px-4 py-2.5">
                    <Label htmlFor={switchId} className="text-sm font-medium text-violet-950">
                      {isOn ? 'Enabled' : 'Off (baseline)'}
                    </Label>
                    <Switch
                      id={switchId}
                      checked={Boolean(currentVal)}
                      onCheckedChange={(checked) => setFlag(idea.flagId, checked)}
                      className="data-checked:bg-violet-600"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-5 px-6 py-5">
                <div className="grid gap-3 md:grid-cols-3">
                  <Insight icon={Target} label="Problem">
                    {idea.problem}
                  </Insight>
                  <Insight icon={Lightbulb} label="Hypothesis">
                    {idea.hypothesis}
                  </Insight>
                  <Insight icon={FileSearch} label="Evidence">
                    {idea.evidence}
                  </Insight>
                </div>

                {isVariant && flagDef.variants && (
                  <div>
                    <div className="mb-2 text-[0.6875rem] font-semibold tracking-wide text-slate-500 uppercase">
                      Variant (applies across the prototype)
                    </div>
                    <div role="radiogroup" aria-label={`${idea.title} variant`} className="grid gap-2.5 sm:grid-cols-3">
                      {flagDef.variants.map((v) => {
                        const selected = currentVal === v.value
                        return (
                          <button
                            key={v.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setFlag(idea.flagId, v.value)}
                            className={cn(
                              'rounded-xl border p-3.5 text-left transition-all focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none',
                              selected
                                ? 'border-violet-600 bg-violet-50 shadow-card ring-1 ring-violet-600'
                                : 'border-slate-200 bg-white hover:border-violet-300 hover:bg-violet-50/40',
                            )}
                          >
                            <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'flex size-4 items-center justify-center rounded-full border-2',
                                  selected ? 'border-violet-600' : 'border-slate-300',
                                )}
                              >
                                {selected && <span className="size-2 rounded-full bg-violet-600" />}
                              </span>
                              {v.label}
                            </span>
                            <span className="mt-1.5 block text-[0.8125rem] leading-snug text-slate-600">
                              {v.description}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-violet-100 pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {idea.feedbackTags.map((tg) => (
                      <span
                        key={tg}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[0.6875rem] text-slate-700"
                      >
                        #{tg}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {idea.surfaces.map((surf) => (
                      <Button
                        key={surf.route}
                        size="sm"
                        className="bg-violet-600 text-white hover:bg-violet-700"
                        onClick={() => {
                          if (surf.persona) setPersona(surf.persona)
                          navigate(surf.route)
                        }}
                      >
                        {surf.label}
                        <ArrowRight />
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </ToolkitCard>
          )
        })}
      </div>
    </ToolkitPage>
  )
}

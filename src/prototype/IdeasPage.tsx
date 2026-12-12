import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Columns2, FlaskConical } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { IDEAS_REGISTRY } from '@/ideas'
import { FLAG_REGISTRY } from './flags'
import { usePrototypeStore } from './store'

export function IdeasPage() {
  const navigate = useNavigate()
  const { flags, setFlag, setPersona } = usePrototypeStore()

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Launcher
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold text-neutral-950 flex items-center gap-2">
              <FlaskConical className="h-6 w-6 text-violet-600" />
              Product Ideas & Feature Flags
            </h1>
            <Badge className="bg-violet-600 text-white border-0 hover:bg-violet-600">
              Prototype tool
            </Badge>
          </div>
          <p className="mt-1 text-sm text-neutral-600">
            All new product ideas live behind feature flags and default to <strong>off</strong> so
            the December 2026 baseline stays faithful. Toggle variants below or compare them side by side.
          </p>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link to="/prototype/compare">
            <Columns2 className="h-4 w-4 mr-1.5 text-violet-600" />
            Open Compare view
          </Link>
        </Button>
      </div>

      <div className="space-y-4">
        {IDEAS_REGISTRY.map((idea) => {
          const flagDef = FLAG_REGISTRY[idea.flagId]
          const currentVal = flags[idea.flagId] ?? flagDef?.defaultValue ?? 'off'

          return (
            <Card key={idea.id} className="border-violet-200/80">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-lg">{idea.title}</CardTitle>
                      <Badge variant="outline" className="font-mono text-xs">
                        {idea.flagId}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {idea.status}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs">Owner: {idea.owner}</CardDescription>
                  </div>

                  {flagDef?.type === 'variant' && flagDef.variants ? (
                    <Select
                      value={String(currentVal)}
                      onValueChange={(v) => setFlag(idea.flagId, v)}
                    >
                      <SelectTrigger className="w-60">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {flagDef.variants.map((v) => (
                          <SelectItem key={v.value} value={v.value}>
                            {v.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Switch
                      checked={Boolean(currentVal)}
                      onCheckedChange={(checked) => setFlag(idea.flagId, checked)}
                    />
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-md bg-neutral-50 border border-neutral-200 p-3">
                    <div className="text-xs font-semibold uppercase text-neutral-500 mb-1">
                      Problem
                    </div>
                    <p className="text-xs text-neutral-700 leading-relaxed">{idea.problem}</p>
                  </div>
                  <div className="rounded-md bg-neutral-50 border border-neutral-200 p-3">
                    <div className="text-xs font-semibold uppercase text-neutral-500 mb-1">
                      Hypothesis
                    </div>
                    <p className="text-xs text-neutral-700 leading-relaxed">{idea.hypothesis}</p>
                  </div>
                  <div className="rounded-md bg-neutral-50 border border-neutral-200 p-3">
                    <div className="text-xs font-semibold uppercase text-neutral-500 mb-1">
                      Evidence
                    </div>
                    <p className="text-xs text-neutral-700 leading-relaxed">{idea.evidence}</p>
                  </div>
                </div>

                {flagDef?.variants && (
                  <div className="grid gap-2 sm:grid-cols-3">
                    {flagDef.variants.map((v) => (
                      <div
                        key={v.value}
                        className={`rounded-md border p-2.5 text-xs ${
                          currentVal === v.value
                            ? 'border-violet-500 bg-violet-50/70'
                            : 'border-neutral-200'
                        }`}
                      >
                        <div className="font-semibold text-neutral-900">{v.label}</div>
                        <div className="text-neutral-600 mt-0.5">{v.description}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {idea.feedbackTags.map((tg) => (
                      <Badge key={tg} variant="secondary" className="text-[11px] font-mono">
                        #{tg}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {idea.surfaces.map((surf) => (
                      <Button
                        key={surf.route}
                        size="sm"
                        variant="outline"
                        className="border-violet-300 text-violet-800 hover:bg-violet-50"
                        onClick={() => {
                          if (surf.persona) setPersona(surf.persona)
                          navigate(surf.route)
                        }}
                      >
                        {surf.label}
                        <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

import { useState } from 'react'
import {
  Bug,
  ChevronDown,
  CircleHelp,
  Copy,
  Download,
  ExternalLink,
  Lightbulb,
  MapPin,
  MessageSquarePlus,
  MessageSquareText,
  SmilePlus,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { EmptyState } from '@/components/shared/StateViews'
import { usePrototypeStore, type FeedbackEntry, type FeedbackType } from './store'
import { PERSONAS } from './personas'
import { SCENARIOS } from '@/mocks/scenarios'
import { downloadCsv } from '@/lib/csv'
import { triggerFileDownload } from '@/lib/format'
import { formatEventDateTimeFull } from '@/lib/time'
import { cn } from '@/lib/utils'
import { ToolkitPage, ToolkitHeader, ToolkitCard } from './ToolkitLayout'

const FEEDBACK_REPO = import.meta.env.VITE_FEEDBACK_REPO as string | undefined

const TYPE_META: Record<FeedbackType, { label: string; icon: LucideIcon; chip: string }> = {
  reaction: { label: 'Reaction', icon: SmilePlus, chip: 'bg-violet-100 text-violet-900' },
  idea: { label: 'Idea', icon: Lightbulb, chip: 'bg-amber-100 text-amber-900' },
  question: { label: 'Question', icon: CircleHelp, chip: 'bg-sky-100 text-sky-900' },
  bug: { label: 'Bug', icon: Bug, chip: 'bg-rose-100 text-rose-900' },
}

const FILTERS: { value: string; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'reaction', label: 'Reactions' },
  { value: 'idea', label: 'Ideas' },
  { value: 'question', label: 'Questions' },
  { value: 'bug', label: 'Bugs' },
]

function toMarkdown(entries: FeedbackEntry[]): string {
  const lines = ['# EventFlow Prototype Feedback', '']
  for (const e of entries) {
    lines.push(`## [${e.type.toUpperCase()}] ${e.reviewerName} — ${e.route}`)
    lines.push('')
    lines.push(e.comment)
    lines.push('')
    if (e.wouldHelp) lines.push(`- **Would this help you?:** ${e.wouldHelp.replace('_', ' ')}`)
    lines.push(`- **Persona:** ${PERSONAS[e.personaId].name} (${PERSONAS[e.personaId].shortLabel})`)
    lines.push(`- **Event:** ${e.eventId} | **Scenario:** ${SCENARIOS[e.scenarioId].name}`)
    lines.push(`- **Demo clock:** ${formatEventDateTimeFull(e.clockIso, 'America/Chicago')}`)
    lines.push(`- **Flags:** ${JSON.stringify(e.activeFlags)}`)
    if (e.pin) lines.push(`- **Pin:** #${e.pin.number} at (${Math.round(e.pin.xPct)}%, ${Math.round(e.pin.yPct)}%)`)
    lines.push('')
  }
  return lines.join('\n')
}

function buildGithubIssueUrl(entry: FeedbackEntry, repo: string): string {
  const title = `[Feedback: ${entry.type}] ${entry.comment.slice(0, 60)}`
  const body = toMarkdown([entry])
  const sp = new URLSearchParams({
    title,
    body,
    labels: 'feedback',
  })
  return `https://github.com/${repo}/issues/new?${sp.toString()}`
}

export function FeedbackPage() {
  const { feedbackEntries, deleteFeedback, setFeedbackOpen } = usePrototypeStore()
  const [typeFilter, setTypeFilter] = useState('all')

  const filtered = feedbackEntries.filter((f) =>
    typeFilter === 'all' ? true : f.type === typeFilter,
  )

  const countFor = (value: string) =>
    value === 'all' ? feedbackEntries.length : feedbackEntries.filter((f) => f.type === value).length

  const handleCopyMarkdown = async () => {
    const md = toMarkdown(filtered)
    try {
      await navigator.clipboard.writeText(md)
      toast.success('Copied Markdown feedback report to clipboard')
    } catch {
      triggerFileDownload(md, 'eventflow-feedback.md', 'text/markdown')
    }
  }

  const handleExportMd = () => {
    triggerFileDownload(toMarkdown(filtered), 'eventflow-feedback.md', 'text/markdown')
  }

  const handleExportJson = () => {
    triggerFileDownload(
      JSON.stringify(filtered, null, 2),
      'eventflow-feedback.json',
      'application/json',
    )
  }

  const handleExportCsv = () => {
    downloadCsv(
      filtered.map((e) => ({
        id: e.id,
        reviewer: e.reviewerName,
        type: e.type,
        would_help: e.wouldHelp,
        comment: e.comment,
        route: e.route,
        persona: e.personaId,
        event: e.eventId,
        scenario: e.scenarioId,
        clock: e.clockIso,
        flags: JSON.stringify(e.activeFlags),
      })),
      'eventflow-feedback.csv',
    )
  }

  const empty = filtered.length === 0

  return (
    <ToolkitPage width="max-w-4xl">
      <ToolkitHeader
        icon={<MessageSquareText />}
        title="Feedback"
        description="Review and export comments captured during PM walkthroughs and stakeholder feedback sessions."
        actions={
          <>
            <Button
              variant="outline"
              className="border-violet-200 bg-white text-violet-800 hover:bg-violet-50 hover:text-violet-900"
              disabled={empty}
              onClick={() => void handleCopyMarkdown()}
            >
              <Copy />
              Copy MD
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="border-violet-200 bg-white text-violet-800 hover:bg-violet-50 hover:text-violet-900"
                  disabled={empty}
                >
                  <Download />
                  Export
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={handleExportMd}>Markdown (.md)</DropdownMenuItem>
                <DropdownMenuItem onSelect={handleExportCsv}>CSV</DropdownMenuItem>
                <DropdownMenuItem onSelect={handleExportJson}>JSON</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button className="bg-violet-600 text-white hover:bg-violet-700" onClick={() => setFeedbackOpen(true)}>
              <MessageSquarePlus />
              Add feedback
            </Button>
          </>
        }
      />

      {feedbackEntries.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <ToggleGroup
            type="single"
            value={typeFilter}
            onValueChange={(v) => v && setTypeFilter(v)}
            aria-label="Filter feedback by type"
            spacing={1}
            className="flex-wrap"
          >
            {FILTERS.map((f) => (
              <ToggleGroupItem
                key={f.value}
                value={f.value}
                className="h-8 rounded-full border border-violet-200 bg-white px-3 text-[0.8125rem] text-violet-900 hover:bg-violet-50 data-[state=on]:border-violet-600 data-[state=on]:bg-violet-600 data-[state=on]:text-white"
              >
                {f.label} <span className="tabular opacity-80">{countFor(f.value)}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="text-[0.8125rem] text-slate-600" aria-live="polite">
            Showing {filtered.length} of {feedbackEntries.length}
          </p>
        </div>
      )}

      {empty ? (
        <EmptyState
          icon={<MessageSquareText />}
          title={feedbackEntries.length === 0 ? 'No feedback captured yet' : 'No feedback of this type'}
          description={
            feedbackEntries.length === 0
              ? 'Use Capture feedback from the violet prototype bar on any screen to log reactions, ideas, questions, or bugs. Each entry keeps its route, persona, demo clock and flags.'
              : 'Try another filter to see the rest of the captured feedback.'
          }
          action={
            feedbackEntries.length === 0 ? (
              <Button className="bg-violet-600 text-white hover:bg-violet-700" onClick={() => setFeedbackOpen(true)}>
                <MessageSquarePlus />
                Capture feedback
              </Button>
            ) : (
              <Button variant="outline" onClick={() => setTypeFilter('all')}>
                Show all feedback
              </Button>
            )
          }
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((e) => {
            const meta = TYPE_META[e.type]
            const Icon = meta.icon
            return (
              <li key={e.id}>
                <ToolkitCard>
                  <article className="space-y-3 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
                            meta.chip,
                          )}
                        >
                          <Icon className="size-3.5" />
                          {meta.label}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">{e.reviewerName}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {FEEDBACK_REPO && (
                          <Button variant="outline" size="sm" asChild>
                            <a href={buildGithubIssueUrl(e, FEEDBACK_REPO)} target="_blank" rel="noreferrer">
                              <ExternalLink />
                              Open GitHub issue
                            </a>
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Delete feedback entry"
                          className="text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => deleteFeedback(e.id)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </div>

                    <p className="text-[0.9375rem] leading-relaxed whitespace-pre-line text-slate-800">
                      {e.comment}
                    </p>

                    {(e.wouldHelp || e.pin || e.ideaTags.length > 0) && (
                      <div className="flex flex-wrap gap-1.5">
                        {e.wouldHelp && (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            Would help: {e.wouldHelp.replace('_', ' ')}
                          </span>
                        )}
                        {e.pin && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                            <MapPin className="size-3" />
                            Pin #{e.pin.number}
                          </span>
                        )}
                        {e.ideaTags.map((t) => (
                          <span
                            key={t}
                            className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[0.6875rem] text-slate-700"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}

                    <dl className="grid gap-x-6 gap-y-1 border-t border-violet-100 pt-3 text-xs text-slate-600 sm:grid-cols-2">
                      <div className="flex gap-1.5">
                        <dt className="text-slate-500">Route</dt>
                        <dd className="min-w-0 truncate font-mono text-slate-800">{e.route}</dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt className="text-slate-500">Persona</dt>
                        <dd className="text-slate-800">{PERSONAS[e.personaId].name}</dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt className="text-slate-500">Scenario</dt>
                        <dd className="text-slate-800">{SCENARIOS[e.scenarioId].name}</dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt className="text-slate-500">Clock</dt>
                        <dd className="tabular text-slate-800">
                          {formatEventDateTimeFull(e.clockIso, 'America/Chicago')}
                        </dd>
                      </div>
                    </dl>
                  </article>
                </ToolkitCard>
              </li>
            )
          })}
        </ul>
      )}
    </ToolkitPage>
  )
}

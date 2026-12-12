import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Copy,
  Download,
  ExternalLink,
  MessageSquareText,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EmptyState } from '@/components/shared/StateViews'
import { usePrototypeStore, type FeedbackEntry } from './store'
import { PERSONAS } from './personas'
import { SCENARIOS } from '@/mocks/scenarios'
import { downloadCsv } from '@/lib/csv'
import { triggerFileDownload } from '@/lib/format'
import { formatEventDateTimeFull } from '@/lib/time'

const FEEDBACK_REPO = import.meta.env.VITE_FEEDBACK_REPO as string | undefined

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
            <h1 className="text-2xl font-semibold text-neutral-950">Feedback</h1>
            <Badge className="bg-violet-600 text-white border-0 hover:bg-violet-600">
              Prototype tool
            </Badge>
          </div>
          <p className="mt-1 text-sm text-neutral-600">
            Review and export comments captured during PM walkthroughs and stakeholder feedback sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="reaction">Reaction</SelectItem>
              <SelectItem value="idea">Idea</SelectItem>
              <SelectItem value="question">Question</SelectItem>
              <SelectItem value="bug">Bug</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline" size="sm" disabled={filtered.length === 0} onClick={() => void handleCopyMarkdown()}>
            <Copy className="h-3.5 w-3.5 mr-1.5" />
            Copy MD
          </Button>
          <Button variant="outline" size="sm" disabled={filtered.length === 0} onClick={handleExportMd}>
            <Download className="h-3.5 w-3.5 mr-1.5" />
            MD
          </Button>
          <Button variant="outline" size="sm" disabled={filtered.length === 0} onClick={handleExportCsv}>
            CSV
          </Button>
          <Button variant="outline" size="sm" disabled={filtered.length === 0} onClick={handleExportJson}>
            JSON
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<MessageSquareText className="h-8 w-8 text-neutral-400" />}
          title="No feedback captured yet"
          description="Click the Feedback button in the violet prototype bar on any screen to log reactions, ideas, questions, or bugs."
          action={
            <Button
              size="sm"
              className="bg-violet-600 hover:bg-violet-700 text-white"
              onClick={() => setFeedbackOpen(true)}
            >
              Add feedback
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((e) => (
            <Card key={e.id}>
              <CardContent className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="capitalize border-violet-300 text-violet-800 bg-violet-50">
                      {e.type}
                    </Badge>
                    {e.wouldHelp && (
                      <Badge variant="secondary" className="text-xs">
                        Would help: {e.wouldHelp.replace('_', ' ')}
                      </Badge>
                    )}
                    {e.pin && (
                      <Badge variant="secondary" className="text-xs">
                        Pin #{e.pin.number}
                      </Badge>
                    )}
                    <span className="text-sm font-semibold text-neutral-900">{e.reviewerName}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {FEEDBACK_REPO && (
                      <Button variant="outline" size="xs" asChild>
                        <a
                          href={buildGithubIssueUrl(e, FEEDBACK_REPO)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ExternalLink className="h-3 w-3 mr-1" />
                          Open GitHub issue
                        </a>
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Delete feedback entry"
                      onClick={() => deleteFeedback(e.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-neutral-400 hover:text-red-600" />
                    </Button>
                  </div>
                </div>

                <p className="text-sm text-neutral-800 whitespace-pre-line">{e.comment}</p>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-500 pt-1 border-t border-neutral-100">
                  <span>Route: <code className="font-mono">{e.route}</code></span>
                  <span>Persona: {PERSONAS[e.personaId].name}</span>
                  <span>Scenario: {SCENARIOS[e.scenarioId].name}</span>
                  <span>Clock: {formatEventDateTimeFull(e.clockIso, 'America/Chicago')}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

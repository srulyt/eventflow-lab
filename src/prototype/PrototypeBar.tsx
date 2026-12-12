import { Link } from 'react-router-dom'
import {
  Clock,
  FlaskConical,
  Link2,
  Mail,
  MessageSquarePlus,
  Play,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { usePrototypeStore } from './store'
import { PERSONAS } from './personas'
import { SCENARIOS } from '@/mocks/scenarios'
import { isFlagEnabled } from './flags'
import { formatEventDateTimeFull } from '@/lib/time'
import { buildShareableUrl } from './url-state'

export function PrototypeBar() {
  const {
    personaId,
    eventId,
    clockIso,
    clockPlaying,
    scenarioId,
    flags,
    presentationMode,
    setDemoPanelOpen,
    setFeedbackOpen,
  } = usePrototypeStore()

  if (presentationMode) return null

  const persona = PERSONAS[personaId]
  const scenario = SCENARIOS[scenarioId]
  const activeFlagCount = Object.keys(flags).filter((k) => isFlagEnabled(flags, k)).length

  const handleCopyLink = async () => {
    const shareUrl = buildShareableUrl({
      personaId,
      eventId,
      clockIso,
      scenarioId,
      flags,
    })
    try {
      await navigator.clipboard.writeText(shareUrl)
      toast.success('Shareable prototype link copied to clipboard')
    } catch {
      toast.info('Shareable link ready', { description: shareUrl })
    }
  }

  return (
    <div
      data-testid="prototype-bar"
      className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 border-b border-violet-700/60 bg-violet-950 px-3 py-1.5 text-xs text-violet-100"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 font-medium text-white hover:text-violet-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded px-1"
        >
          <Badge className="bg-violet-600 text-white hover:bg-violet-600 border-0 px-1.5 py-0 text-[10px] uppercase tracking-wider">
            Prototype
          </Badge>
          <span className="hidden sm:inline">EventFlow prototype · fictional data</span>
        </Link>

        <span className="text-violet-500 hidden md:inline">|</span>

        <span className="inline-flex items-center gap-1 rounded bg-violet-900/80 px-2 py-0.5 text-violet-100">
          <span className="text-violet-300">Persona:</span>
          <strong className="font-medium text-white">{persona.name}</strong>
          <span className="hidden lg:inline text-violet-300">({persona.shortLabel})</span>
        </span>

        <span className="inline-flex items-center gap-1 rounded bg-violet-900/80 px-2 py-0.5 text-violet-100">
          <Clock className="h-3 w-3 text-violet-300" />
          <span>{formatEventDateTimeFull(clockIso, 'America/Chicago')}</span>
          {clockPlaying && (
            <span className="ml-1 inline-flex items-center gap-0.5 text-[10px] text-emerald-300">
              <Play className="h-2.5 w-2.5 fill-current" /> 60×
            </span>
          )}
        </span>

        <span className="hidden xl:inline-flex items-center gap-1 rounded bg-violet-900/80 px-2 py-0.5 text-violet-200">
          <span>Scenario: {scenario?.name}</span>
        </span>

        {activeFlagCount > 0 && (
          <Link
            to="/prototype/ideas"
            className="inline-flex items-center gap-1 rounded bg-violet-600/80 px-2 py-0.5 font-medium text-white hover:bg-violet-600"
          >
            <Sparkles className="h-3 w-3" />
            {activeFlagCount} {activeFlagCount === 1 ? 'flag' : 'flags'} active
          </Link>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="xs"
          asChild
          className="h-6 text-violet-100 hover:bg-violet-800 hover:text-white"
        >
          <Link to="/prototype/outbox" aria-label="Outbox">
            <Mail className="h-3 w-3" />
            <span className="hidden md:inline">Outbox</span>
          </Link>
        </Button>

        <Button
          variant="ghost"
          size="xs"
          asChild
          className="h-6 text-violet-100 hover:bg-violet-800 hover:text-white"
        >
          <Link to="/prototype/ideas" aria-label="Ideas">
            <FlaskConical className="h-3 w-3" />
            <span className="hidden md:inline">Ideas</span>
          </Link>
        </Button>

        <Button
          variant="ghost"
          size="xs"
          className="h-6 text-violet-100 hover:bg-violet-800 hover:text-white"
          onClick={() => setFeedbackOpen(true)}
        >
          <MessageSquarePlus className="h-3 w-3" />
          <span>Feedback</span>
        </Button>

        <Button
          variant="ghost"
          size="xs"
          className="h-6 text-violet-100 hover:bg-violet-800 hover:text-white"
          onClick={handleCopyLink}
          aria-label="Copy link"
        >
          <Link2 className="h-3 w-3" />
          <span className="hidden sm:inline">Copy link</span>
        </Button>

        <Button
          size="xs"
          className="h-6 bg-violet-600 text-white hover:bg-violet-500"
          onClick={() => setDemoPanelOpen(true)}
        >
          <SlidersHorizontal className="h-3 w-3" />
          <span>Demo panel</span>
          <kbd className="ml-1 hidden rounded bg-violet-800 px-1 text-[10px] text-violet-200 sm:inline">
            ⇧D
          </kbd>
        </Button>
      </div>
    </div>
  )
}

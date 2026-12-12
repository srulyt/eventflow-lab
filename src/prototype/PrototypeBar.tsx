import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { usePrototypeStore } from './store'
import { PERSONAS, type PersonaDefinition } from './personas'
import { SCENARIOS } from '@/mocks/scenarios'
import { isFlagEnabled } from './flags'
import { formatEventDateTimeFull } from '@/lib/time'
import { initialsFromName } from '@/lib/format'
import { buildShareableUrl } from './url-state'
import { cn } from '@/lib/utils'

const BAR_HEIGHT = '2.5rem'

/** The bar names who the current screen is "for", so a portal screen never says "Nina". */
function useViewingAs(fallback: PersonaDefinition): { name: string; detail: string } {
  const { pathname } = useLocation()
  if (pathname.startsWith('/portal')) {
    return { name: PERSONAS.attendee.name, detail: 'Attendee' }
  }
  if (pathname.startsWith('/staff')) {
    return { name: PERSONAS.staff.name, detail: 'Door staff' }
  }
  if (pathname.startsWith('/register')) {
    return { name: 'Public visitor', detail: 'No sign-in' }
  }
  if (pathname.startsWith('/organizer')) {
    const small = pathname.includes('riverbend')
    const persona = small ? PERSONAS['organizer-small'] : fallback.id.startsWith('organizer') ? fallback : PERSONAS['organizer-enterprise']
    return { name: persona.name, detail: persona.shortLabel }
  }
  if (pathname === '/') return { name: 'Choose a persona', detail: 'Launcher' }
  return { name: fallback.name, detail: fallback.shortLabel }
}

function BarIconButton({
  label,
  children,
  to,
  onClick,
  hideOnPhone = false,
}: {
  label: string
  children: React.ReactNode
  to?: string
  onClick?: () => void
  hideOnPhone?: boolean
}) {
  const className =
    (hideOnPhone ? 'hidden sm:inline-flex ' : 'inline-flex ') +
    'size-7 items-center justify-center rounded-md text-violet-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:outline-none [&_svg]:size-4'
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {to ? (
          <Link to={to} aria-label={label} className={className}>
            {children}
          </Link>
        ) : (
          <button type="button" aria-label={label} className={className} onClick={onClick}>
            {children}
          </button>
        )}
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  )
}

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

  const viewingAs = useViewingAs(PERSONAS[personaId])

  useEffect(() => {
    document.documentElement.style.setProperty('--proto-offset', presentationMode ? '0px' : BAR_HEIGHT)
  }, [presentationMode])

  if (presentationMode) return null

  const scenario = SCENARIOS[scenarioId]
  const activeFlagCount = Object.keys(flags).filter((k) => isFlagEnabled(flags, k)).length

  const handleCopyLink = async () => {
    const shareUrl = buildShareableUrl({ personaId, eventId, clockIso, scenarioId, flags })
    try {
      await navigator.clipboard.writeText(shareUrl)
      toast.success('Shareable prototype link copied to clipboard')
    } catch {
      toast.info('Shareable link ready', { description: shareUrl })
    }
  }

  const chip = 'inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-violet-100'

  return (
    <div
      data-testid="prototype-bar"
      style={{ height: BAR_HEIGHT }}
      className="sticky top-0 z-50 flex items-center justify-between gap-2 border-b border-black/20 bg-[#24123F] px-2 text-xs text-violet-100 sm:px-3"
    >
      <div className="flex min-w-0 items-center gap-1 sm:gap-2">
        <Link
          to="/"
          className="inline-flex shrink-0 items-center gap-2 rounded-md px-1.5 py-1 font-medium text-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:outline-none"
        >
          <span className="rounded bg-violet-500 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
            Prototype
          </span>
          <span className="hidden text-violet-200 lg:inline">Fictional data</span>
        </Link>

        <span aria-hidden="true" className="hidden h-4 w-px bg-white/15 sm:block" />

        <span className={cn(chip, 'min-w-0 shrink-0 sm:shrink')} title={`${viewingAs.name} · ${viewingAs.detail}`}>
          <span className="sr-only">Persona:</span>
          <span
            aria-hidden="true"
            className="flex size-5 shrink-0 items-center justify-center rounded-full bg-violet-400/30 text-[9px] font-bold text-white"
          >
            {viewingAs.name === 'Choose a persona' ? '?' : initialsFromName(viewingAs.name)}
          </span>
          <span className="hidden max-w-44 truncate font-medium text-white sm:inline">{viewingAs.name}</span>
          <span className="hidden text-violet-300 xl:inline">· {viewingAs.detail}</span>
        </span>

        <button
          type="button"
          onClick={() => setDemoPanelOpen(true)}
          className={cn(chip, 'shrink-0 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:outline-none')}
          aria-label={`Demo clock ${formatEventDateTimeFull(clockIso, 'America/Chicago')}. Open Demo panel`}
        >
          <Clock className="size-3.5 text-violet-300" />
          <span className="tabular hidden sm:inline">{formatEventDateTimeFull(clockIso, 'America/Chicago')}</span>
          {clockPlaying && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-300">
              <Play className="size-2.5 fill-current" /> 60×
            </span>
          )}
        </button>

        {scenario && (
          <span className={cn(chip, 'hidden text-violet-200 2xl:inline-flex')}>Scenario: {scenario.name}</span>
        )}

        {activeFlagCount > 0 && (
          <Link
            to="/prototype/ideas"
            className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-violet-500 px-2 font-semibold text-white hover:bg-violet-400"
          >
            <Sparkles className="size-3" />
            {activeFlagCount} {activeFlagCount === 1 ? 'flag' : 'flags'}
            <span className="hidden sm:inline">&nbsp;active</span>
          </Link>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <BarIconButton label="Outbox" to="/prototype/outbox" hideOnPhone>
          <Mail />
        </BarIconButton>
        <BarIconButton label="Ideas" to="/prototype/ideas" hideOnPhone>
          <FlaskConical />
        </BarIconButton>
        <BarIconButton label="Feedback" onClick={() => setFeedbackOpen(true)}>
          <MessageSquarePlus />
        </BarIconButton>
        <BarIconButton label="Copy link" onClick={handleCopyLink} hideOnPhone>
          <Link2 />
        </BarIconButton>
        <button
          type="button"
          onClick={() => setDemoPanelOpen(true)}
          className="ml-1 inline-flex h-7 items-center gap-1.5 rounded-md bg-violet-500 px-2.5 font-semibold text-white transition-colors hover:bg-violet-400 focus-visible:ring-2 focus-visible:ring-violet-200 focus-visible:outline-none"
        >
          <SlidersHorizontal className="size-3.5" />
          <span>Demo panel</span>
          <kbd className="hidden rounded bg-black/20 px-1 font-sans text-[10px] text-violet-100 md:inline">⇧D</kbd>
        </button>
      </div>
    </div>
  )
}

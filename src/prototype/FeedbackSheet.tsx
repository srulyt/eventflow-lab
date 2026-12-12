import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Bug,
  CircleHelp,
  Lightbulb,
  MapPin,
  MessageSquarePlus,
  SmilePlus,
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
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  type FeedbackType,
  type HelpfulnessAnswer,
  usePrototypeStore,
} from './store'
import { PERSONAS } from './personas'
import { SCENARIOS } from '@/mocks/scenarios'
import { isFlagEnabled } from './flags'
import { formatEventDateTimeFull } from '@/lib/time'

const TYPE_OPTIONS: { value: FeedbackType; label: string; icon: LucideIcon }[] = [
  { value: 'reaction', label: 'Reaction', icon: SmilePlus },
  { value: 'idea', label: 'Idea', icon: Lightbulb },
  { value: 'question', label: 'Question', icon: CircleHelp },
  { value: 'bug', label: 'Bug', icon: Bug },
]

const HELP_OPTIONS = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'not_sure', label: 'Not sure' },
] as const

const chipItem =
  'rounded-lg border border-slate-200 bg-white text-slate-800 hover:bg-violet-50 data-[state=on]:border-violet-600 data-[state=on]:bg-violet-600 data-[state=on]:text-white'

export function FeedbackSheet() {
  const location = useLocation()
  const {
    feedbackOpen,
    setFeedbackOpen,
    reviewerName,
    personaId,
    eventId,
    clockIso,
    scenarioId,
    flags,
    feedbackEntries,
    pendingPin,
    setPinMode,
    setPendingPin,
    addFeedback,
  } = usePrototypeStore()

  const [name, setName] = useState(reviewerName)
  const [type, setType] = useState<FeedbackType>('reaction')
  const [comment, setComment] = useState('')
  const [wouldHelp, setWouldHelp] = useState<HelpfulnessAnswer>('')

  const activeFlagIds = Object.keys(flags).filter((k) => isFlagEnabled(flags, k))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim()) {
      toast.error('Please enter a comment')
      return
    }
    const nextPinNumber = 1 + Math.max(0, ...feedbackEntries
      .filter((f) => f.pin?.route === location.pathname)
      .map((f) => f.pin?.number ?? 0))

    addFeedback({
      reviewerName: name.trim() || 'Anonymous reviewer',
      type,
      comment: comment.trim(),
      wouldHelp,
      route: location.pathname,
      ideaTags: activeFlagIds,
      pin: pendingPin
        ? {
            number: nextPinNumber,
            xPct: pendingPin.xPct,
            yPct: pendingPin.yPct,
            route: pendingPin.route,
          }
        : undefined,
    })
    setComment('')
    setWouldHelp('')
    setFeedbackOpen(false)
    toast.success('Feedback saved with captured prototype context')
  }

  const contextRows: { label: string; value: React.ReactNode }[] = [
    { label: 'Route', value: <code className="font-mono">{location.pathname}</code> },
    { label: 'Persona', value: `${PERSONAS[personaId].name} (${PERSONAS[personaId].shortLabel})` },
    { label: 'Event', value: eventId },
    { label: 'Scenario', value: SCENARIOS[scenarioId].name },
    { label: 'Clock', value: formatEventDateTimeFull(clockIso, 'America/Chicago') },
    { label: 'Flags', value: activeFlagIds.length > 0 ? activeFlagIds.join(', ') : 'None (baseline)' },
  ]

  return (
    <Sheet open={feedbackOpen} onOpenChange={setFeedbackOpen}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full gap-0 border-l border-violet-300 bg-[#FBFAFD] p-0 sm:max-w-md"
      >
        <SheetHeader className="shrink-0 gap-1 bg-[#24123F] px-5 py-4 text-violet-50">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.6875rem] font-semibold tracking-wide text-violet-300 uppercase">
              Prototype feedback
            </span>
            <div className="flex items-center gap-1">
              <Link
                to="/prototype/feedback"
                onClick={() => setFeedbackOpen(false)}
                className="rounded px-1.5 py-0.5 text-xs text-violet-200 underline-offset-2 hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:outline-none"
              >
                View all ({feedbackEntries.length})
              </Link>
              <SheetClose asChild>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Close feedback"
                  className="text-violet-200 hover:bg-white/10 hover:text-white"
                >
                  <X />
                </Button>
              </SheetClose>
            </div>
          </div>
          <SheetTitle className="flex items-center gap-2 text-lg font-semibold text-white">
            <MessageSquarePlus className="size-4.5" />
            Capture feedback
          </SheetTitle>
          <SheetDescription className="text-[0.8125rem] text-violet-200">
            Automatically attaches route, persona, event, demo clock, scenario, and active flags.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <div className="space-y-2">
              <Label id="fb-type-label">What kind of feedback?</Label>
              <ToggleGroup
                type="single"
                value={type}
                onValueChange={(v) => v && setType(v as FeedbackType)}
                aria-labelledby="fb-type-label"
                spacing={1.5}
                className="grid w-full grid-cols-4"
              >
                {TYPE_OPTIONS.map((o) => (
                  <ToggleGroupItem
                    key={o.value}
                    value={o.value}
                    className={`${chipItem} h-auto flex-col gap-1 py-2.5 text-xs`}
                  >
                    <o.icon className="size-4" />
                    {o.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fb-comment">Comment</Label>
              <Textarea
                id="fb-comment"
                required
                rows={5}
                className="bg-white"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What stood out? What felt confusing or useful?"
              />
            </div>

            <div className="space-y-2">
              <Label id="fb-help-label">Would this help you? (optional)</Label>
              <ToggleGroup
                type="single"
                value={wouldHelp}
                onValueChange={(v) => setWouldHelp((v || '') as HelpfulnessAnswer)}
                aria-labelledby="fb-help-label"
                spacing={1.5}
                className="grid w-full grid-cols-3"
              >
                {HELP_OPTIONS.map((opt) => (
                  <ToggleGroupItem key={opt.value} value={opt.value} className={`${chipItem} h-9 text-sm`}>
                    {opt.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            {/* Optional pin */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-violet-200 bg-violet-50/70 px-3.5 py-3">
              <div className="flex items-center gap-2.5 text-[0.8125rem] text-violet-950">
                <MapPin aria-hidden="true" className="size-4 shrink-0 text-violet-600" />
                {pendingPin
                  ? `Pinned at (${Math.round(pendingPin.xPct)}%, ${Math.round(pendingPin.yPct)}%)`
                  : 'Optionally drop a numbered pin on the screen'}
              </div>
              {pendingPin ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => setPendingPin(null)}>
                  Clear pin
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 border-violet-300 bg-white text-violet-800 hover:bg-violet-50"
                  onClick={() => {
                    setFeedbackOpen(false)
                    setPinMode(true)
                    toast.info('Click anywhere on the screen to drop a feedback pin')
                  }}
                >
                  <MapPin />
                  Drop pin
                </Button>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fb-name">Your name (remembered between entries)</Label>
              <Input
                id="fb-name"
                className="bg-white"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex Rivera"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="mb-2 text-[0.6875rem] font-semibold tracking-wide text-slate-500 uppercase">
                Auto-captured context
              </div>
              <dl className="space-y-1 text-xs">
                {contextRows.map((r) => (
                  <div key={r.label} className="grid grid-cols-[4.5rem_1fr] gap-2">
                    <dt className="text-slate-500">{r.label}</dt>
                    <dd className="min-w-0 break-words text-slate-800">{r.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t border-violet-100 bg-white px-5 py-3.5">
            <Button type="button" variant="outline" onClick={() => setFeedbackOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-violet-600 text-white hover:bg-violet-700">
              Save feedback
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}

export function FeedbackPinOverlay() {
  const location = useLocation()
  const {
    presentationMode,
    pinMode,
    setPinMode,
    setPendingPin,
    setFeedbackOpen,
    feedbackEntries,
  } = usePrototypeStore()
  const captureRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (pinMode) captureRef.current?.focus()
  }, [pinMode])

  if (presentationMode) return null

  const routePins = feedbackEntries.filter((f) => f.pin && f.pin.route === location.pathname)

  return (
    <>
      {/* Existing numbered pins on current route */}
      {routePins.map((entry) =>
        entry.pin ? (
          <button
            key={entry.id}
            type="button"
            title={`#${entry.pin.number} (${entry.reviewerName}): ${entry.comment}`}
            aria-label={`Feedback pin ${entry.pin.number} by ${entry.reviewerName}`}
            onClick={() => toast(`Pin #${entry.pin!.number} — ${entry.reviewerName}`, { description: entry.comment })}
            style={{
              left: `${entry.pin.xPct}%`,
              top: `${entry.pin.yPct}%`,
            }}
            className="fixed z-40 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-violet-600 text-xs font-bold text-white shadow-pop transition hover:scale-110 focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:outline-none"
          >
            {entry.pin.number}
          </button>
        ) : null,
      )}

      {/* Click-capture overlay when dropping a new pin */}
      {pinMode && (
        <div
          ref={captureRef}
          role="button"
          tabIndex={0}
          aria-label="Click anywhere to place a feedback pin"
          onClick={(e) => {
            const xPct = (e.clientX / window.innerWidth) * 100
            const yPct = (e.clientY / window.innerHeight) * 100
            setPendingPin({ xPct, yPct, route: location.pathname })
            setPinMode(false)
            setFeedbackOpen(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setPinMode(false)
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setPendingPin({ xPct: 50, yPct: 50, route: location.pathname })
              setPinMode(false)
              setFeedbackOpen(true)
            }
          }}
          className="fixed inset-0 z-50 flex cursor-crosshair items-start justify-center bg-violet-950/15 pt-14 backdrop-blur-[1px] focus-visible:outline-none"
        >
          <div className="flex items-center gap-2 rounded-full bg-[#24123F] px-4 py-2 text-xs font-medium text-white shadow-pop">
            <MapPin className="size-3.5 text-violet-300" />
            Click to drop a pin, press Enter to pin the center, or press Esc to cancel.
          </div>
        </div>
      )}
    </>
  )
}

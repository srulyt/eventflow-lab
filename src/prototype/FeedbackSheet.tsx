import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MapPin, MessageSquarePlus } from 'lucide-react'
import { toast } from 'sonner'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  type FeedbackType,
  type HelpfulnessAnswer,
  usePrototypeStore,
} from './store'
import { PERSONAS } from './personas'
import { SCENARIOS } from '@/mocks/scenarios'
import { isFlagEnabled } from './flags'
import { formatEventDateTimeFull } from '@/lib/time'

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

  return (
    <Sheet open={feedbackOpen} onOpenChange={setFeedbackOpen}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto border-l-2 border-violet-500 p-0">
        <SheetHeader className="bg-violet-950 px-5 py-4 text-violet-50">
          <div className="flex items-center justify-between">
            <Badge className="bg-violet-600 text-white border-0 text-[10px] uppercase">
              Prototype Feedback
            </Badge>
            <Link
              to="/prototype/feedback"
              onClick={() => setFeedbackOpen(false)}
              className="text-xs text-violet-200 hover:text-white underline"
            >
              View all ({feedbackEntries.length})
            </Link>
          </div>
          <SheetTitle className="text-white text-base mt-1 flex items-center gap-1.5">
            <MessageSquarePlus className="h-4 w-4" />
            Capture feedback
          </SheetTitle>
          <SheetDescription className="text-violet-200 text-xs">
            Automatically attaches route, persona, event, demo clock, scenario, and active flags.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Optional pin */}
          <div className="flex items-center justify-between rounded-md border border-violet-200 bg-violet-50/70 px-3 py-2">
            <div className="text-xs text-violet-900">
              {pendingPin
                ? `Pinned at (${Math.round(pendingPin.xPct)}%, ${Math.round(pendingPin.yPct)}%)`
                : 'Optionally drop a numbered pin on the screen'}
            </div>
            {pendingPin ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setPendingPin(null)}
              >
                Clear pin
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="border-violet-300 text-violet-800"
                onClick={() => {
                  setFeedbackOpen(false)
                  setPinMode(true)
                  toast.info('Click anywhere on the screen to drop a feedback pin')
                }}
              >
                <MapPin className="h-3.5 w-3.5 mr-1" />
                Drop pin
              </Button>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fb-type">Feedback type</Label>
            <Select value={type} onValueChange={(v) => setType(v as FeedbackType)}>
              <SelectTrigger id="fb-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="reaction">Reaction</SelectItem>
                <SelectItem value="idea">Idea</SelectItem>
                <SelectItem value="question">Question</SelectItem>
                <SelectItem value="bug">Bug in the prototype</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fb-comment">Comment</Label>
            <Textarea
              id="fb-comment"
              required
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What stood out? What felt confusing or useful?"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Would this help you? (optional)</Label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { value: 'yes', label: 'Yes' },
                  { value: 'no', label: 'No' },
                  { value: 'not_sure', label: 'Not sure' },
                ] as const
              ).map((opt) => (
                <Button
                  key={opt.value}
                  type="button"
                  size="sm"
                  variant={wouldHelp === opt.value ? 'default' : 'outline'}
                  className={wouldHelp === opt.value ? 'bg-violet-600 hover:bg-violet-700' : ''}
                  onClick={() => setWouldHelp((cur) => (cur === opt.value ? '' : opt.value))}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fb-name">Your name (remembered between entries)</Label>
            <Input
              id="fb-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex Rivera"
            />
          </div>

          {/* Captured context preview */}
          <div className="rounded-md border border-neutral-200 bg-neutral-50 p-3 text-[11px] text-neutral-600 space-y-1">
            <div className="font-semibold text-neutral-800">Auto-captured context</div>
            <div>Route: <code className="font-mono">{location.pathname}</code></div>
            <div>Persona: {PERSONAS[personaId].name} ({PERSONAS[personaId].shortLabel})</div>
            <div>Event: {eventId} · Scenario: {SCENARIOS[scenarioId].name}</div>
            <div>Clock: {formatEventDateTimeFull(clockIso, 'America/Chicago')}</div>
            <div>Flags: {activeFlagIds.length > 0 ? activeFlagIds.join(', ') : 'None (baseline)'}</div>
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setFeedbackOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-violet-600 hover:bg-violet-700 text-white">
              Save feedback
            </Button>
          </SheetFooter>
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
            onClick={() => toast(`Pin #${entry.pin!.number} — ${entry.reviewerName}`, { description: entry.comment })}
            style={{
              left: `${entry.pin.xPct}%`,
              top: `${entry.pin.yPct}%`,
            }}
            className="fixed z-40 -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-violet-600 text-xs font-bold text-white shadow-md hover:scale-110 transition"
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
          className="fixed inset-0 z-50 cursor-crosshair bg-violet-950/15 backdrop-blur-[1px] flex items-start justify-center pt-14"
        >
          <div className="rounded-full bg-violet-900 px-4 py-1.5 text-xs font-medium text-white shadow-lg">
            Click to drop a pin, press Enter to pin the center, or press Esc to cancel.
          </div>
        </div>
      )}
    </>
  )
}

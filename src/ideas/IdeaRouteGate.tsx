import { Suspense, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { FlaskConical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState, LoadingState } from '@/components/shared/StateViews'
import { getFlagOnValue, isFlagEnabled } from '@/prototype/flags'
import { usePrototypeStore } from '@/prototype/store'
import { cn } from '@/lib/utils'

/**
 * Renders an idea route only while its flag is on. When the flag is off the screen explains why
 * and offers to switch it on, so shared links never dead-end.
 */
export function IdeaRouteGate({
  flagId,
  title,
  children,
}: {
  flagId: string
  title: string
  children: ReactNode
}) {
  const flags = usePrototypeStore((s) => s.flags)
  const setFlag = usePrototypeStore((s) => s.setFlag)

  if (!isFlagEnabled(flags, flagId)) {
    return (
      <EmptyState
        className="my-8"
        icon={<FlaskConical />}
        title={`“${title}” is switched off`}
        description="This screen belongs to an exploratory idea that is not part of the December 2026 EventFlow baseline. Turn its flag on to preview it."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              className="bg-violet-600 hover:bg-violet-700"
              onClick={() => setFlag(flagId, getFlagOnValue(flagId))}
            >
              Turn idea on for this demo
            </Button>
            <Button variant="outline" asChild>
              <Link to="/prototype/ideas">View all ideas</Link>
            </Button>
          </div>
        }
      />
    )
  }

  return <Suspense fallback={<LoadingState rows={5} label={`Loading ${title}`} />}>{children}</Suspense>
}

/** Small violet marker for idea-contributed nav items, so reviewers can tell them from the baseline. */
export function IdeaMarker({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'rounded bg-violet-100 px-1.5 py-px text-[0.625rem] font-semibold tracking-wide text-violet-700 uppercase',
        className,
      )}
    >
      Idea
    </span>
  )
}

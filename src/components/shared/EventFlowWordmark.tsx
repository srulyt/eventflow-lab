import { cn } from '@/lib/utils'

export function EventFlowWordmark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-baseline font-semibold tracking-tight text-lg', className)}>
      <span className="text-neutral-950">Event</span>
      <span className="font-bold text-[#2563EB]">Flow</span>
    </span>
  )
}

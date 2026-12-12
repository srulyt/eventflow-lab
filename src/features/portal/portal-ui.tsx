import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatEventDayShort, localToUtcIso } from '@/lib/time'
import { cn } from '@/lib/utils'

const CHIP_CLASS =
  'h-11 rounded-full border border-border-strong bg-card px-4 text-[0.8125rem] font-medium text-foreground shadow-[0_1px_2px_rgb(16_24_40/0.04)] hover:bg-muted data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary-hover sm:h-9'

/** Scrollable pill chips for choosing a day; "all" is always the first chip. */
export function DayChips({
  days,
  value,
  onChange,
  timeZone,
  label,
  className,
}: {
  days: string[]
  value: string
  onChange: (value: string) => void
  timeZone: string
  label: string
  className?: string
}) {
  return (
    <div
      className={cn(
        '-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden',
        className,
      )}
    >
      <ToggleGroup
        type="single"
        aria-label={label}
        value={value}
        onValueChange={(next) => {
          if (next) onChange(next)
        }}
        spacing={2}
        className="w-max"
      >
        <ToggleGroupItem value="all" className={CHIP_CLASS}>
          All days
        </ToggleGroupItem>
        {days.map((d) => (
          <ToggleGroupItem key={d} value={d} className={CHIP_CLASS}>
            {formatEventDayShort(localToUtcIso(d, '12:00', timeZone), timeZone)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

/** Soft pulse used for "Happening now" indicators. */
export function LivePulse({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn('relative flex size-2', className)}>
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
      <span className="relative inline-flex size-2 rounded-full bg-success" />
    </span>
  )
}

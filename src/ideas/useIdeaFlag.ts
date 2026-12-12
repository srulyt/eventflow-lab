import { FLAG_REGISTRY, isFlagEnabled, type FlagValue } from '@/prototype/flags'
import { usePrototypeStore } from '@/prototype/store'

/**
 * Read an idea's flag inside a baseline screen.
 *
 * @example
 *   const overlap = useIdeaFlag('agenda-overlap-warning')
 *   {overlap.enabled && overlap.value === 'variant-a' && <DayBanner />}
 *
 * Baseline screens must render exactly as before when `enabled` is false.
 */
export function useIdeaFlag(flagId: string): { enabled: boolean; value: FlagValue } {
  const flags = usePrototypeStore((s) => s.flags)
  const value = flags[flagId] ?? FLAG_REGISTRY[flagId]?.defaultValue ?? false
  return { enabled: isFlagEnabled(flags, flagId), value }
}

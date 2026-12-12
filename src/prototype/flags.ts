import { IDEA_FLAGS } from '@/ideas'

export type FlagValue = boolean | string

export interface FlagDefinition {
  id: string
  name: string
  description: string
  type: 'boolean' | 'variant'
  defaultValue: FlagValue
  variants?: { value: string; label: string; description: string }[]
  ideaId: string
  surfaces: { label: string; route: string; persona?: string }[]
}

/**
 * Every flag belongs to an idea and is declared with `defineIdea()` in
 * `src/ideas/<idea-id>/idea.ts` (always off by default). Ideas are discovered automatically.
 */
export const FLAG_REGISTRY: Record<string, FlagDefinition> = IDEA_FLAGS

export type FlagState = Record<string, FlagValue>

export function getDefaultFlagState(): FlagState {
  const out: FlagState = {}
  for (const def of Object.values(FLAG_REGISTRY)) {
    out[def.id] = def.defaultValue
  }
  return out
}

export function isFlagEnabled(flags: FlagState, flagId: string): boolean {
  const val = flags[flagId]
  if (typeof val === 'boolean') return val
  if (typeof val === 'string') return val !== '' && val !== 'off' && val !== 'false'
  return false
}

/** First "on" value for a flag: `true`, or its first non-baseline variant. */
export function getFlagOnValue(flagId: string): FlagValue {
  const def = FLAG_REGISTRY[flagId]
  if (def?.type === 'variant') return def.variants?.find((v) => v.value !== 'off')?.value ?? 'variant-a'
  return true
}

export function serializeFlagsParam(flags: FlagState): string {
  const parts: string[] = []
  for (const [id, val] of Object.entries(flags)) {
    const def = FLAG_REGISTRY[id]
    if (!def || val === def.defaultValue) continue
    if (typeof val === 'boolean') {
      if (val) parts.push(id)
    } else if (val && val !== 'off') {
      parts.push(`${id}:${val}`)
    }
  }
  return parts.join(',')
}

export function parseFlagsParam(param: string | null): Partial<FlagState> {
  if (!param) return {}
  const result: Partial<FlagState> = {}
  for (const raw of param.split(',').map((s) => s.trim()).filter(Boolean)) {
    const [id, variant] = raw.split(':')
    const def = FLAG_REGISTRY[id]
    if (!def) continue
    if (def.type === 'boolean') {
      result[id] = variant !== 'false' && variant !== 'off'
    } else {
      if (variant && def.variants?.some((v) => v.value === variant)) {
        result[id] = variant
      } else {
        // Bare flag name like ?flags=agenda-overlap-warning enables Variant A
        const firstActive = def.variants?.find((v) => v.value !== 'off')
        result[id] = firstActive ? firstActive.value : 'variant-a'
      }
    }
  }
  return result
}

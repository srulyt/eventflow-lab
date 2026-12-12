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

export const FLAG_REGISTRY: Record<string, FlagDefinition> = {
  'agenda-overlap-warning': {
    id: 'agenda-overlap-warning',
    name: 'My Agenda overlap warning',
    description:
      'Warns attendees in My Agenda when two or more starred sessions overlap in time (off by default in Dec 2026 baseline).',
    type: 'variant',
    defaultValue: 'off',
    variants: [
      { value: 'off', label: 'Off (Baseline)', description: 'Current Dec 2026 behavior: no overlap warning.' },
      {
        value: 'variant-a',
        label: 'Variant A — Day banner',
        description: 'Shows one summary banner at the top of each day listing overlapping sessions.',
      },
      {
        value: 'variant-b',
        label: 'Variant B — Card badges',
        description: 'Shows an inline overlap badge directly on each clashing session card.',
      },
    ],
    ideaId: 'agenda-overlap-warning',
    surfaces: [
      {
        label: 'Attendee Portal › My Agenda (Day 1 has DO27-001 & DO27-003 clash)',
        route: '/portal/evt-dataops-2027/agenda',
        persona: 'attendee',
      },
    ],
  },
}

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

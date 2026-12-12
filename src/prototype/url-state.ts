import { localToUtcIso } from '@/lib/time'
import { parseFlagsParam, serializeFlagsParam, type FlagState } from './flags'
import { PERSONAS, type PersonaId } from './personas'
import { SCENARIOS, type ScenarioId } from '@/mocks/scenarios'

export interface ParsedUrlState {
  persona?: PersonaId
  event?: string
  clock?: string
  scenario?: ScenarioId
  flags?: Partial<FlagState>
  present?: boolean
}

export function isCompareFrame(): boolean {
  return typeof window !== 'undefined' && window.parent !== window && new URLSearchParams(window.location.search).get('compare') === '1'
}

function parseClockParam(raw: string | null): string | undefined {
  if (!raw) return undefined
  // Support ISO with Z/offset OR local YYYY-MM-DDTHH:mm (interpreted in America/Chicago)
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw)) {
    const [d, t] = raw.split('T')
    return localToUtcIso(d, t, 'America/Chicago')
  }
  const dt = new Date(raw)
  return Number.isNaN(dt.getTime()) ? undefined : dt.toISOString()
}

export function readUrlPrototypeParams(): ParsedUrlState {
  const combined = new URLSearchParams(window.location.search)
  const hash = window.location.hash
  const qIndex = hash.indexOf('?')
  if (qIndex >= 0) {
    const hashParams = new URLSearchParams(hash.slice(qIndex + 1))
    hashParams.forEach((v, k) => combined.set(k, v))
  }

  const out: ParsedUrlState = {}

  const p = combined.get('persona')
  if (p && Object.hasOwn(PERSONAS, p)) out.persona = p as PersonaId

  const ev = combined.get('event')
  if (ev) out.event = ev

  const clk = parseClockParam(combined.get('clock'))
  if (clk) out.clock = clk

  const sc = combined.get('scenario')
  if (sc && Object.hasOwn(SCENARIOS, sc)) out.scenario = sc as ScenarioId

  const fl = combined.get('flags')
  if (fl !== null) {
    out.flags = parseFlagsParam(fl)
  }

  const pres = combined.get('present')
  if (pres === '1' || pres === 'true') out.present = true
  if (pres === '0' || pres === 'false') out.present = false

  return out
}

export function buildShareableUrl(options: {
  personaId: PersonaId
  eventId: string
  clockIso: string
  scenarioId: ScenarioId
  flags: FlagState
  presentationMode?: boolean
  hashRoute?: string
}): string {
  const url = new URL(window.location.href)
  url.search = ''
  url.searchParams.set('persona', options.personaId)
  url.searchParams.set('event', options.eventId)
  url.searchParams.set('clock', options.clockIso)
  url.searchParams.set('scenario', options.scenarioId)
  const flagsStr = serializeFlagsParam(options.flags)
  url.searchParams.set('flags', flagsStr)
  url.searchParams.set('present', options.presentationMode ? '1' : '0')
  const route = options.hashRoute ?? (window.location.hash || '#/')
  url.hash = route.startsWith('#') ? route : `#${route}`
  return url.toString()
}

import { getDefaultFlagState } from './flags'
import { PERSONAS } from './personas'
import { usePrototypeStore } from './store'
import { readUrlPrototypeParams } from './url-state'
import { SCENARIOS } from '@/mocks/scenarios'

export async function initializePrototype() {
  const parsed = readUrlPrototypeParams()
  const store = usePrototypeStore.getState()

  if (parsed.scenario && parsed.scenario !== store.scenarioId) {
    await store.applyScenario(parsed.scenario)
  }
  if (parsed.persona && parsed.persona !== usePrototypeStore.getState().personaId) {
    store.setPersona(parsed.persona)
  }
  if (parsed.event) {
    const account = parsed.event.startsWith('evt-riverbend') ? 'acct-riverbend' : 'acct-summitworks'
    store.setAccountAndEvent(account, parsed.event)
  }
  if (parsed.clock) store.setClockIso(parsed.clock)
  if (parsed.flags) store.setFlagsBulk({ ...getDefaultFlagState(), ...parsed.flags })
  if (parsed.present !== undefined) store.setPresentationMode(parsed.present)

  if (window.location.hash === '' || window.location.hash.startsWith('#/?')) {
    const context = usePrototypeStore.getState()
    const route = parsed.persona || (parsed.event && !parsed.scenario)
      ? PERSONAS[context.personaId].defaultRoute.replace(PERSONAS[context.personaId].defaultEventId, context.eventId)
      : parsed.scenario && SCENARIOS[parsed.scenario].route.replace(SCENARIOS[parsed.scenario].eventId, context.eventId)
    if (route) window.history.replaceState(null, '', `#${route}`)
  }
}

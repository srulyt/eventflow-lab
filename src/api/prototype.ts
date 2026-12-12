import { apiFetch } from './client'

export function resetPrototypeData(scenarioId?: string) {
  return apiFetch('/prototype/reset', { method: 'POST', body: JSON.stringify({ scenarioId }) })
}

export function exportPrototypeData() {
  return apiFetch<unknown>('/prototype/state')
}

export function importPrototypeData(json: string) {
  return apiFetch('/prototype/state', { method: 'PUT', body: json })
}

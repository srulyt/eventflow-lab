/**
 * Mock API kit for feature-flagged ideas (`src/ideas/<idea-id>/handlers.ts`).
 *
 * Idea endpoints live under `/api/v2/ideas/<idea-id>/...`, behave like the baseline API
 * (Demo Panel latency, error rate and offline mode apply; time-based jobs flush on the demo
 * clock) and persist into `db.ideas[<idea-id>]`, which resets with the demo.
 *
 * @example
 *   http.get(ideaApi(IDEA_ID, '/events/:eventId/shifts'), async ({ params }) => {
 *     const ctx = await openIdeaDb()
 *     if (ctx.err) return ctx.err
 *     const shifts = ideaTable<Shift>(ctx.db, IDEA_ID, 'shifts')
 *     return HttpResponse.json(Object.values(shifts).filter((s) => s.eventId === params.eventId))
 *   })
 */
import { HttpResponse } from 'msw'
import { getDb, persistDb } from '@/mocks/db'
import { flushTimeBasedJobs } from '@/mocks/db/rules'
import type { MockDatabase } from '@/mocks/db/schema'
import { applyNetworkSimulation } from '@/mocks/network'
import { getDemoNowIso } from '@/prototype/clock'

export { ideaTable } from '@/mocks/db/idea-store'

/** MSW path matcher for an idea endpoint: `ideaApi('my-idea', '/events/:eventId/things')`. */
export function ideaApi(ideaId: string, path: string): string {
  return `*/api/v2/ideas/${ideaId}${path.startsWith('/') ? path : `/${path}`}`
}

export type IdeaDbContext =
  | { err: Response; db: null; nowIso: ''; save: () => Promise<void> }
  | { err: null; db: MockDatabase; nowIso: string; save: () => Promise<void> }

/** Opens the mock DB the same way baseline handlers do. Return `ctx.err` when it is set. */
export async function openIdeaDb(): Promise<IdeaDbContext> {
  const err = await applyNetworkSimulation()
  if (err) return { err, db: null, nowIso: '', save: async () => {} }
  const db = await getDb()
  const nowIso = getDemoNowIso()
  if (flushTimeBasedJobs(db, nowIso)) await persistDb(db)
  return { err: null, db, nowIso, save: () => persistDb(db) }
}

/** Standard EventFlow error payload (`{ error, message }`), understood by `ApiError` in the UI. */
export function ideaError(status: number, error: string, message: string): Response {
  return HttpResponse.json({ error, message }, { status })
}

/** Deterministic, readable IDs for rows created at runtime (no Math.random / Date.now). */
export function nextIdeaId(prefix: string, table: Record<string, unknown>): string {
  let n = Object.keys(table).length + 1
  while (table[`${prefix}-${n}`]) n += 1
  return `${prefix}-${n}`
}

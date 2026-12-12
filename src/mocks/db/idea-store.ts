import type { MockDatabase } from './schema'

/**
 * Returns the mutable table `db.ideas[ideaId][table]`, creating it if needed.
 * Pure (no I/O) so both idea seeds and idea MSW handlers can use it.
 *
 * @example
 *   const shifts = ideaTable<VolunteerShift>(db, 'volunteer-shifts', 'shifts')
 *   shifts[shift.id] = shift
 */
export function ideaTable<T extends { id: string }>(
  db: MockDatabase,
  ideaId: string,
  table: string,
): Record<string, T> {
  db.ideas ??= {}
  const tables = (db.ideas[ideaId] ??= {})
  return (tables[table] ??= {}) as Record<string, T>
}

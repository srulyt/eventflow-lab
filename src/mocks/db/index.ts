import { createSeededDatabase, DB_SCHEMA_VERSION } from '@/mocks/seed'
import type { MockDatabase } from './schema'
import { IndexedDbStorage, MemoryStorage, type DbStorageAdapter } from './storage'

let adapter: DbStorageAdapter =
  typeof indexedDB !== 'undefined' ? new IndexedDbStorage() : new MemoryStorage()

let cachedDb: MockDatabase | null = null
let loadingPromise: Promise<MockDatabase> | null = null

export function setDbStorageAdapter(next: DbStorageAdapter): void {
  adapter = next
  cachedDb = null
  loadingPromise = null
}

export async function getDb(): Promise<MockDatabase> {
  if (cachedDb) return cachedDb
  if (!loadingPromise) {
    loadingPromise = (async () => {
      const loaded = await adapter.load()
      if (loaded && loaded.version === DB_SCHEMA_VERSION) {
        cachedDb = loaded
        return cachedDb
      }
      const seeded = createSeededDatabase()
      await adapter.save(seeded)
      cachedDb = seeded
      return seeded
    })().finally(() => { loadingPromise = null })
  }
  return loadingPromise
}

export async function persistDb(db: MockDatabase): Promise<void> {
  cachedDb = db
  await adapter.save(db)
}

export async function resetDb(patch?: (db: MockDatabase) => void): Promise<MockDatabase> {
  const db = createSeededDatabase()
  patch?.(db)
  await adapter.save(db)
  cachedDb = db
  loadingPromise = null
  return db
}

export async function exportDbJson(): Promise<string> {
  const db = await getDb()
  return JSON.stringify(db, null, 2)
}

export async function importDbJson(json: string): Promise<MockDatabase> {
  const parsed: unknown = JSON.parse(json)
  if (!isDatabaseSnapshot(parsed)) {
    throw new TypeError('Invalid EventFlow state file')
  }
  await adapter.save(parsed)
  cachedDb = parsed
  loadingPromise = null
  return parsed
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isDatabaseSnapshot(value: unknown): value is MockDatabase {
  if (!isRecord(value) || value.version !== DB_SCHEMA_VERSION) return false
  const tables = [
    'accounts', 'events', 'rooms', 'sessions', 'ticketTypes', 'addons', 'discountCodes',
    'registrationQuestions', 'registrations', 'waitlist', 'stars', 'interestDeltas',
    'reservations', 'pendingChangeAlerts', 'announcements', 'devices', 'scans', 'payouts',
    'integrations', 'apiKeys', 'webhooks', 'outbox', 'firedReminderKeys',
  ] satisfies (Exclude<keyof MockDatabase, 'version' | 'ideas'>)[]
  if (!isRecord(value.ideas)) return false
  return tables.every((key) => {
    const table = value[key]
    return isRecord(table) && Object.entries(table).every(([id, entry]) => {
      if (key === 'firedReminderKeys') return typeof entry === 'boolean'
      if (key === 'interestDeltas') {
        return Array.isArray(entry) && entry.every((item) =>
          isRecord(item) && typeof item.at === 'string' && (item.change === 1 || item.change === -1))
      }
      return isRecord(entry) && entry.id === id
    })
  })
}

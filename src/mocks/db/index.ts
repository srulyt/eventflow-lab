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
      cachedDb = createSeededDatabase()
      await adapter.save(cachedDb)
      return cachedDb
    })()
  }
  return loadingPromise
}

export async function persistDb(db: MockDatabase): Promise<void> {
  cachedDb = db
  await adapter.save(db)
}

export async function resetDb(): Promise<MockDatabase> {
  await adapter.clear()
  cachedDb = createSeededDatabase()
  loadingPromise = null
  await adapter.save(cachedDb)
  return cachedDb
}

export async function exportDbJson(): Promise<string> {
  const db = await getDb()
  return JSON.stringify(db, null, 2)
}

export async function importDbJson(json: string): Promise<MockDatabase> {
  const parsed = JSON.parse(json) as MockDatabase
  if (!parsed || typeof parsed !== 'object' || !parsed.events || !parsed.sessions) {
    throw new Error('Invalid EventFlow state file')
  }
  parsed.version = DB_SCHEMA_VERSION
  cachedDb = parsed
  loadingPromise = null
  await adapter.save(parsed)
  return parsed
}

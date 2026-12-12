import { get, set, del } from 'idb-keyval'
import type { MockDatabase } from './schema'
import { DB_SCHEMA_VERSION } from '@/mocks/seed'

export const DB_STORAGE_KEY = `eventflow-prototype-db-v${DB_SCHEMA_VERSION}`

export interface DbStorageAdapter {
  load(): Promise<MockDatabase | null>
  save(db: MockDatabase): Promise<void>
  clear(): Promise<void>
}

export class IndexedDbStorage implements DbStorageAdapter {
  async load(): Promise<MockDatabase | null> {
    try {
      const data = await get<MockDatabase>(DB_STORAGE_KEY)
      if (!data || data.version !== DB_SCHEMA_VERSION) return null
      return data
    } catch {
      return null
    }
  }

  async save(db: MockDatabase): Promise<void> {
    try {
      await set(DB_STORAGE_KEY, db)
    } catch {
      // Ignore storage quota or private-mode errors gracefully
    }
  }

  async clear(): Promise<void> {
    try {
      await del(DB_STORAGE_KEY)
    } catch {
      // Ignore
    }
  }
}

export class MemoryStorage implements DbStorageAdapter {
  private snapshot: MockDatabase | null = null

  async load(): Promise<MockDatabase | null> {
    return this.snapshot ? structuredClone(this.snapshot) : null
  }

  async save(db: MockDatabase): Promise<void> {
    this.snapshot = structuredClone(db)
  }

  async clear(): Promise<void> {
    this.snapshot = null
  }
}

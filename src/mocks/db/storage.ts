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
    const data = await get<MockDatabase>(DB_STORAGE_KEY)
    return data?.version === DB_SCHEMA_VERSION ? data : null
  }

  async save(db: MockDatabase): Promise<void> {
    await set(DB_STORAGE_KEY, db)
  }

  async clear(): Promise<void> {
    await del(DB_STORAGE_KEY)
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

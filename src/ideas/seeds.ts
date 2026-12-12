import type { MockDatabase } from '@/mocks/db/schema'

type IdeaSeed = (db: MockDatabase) => void

/**
 * Mock-layer registry: every `src/ideas/<idea-id>/seed.ts` that exports `seed(db)` runs at the
 * end of `createSeededDatabase()`, so idea data is fictional, deterministic and restored by
 * "Reset demo" and every scenario. Imported only by `src/mocks/seed/index.ts`.
 */
const modules = import.meta.glob<IdeaSeed>('./*/seed.ts', { eager: true, import: 'seed' })

export function seedIdeas(db: MockDatabase): void {
  for (const path of Object.keys(modules).sort()) {
    modules[path]?.(db)
  }
}

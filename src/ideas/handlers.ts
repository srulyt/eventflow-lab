import type { HttpHandler } from 'msw'

/**
 * Mock-layer registry: every `src/ideas/<idea-id>/handlers.ts` that exports `handlers` is
 * appended to the MSW handler list (browser worker and Vitest server). Imported only by
 * `src/mocks/handlers/index.ts`.
 */
const modules = import.meta.glob<HttpHandler[]>('./*/handlers.ts', { eager: true, import: 'handlers' })

export const ideaHandlers: HttpHandler[] = Object.keys(modules)
  .sort()
  .flatMap((path) => modules[path] ?? [])

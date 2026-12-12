import type { FlagDefinition } from '@/prototype/flags'
import type { IdeaMetadata, IdeaModule, IdeaRoute, IdeaShell } from './define'

export { defineIdea } from './define'
export type { IdeaMetadata, IdeaModule, IdeaRoute, IdeaShell, IdeaSurface, IdeaInput, IdeaVariant } from './define'

/**
 * UI-side idea registry. Every `src/ideas/<idea-id>/idea.ts` default export is discovered
 * automatically — no manual registration needed. Mock handlers and seeds are discovered
 * separately by `./handlers.ts` and `./seeds.ts` so UI code never imports the mock layer.
 */
const modules = import.meta.glob<IdeaModule>('./*/idea.ts', { eager: true, import: 'default' })

const IDEA_MODULES: IdeaModule[] = Object.entries(modules)
  .map(([path, mod]) => {
    const folder = path.split('/')[1]
    if (mod.idea.id !== folder) {
      throw new Error(`Idea id "${mod.idea.id}" must match its folder name "src/ideas/${folder}/".`)
    }
    return mod
  })
  .sort((a, b) => a.idea.title.localeCompare(b.idea.title))

export const IDEAS_REGISTRY: IdeaMetadata[] = IDEA_MODULES.map((m) => m.idea)

export const IDEA_FLAGS: Record<string, FlagDefinition> = Object.fromEntries(
  IDEA_MODULES.map((m) => [m.flag.id, m.flag]),
)

export interface RegisteredIdeaRoute extends IdeaRoute {
  ideaId: string
  flagId: string
  ideaTitle: string
}

/** All routes contributed by ideas for a shell (flag gating happens at render time). */
export function getIdeaRoutes(shell: IdeaShell): RegisteredIdeaRoute[] {
  return IDEAS_REGISTRY.flatMap((idea) =>
    idea.routes
      .filter((route) => route.shell === shell)
      .map((route) => ({ ...route, ideaId: idea.id, flagId: idea.flagId, ideaTitle: idea.title })),
  )
}

import type { ComponentType, LazyExoticComponent } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { FlagDefinition } from '@/prototype/flags'
import type { PersonaId } from '@/prototype/personas'

/**
 * Idea kit types. Every idea lives in `src/ideas/<idea-id>/` and is auto-discovered:
 *
 * - `idea.ts`      → `export default defineIdea({...})` (metadata, flag, optional routes + nav)
 * - `handlers.ts`  → `export const handlers = [...]` MSW handlers under /api/v2/ideas/<idea-id>/ (optional)
 * - `seed.ts`      → `export function seed(db) {...}` fictional seed data in db.ideas[<idea-id>] (optional)
 * - `api.ts`       → TanStack Query hooks that call `apiFetch('/ideas/<idea-id>/...')` (optional)
 * - `README.md`    → problem, hypothesis, evidence, owner, status, variants, feedback tags
 *
 * Full guide: docs/IDEAS.md.
 */

export type IdeaStatus = 'Concept' | 'In Review' | 'Experiment'

export type IdeaShell = 'organizer' | 'portal' | 'standalone'

/** Organizer sidebar groups (see src/app/shells/OrganizerShell.tsx). */
export type OrganizerNavGroup = 'Plan' | 'Event day' | 'Insights' | 'Setup'

export interface IdeaSurface {
  label: string
  route: string
  persona?: PersonaId
}

export interface IdeaRoute {
  /**
   * - `organizer`: rendered inside the Organizer shell at `/organizer/:eventId/<path>`
   * - `portal`: rendered inside the Attendee Portal shell at `/portal/:eventId/<path>`
   * - `standalone`: full page (no product shell) at `<path>`, which must start with `/ideas/`
   */
  shell: IdeaShell
  /** Relative path for organizer/portal (e.g. `volunteers`), absolute for standalone (e.g. `/ideas/my-idea`). */
  path: string
  /** Lazy page component, e.g. `lazy(() => import('./VolunteersPage'))`. */
  component: LazyExoticComponent<ComponentType>
  /** Optional nav entry, shown only while the idea's flag is on. */
  nav?: {
    label: string
    icon: LucideIcon
    /** Organizer sidebar group (default `Plan`). */
    group?: OrganizerNavGroup
    /** Short label for the portal's phone tab bar (default `label`). */
    shortLabel?: string
  }
}

export interface IdeaMetadata {
  id: string
  flagId: string
  title: string
  owner: string
  status: IdeaStatus
  problem: string
  hypothesis: string
  evidence: string
  feedbackTags: string[]
  surfaces: IdeaSurface[]
  routes: IdeaRoute[]
}

export interface IdeaVariant {
  value: string
  label: string
  description: string
}

export interface IdeaInput {
  /** kebab-case; must match the folder name. Also used as the flag id. */
  id: string
  title: string
  owner: string
  status: IdeaStatus
  problem: string
  hypothesis: string
  evidence: string
  feedbackTags: string[]
  /** Shown in the Demo Panel and Ideas page. Defaults to the hypothesis. */
  flagDescription?: string
  /**
   * Omit for an on/off idea. Provide variants for A/B ideas; an `off` (baseline) variant is
   * added automatically when missing.
   */
  variants?: IdeaVariant[]
  /** Where reviewers can see the idea (used by /prototype/ideas and /prototype/compare). */
  surfaces: IdeaSurface[]
  /** New screens contributed by the idea. */
  routes?: IdeaRoute[]
}

export interface IdeaModule {
  idea: IdeaMetadata
  flag: FlagDefinition
}

const BASELINE_VARIANT: IdeaVariant = {
  value: 'off',
  label: 'Off (Baseline)',
  description: 'Current December 2026 behavior.',
}

/** Declares an idea. Flags created here are always off by default (December 2026 baseline). */
export function defineIdea(input: IdeaInput): IdeaModule {
  const variants = input.variants
    ? input.variants.some((v) => v.value === 'off')
      ? input.variants
      : [BASELINE_VARIANT, ...input.variants]
    : undefined

  return {
    idea: {
      id: input.id,
      flagId: input.id,
      title: input.title,
      owner: input.owner,
      status: input.status,
      problem: input.problem,
      hypothesis: input.hypothesis,
      evidence: input.evidence,
      feedbackTags: input.feedbackTags,
      surfaces: input.surfaces,
      routes: input.routes ?? [],
    },
    flag: {
      id: input.id,
      name: input.title,
      description: input.flagDescription ?? input.hypothesis,
      type: variants ? 'variant' : 'boolean',
      defaultValue: variants ? 'off' : false,
      variants,
      ideaId: input.id,
      surfaces: input.surfaces,
    },
  }
}

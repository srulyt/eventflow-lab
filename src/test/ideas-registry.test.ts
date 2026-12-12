import { describe, expect, it } from 'vitest'
import { IDEAS_REGISTRY, IDEA_FLAGS } from '@/ideas'
import { FLAG_REGISTRY, getDefaultFlagState, isFlagEnabled } from '@/prototype/flags'

/**
 * Guardrails for student and agent contributions: every idea must be documented, default-off and
 * routed in a way that cannot collide with the December 2026 baseline.
 */
const readmes = import.meta.glob<string>('../ideas/*/README.md', { eager: true, query: '?raw', import: 'default' })
const ideaFiles = import.meta.glob('../ideas/*/idea.ts')

const BASELINE_ORGANIZER_PATHS = [
  'overview', 'registrations', 'sessions', 'reservations', 'checkin', 'session-scan',
  'announcements', 'reports', 'integrations', 'settings',
]
const BASELINE_PORTAL_PATHS = ['', 'sessions', 'agenda', 'map', 'announcements', 'me']

describe('Idea registry guardrails', () => {
  it('discovers every src/ideas/<id>/idea.ts', () => {
    expect(IDEAS_REGISTRY.length).toBe(Object.keys(ideaFiles).length)
  })

  for (const idea of IDEAS_REGISTRY) {
    describe(idea.id, () => {
      it('uses a kebab-case id that matches its flag', () => {
        expect(idea.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
        expect(idea.flagId).toBe(idea.id)
        expect(FLAG_REGISTRY[idea.flagId]).toBe(IDEA_FLAGS[idea.id])
      })

      it('is off by default (December 2026 baseline)', () => {
        expect(isFlagEnabled(getDefaultFlagState(), idea.flagId)).toBe(false)
      })

      it('has a README with the required sections', () => {
        const readme = readmes[`../ideas/${idea.id}/README.md`]
        expect(readme, `src/ideas/${idea.id}/README.md is missing`).toBeTypeOf('string')
        for (const heading of ['## Problem', '## Hypothesis', '## Evidence', '## Feedback Tags']) {
          expect(readme, `README is missing "${heading}"`).toContain(heading)
        }
        for (const field of ['**Owner:**', '**Status:**', '**Flag:**']) {
          expect(readme, `README is missing "${field}"`).toContain(field)
        }
      })

      it('lists at least one surface so reviewers can find it', () => {
        expect(idea.surfaces.length).toBeGreaterThan(0)
      })

      it('adds routes that do not replace baseline screens', () => {
        for (const route of idea.routes) {
          if (route.shell === 'standalone') {
            expect(route.path.startsWith('/ideas/'), `standalone route ${route.path} must start with /ideas/`).toBe(true)
          } else {
            expect(route.path.startsWith('/'), 'organizer/portal idea routes are relative paths').toBe(false)
            const baseline = route.shell === 'organizer' ? BASELINE_ORGANIZER_PATHS : BASELINE_PORTAL_PATHS
            expect(baseline).not.toContain(route.path.split('/')[0])
          }
        }
      })
    })
  }

  it('has no duplicate idea routes', () => {
    const keys = IDEAS_REGISTRY.flatMap((idea) => idea.routes.map((r) => `${r.shell}:${r.path}`))
    expect(new Set(keys).size).toBe(keys.length)
  })
})

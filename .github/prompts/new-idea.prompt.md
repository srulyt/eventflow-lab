---
name: new-idea
description: Scaffold a new feature-flagged product idea in the EventFlow clickable prototype without changing the December 2026 baseline.
argument-hint: Idea name and short description (e.g. "room-swap-preview: preview Interest impact before swapping two session rooms")
---

You are adding a new exploratory product idea to the **EventFlow clickable prototype**.

Before writing any code, read `docs/eventflow-product-today.md` and `.github/copilot-instructions.md`.

## Inputs

If the user did not supply both an **idea name** (kebab-case ID + title) and a **short description** (problem, hypothesis, target screen, and whether it has A/B variants), ask for those briefly first.

## Required Scaffolding Steps

1. **Flag (`src/prototype/flags.ts`):**
   - Register a new typed flag entry with `defaultValue: false` (boolean) or `'off'` (variant).
   - List its target surface route(s) and persona.
2. **Idea folder (`src/ideas/<idea-id>/`):**
   - Create `README.md` documenting: Problem, Hypothesis, Evidence, Owner, Status, Flag & Variants, and Feedback Tags.
   - Create modular UI component(s) using existing shadcn/ui components in `src/components/ui/`.
   - Add any optional mock handler extensions or scenario patches cleanly inside `src/ideas/<idea-id>/` and wire them into `src/mocks/handlers/` or `src/mocks/scenarios/` only when the flag is active.
3. **Ideas registry (`src/ideas/index.ts`):**
   - Add the idea metadata entry so it automatically appears on `/prototype/ideas` and can be compared on `/prototype/compare`.
4. **Surface integration:**
   - Wire the idea into the target product screen gated strictly by `usePrototypeStore((s) => s.flags['<idea-id>'])`.
   - Ensure the December 2026 baseline UI renders **identically** when the flag is off.
5. **Tests (`src/test/`):**
   - Add a Vitest test confirming the screen is unchanged when the flag is off, and verifies the new behavior when the flag is turned on.
6. **Verify:**
   - Run `npm run check` (`typecheck`, `lint`, `test`, `build`) and ensure it passes with zero errors or warnings.

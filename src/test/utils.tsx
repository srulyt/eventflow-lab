import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { TooltipProvider } from '@/components/ui/tooltip'
import { server } from '@/mocks/server'
import { resetDb, setDbStorageAdapter } from '@/mocks/db'
import { MemoryStorage } from '@/mocks/db/storage'
import { disableNetworkSimulationForTests } from '@/mocks/network'
import { resetDemoClock } from '@/prototype/clock'
import { localToUtcIso } from '@/lib/time'
import { usePrototypeStore } from '@/prototype/store'
import { getDefaultFlagState, type FlagState } from '@/prototype/flags'
import { AppContent } from '@/App'
import { createAppQueryClient } from '@/app/queryClient'

/**
 * Test harness shared by baseline and idea tests.
 *
 * Call `setupMockApi()` once at the top of a test file. It starts the MSW node server with every
 * baseline and idea handler, uses an in-memory database that is reseeded before each test, resets
 * the demo clock and switches every flag back to its default (off).
 *
 * @example
 *   setupMockApi()
 *   it('renders my idea when on', async () => {
 *     setFlags({ 'my-idea': true })
 *     renderRoute('/organizer/evt-dataops-2027/my-idea')
 *     expect(await screen.findByText(/My idea title/)).toBeInTheDocument()
 *   })
 */
export function setupMockApi(): void {
  beforeAll(() => {
    const measure = HTMLElement.prototype.getBoundingClientRect
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('recharts-responsive-container') ? new DOMRect(0, 0, 640, 256) : measure.call(this)
    })
    setDbStorageAdapter(new MemoryStorage())
    disableNetworkSimulationForTests()
    server.listen({ onUnhandledRequest: 'error' })
  })

  afterAll(() => {
    vi.restoreAllMocks()
    server.close()
  })

  beforeEach(async () => {
    const defaultClockIso = resetDemoClock()
    disableNetworkSimulationForTests()
    await resetDb()
    usePrototypeStore.setState({
      clockIso: defaultClockIso,
      clockPlaying: false,
      flags: getDefaultFlagState(),
      presentationMode: false,
      demoPanelOpen: false,
      feedbackOpen: false,
    })
  })

  afterEach(() => {
    server.resetHandlers()
  })
}

/** Switch feature flags for the current test (e.g. `{ 'my-idea': true }` or `{ 'my-idea': 'variant-b' }`). */
export function setFlags(flags: Partial<FlagState>): void {
  usePrototypeStore.setState({ flags: { ...getDefaultFlagState(), ...flags } as FlagState })
}

/**
 * Move the demo clock for the current test (UI and mock API). Accepts a UTC ISO string, or a local
 * date + time in the event time zone: `setDemoClock('2027-03-17', '10:10')` (America/Chicago).
 * The default clock is Tue 2 Mar 2027 09:00 CT, two weeks before DataOps Summit 2027.
 */
export function setDemoClock(dateOrIso: string, time?: string, timeZone = 'America/Chicago'): void {
  const iso = time ? localToUtcIso(dateOrIso, time, timeZone) : dateOrIso
  usePrototypeStore.getState().setClockIso(iso)
}

/** Render the full app (shells, prototype chrome, routes) at a hash route such as `/portal/evt-dataops-2027`. */
export function renderRoute(initialEntry: string) {
  const qc = createAppQueryClient()
  return render(
    <QueryClientProvider client={qc}>
      <TooltipProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <AppContent />
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  )
}

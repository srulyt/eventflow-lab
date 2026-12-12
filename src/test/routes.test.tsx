import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { TooltipProvider } from '@/components/ui/tooltip'
import { server } from '@/mocks/server'
import { resetDb, setDbStorageAdapter } from '@/mocks/db'
import { MemoryStorage } from '@/mocks/db/storage'
import { disableNetworkSimulationForTests } from '@/mocks/network'
import { resetDemoClock } from '@/prototype/clock'
import { usePrototypeStore } from '@/prototype/store'
import { getDefaultFlagState } from '@/prototype/flags'
import { AppContent } from '@/App'
import { createAppQueryClient } from '@/app/queryClient'

beforeAll(() => {
  const measure = HTMLElement.prototype.getBoundingClientRect
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.classList.contains('recharts-responsive-container')
      ? new DOMRect(0, 0, 640, 256)
      : measure.call(this)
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
  resetDemoClock()
  disableNetworkSimulationForTests()
  await resetDb()
  usePrototypeStore.setState({
    flags: getDefaultFlagState(),
    presentationMode: false,
    demoPanelOpen: false,
    feedbackOpen: false,
  })
})

afterEach(() => {
  server.resetHandlers()
})

function renderRoute(initialEntry: string) {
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

describe('Every top-level route renders cleanly against the mock API', () => {
  const routeCases: { name: string; path: string; expectedText: RegExp }[] = [
    { name: 'Launcher', path: '/', expectedText: /Start as a persona/i },
    { name: 'Organizer Account Home', path: '/organizer/accounts/acct-summitworks', expectedText: /SummitWorks/i },
    { name: 'Organizer Overview', path: '/organizer/evt-dataops-2027/overview', expectedText: /Registrations over time/i },
    { name: 'Organizer Registrations', path: '/organizer/evt-dataops-2027/registrations', expectedText: /Ticket waitlist/i },
    { name: 'Organizer Sessions', path: '/organizer/evt-dataops-2027/sessions', expectedText: /Data contracts that engineers actually keep/i },
    { name: 'Organizer Reservations', path: '/organizer/evt-dataops-2027/reservations', expectedText: /Enterprise add-on/i },
    { name: 'Organizer Check-in', path: '/organizer/evt-dataops-2027/checkin', expectedText: /Badge preview/i },
    { name: 'Organizer Session Scan', path: '/organizer/evt-dataops-2027/session-scan', expectedText: /overnight processing/i },
    { name: 'Organizer Announcements', path: '/organizer/evt-dataops-2027/announcements', expectedText: /Compose announcement/i },
    { name: 'Organizer Reports (HealthTech)', path: '/organizer/evt-healthtech-2026/reports', expectedText: /AI in Clinical Operations: What Actually Works/i },
    { name: 'Organizer Integrations', path: '/organizer/evt-dataops-2027/integrations', expectedText: /REST API keys/i },
    { name: 'Organizer Settings', path: '/organizer/evt-dataops-2027/settings', expectedText: /Attendee Portal branding/i },
    { name: 'Riverbend Small Organizer Overview', path: '/organizer/evt-riverbend-annual-2027/overview', expectedText: /Annual Meeting and Business Expo 2027/i },
    { name: 'Attendee Portal Home', path: '/portal/evt-dataops-2027', expectedText: /My QR code/i },
    { name: 'Attendee Portal Sessions', path: '/portal/evt-dataops-2027/sessions', expectedText: /96 sessions \| 6 tracks/i },
    { name: 'Attendee Portal Session Detail', path: '/portal/evt-dataops-2027/sessions/DO27-001', expectedText: /About this session/i },
    { name: 'Attendee Portal My Agenda', path: '/portal/evt-dataops-2027/agenda', expectedText: /12 starred sessions/i },
    { name: 'Attendee Portal Venue Map', path: '/portal/evt-dataops-2027/map', expectedText: /Austin Convention Center/i },
    { name: 'Attendee Portal Announcements', path: '/portal/evt-dataops-2027/announcements', expectedText: /Browser notifications/i },
    { name: 'Attendee Portal Me', path: '/portal/evt-dataops-2027/me', expectedText: /Priyanka Shah/i },
    { name: 'Public Registration', path: '/register/evt-dataops-2027', expectedText: /Register for DataOps Summit 2027/i },
    { name: 'Staff App', path: '/staff', expectedText: /Door Staff Sign In/i },
    { name: 'Prototype Outbox', path: '/prototype/outbox', expectedText: /Every email and web push/i },
    { name: 'Prototype Ideas', path: '/prototype/ideas', expectedText: /My Agenda overlap warning/i },
    { name: 'Prototype Feedback', path: '/prototype/feedback', expectedText: /Capture feedback|No feedback captured yet/i },
    { name: 'Prototype Compare', path: '/prototype/compare', expectedText: /Side-by-side Compare/i },
  ]

  for (const tc of routeCases) {
    it(`renders ${tc.name} (${tc.path})`, async () => {
      renderRoute(tc.path)
      await waitFor(
        () => {
          expect(screen.getAllByText(tc.expectedText).length).toBeGreaterThan(0)
        },
        { timeout: 5000 },
      )
    })
  }
})

describe('Example idea flag: agenda-overlap-warning (off by default)', () => {
  it('shows NO overlap warning in December 2026 baseline (flag off)', async () => {
    renderRoute('/portal/evt-dataops-2027/agenda')
    await waitFor(() => {
      expect(screen.getByText(/12 starred sessions/i)).toBeInTheDocument()
    })
    expect(screen.queryByText(/Overlapping sessions on/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Overlaps with/i)).not.toBeInTheDocument()
  })

  it('shows day banner in Variant A and card badges in Variant B when enabled', async () => {
    usePrototypeStore.setState({ flags: { 'agenda-overlap-warning': 'variant-a' } })
    const { unmount } = renderRoute('/portal/evt-dataops-2027/agenda')
    await waitFor(() => {
      expect(screen.getByText(/Overlapping sessions on Tuesday 16 March/i)).toBeInTheDocument()
    })
    unmount()

    usePrototypeStore.setState({ flags: { 'agenda-overlap-warning': 'variant-b' } })
    renderRoute('/portal/evt-dataops-2027/agenda')
    await waitFor(() => {
      expect(screen.getAllByText(/Overlaps with/i).length).toBeGreaterThanOrEqual(2)
    })
  })
})

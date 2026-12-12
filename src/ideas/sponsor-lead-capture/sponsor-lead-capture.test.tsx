import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { renderRoute, setDemoClock, setFlags, setupMockApi } from '@/test/utils'
import { downloadCsv } from '@/lib/csv'

vi.mock('@/lib/csv', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/csv')>()), downloadCsv: vi.fn() }))

setupMockApi()

const ROUTE = '/organizer/evt-dataops-2027/sponsor-lead-capture'

beforeEach(() => {
  vi.mocked(downloadCsv).mockClear()
})

describe('sponsor-lead-capture idea', () => {
  it('leaves the December 2026 baseline unchanged when the flag is off', async () => {
    renderRoute('/organizer/evt-dataops-2027/sessions')
    expect(await screen.findByText(/Data contracts that engineers actually keep/i, {}, { timeout: 8000 })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Sponsor leads/i })).not.toBeInTheDocument()
  }, 15000)

  it('explains that the screen is switched off instead of dead-ending', async () => {
    renderRoute(ROUTE)
    expect(await screen.findByText(/is switched off/i, {}, { timeout: 8000 })).toBeInTheDocument()
  }, 15000)

  it('lists every sponsor with tier, booth, lead count and hot leads, and adds the nav entry', async () => {
    setFlags({ 'sponsor-lead-capture': true })
    setDemoClock('2027-03-19', '08:00')
    renderRoute(ROUTE)
    expect(await screen.findByRole('heading', { name: 'Sponsor leads' }, { timeout: 8000 })).toBeInTheDocument()
    const row = (await screen.findByText('Northwind Labs')).closest('tr')!
    expect(within(row).getByText('Platinum')).toBeInTheDocument()
    expect(within(row).getByText('A-01')).toBeInTheDocument()
    expect(within(row).getAllByText('26').length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Sponsor leads/i }).length).toBeGreaterThan(0)
    expect(screen.getByText('8', { selector: '[aria-live="polite"] span' })).toBeInTheDocument()
  }, 15000)

  it('only counts leads scanned up to the demo clock', async () => {
    setFlags({ 'sponsor-lead-capture': true })
    setDemoClock('2027-03-16', '10:00')
    renderRoute(ROUTE)
    const row = (await screen.findByText('Northwind Labs', {}, { timeout: 8000 })).closest('tr')!
    expect(within(row).queryByText('26')).not.toBeInTheDocument()
  }, 15000)

  it('opens a sponsor, filters its leads and exports them as CSV', async () => {
    setFlags({ 'sponsor-lead-capture': true })
    setDemoClock('2027-03-19', '08:00')
    renderRoute(ROUTE)
    const row = (await screen.findByText('Quillstream', {}, { timeout: 8000 })).closest('tr')!
    fireEvent.click(within(row).getByRole('button', { name: /View leads for Quillstream/i }))

    expect(await screen.findByRole('heading', { name: 'Quillstream' })).toBeInTheDocument()
    const table = await screen.findByRole('table', { name: /Leads for Quillstream/i })
    expect(within(table).getAllByRole('row')).toHaveLength(15)
    for (const column of ['Attendee', 'Company', 'Job title', 'Scanned at', 'Rating', 'Note']) {
      expect(within(table).getByRole('columnheader', { name: column })).toBeInTheDocument()
    }

    fireEvent.change(screen.getByRole('textbox', { name: 'Search leads' }), { target: { value: 'zzz-no-match' } })
    expect(await screen.findByText('No leads match')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(await screen.findByRole('table', { name: /Leads for Quillstream/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Export CSV/i }))
    expect(downloadCsv).toHaveBeenCalledTimes(1)
    const [rows, filename] = vi.mocked(downloadCsv).mock.calls[0]
    expect(rows).toHaveLength(14)
    expect(rows[0]).toHaveProperty('Attendee name')
    expect(filename).toMatch(/quillstream-leads\.csv$/)

    fireEvent.click(screen.getByRole('link', { name: /All sponsors/i }))
    expect(await screen.findByRole('heading', { name: 'Sponsor leads' })).toBeInTheDocument()
  }, 20000)
})

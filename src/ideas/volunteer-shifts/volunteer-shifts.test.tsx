import { describe, expect, it } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { renderRoute, setFlags, setupMockApi } from '@/test/utils'

setupMockApi()

describe('volunteer-shifts idea', () => {
  it('leaves the December 2026 baseline unchanged when the flag is off', async () => {
    renderRoute('/organizer/evt-dataops-2027/sessions')
    expect(
      await screen.findByText(/Data contracts that engineers actually keep/i, {}, { timeout: 8000 }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Volunteers/i })).not.toBeInTheDocument()
  }, 15000)

  it('explains that the screen is switched off instead of dead-ending', async () => {
    renderRoute('/organizer/evt-dataops-2027/volunteers')
    expect(await screen.findByText(/is switched off/i)).toBeInTheDocument()
  })

  it('shows seeded shifts and the nav entry for organizers when on', async () => {
    setFlags({ 'volunteer-shifts': true })
    renderRoute('/organizer/evt-dataops-2027/volunteers')
    expect(await screen.findByRole('heading', { name: 'Volunteer shifts' })).toBeInTheDocument()
    expect((await screen.findAllByText('Registration desk')).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Volunteers/i }).length).toBeGreaterThan(0)
  })

  it('lets an attendee sign up for an open shift in the portal', async () => {
    setFlags({ 'volunteer-shifts': true })
    renderRoute('/portal/evt-dataops-2027/volunteer')
    const card = (await screen.findByRole('heading', { name: 'Closing reception host' })).closest('li')!
    fireEvent.click(within(card).getByRole('button', { name: /Sign up/i }))
    expect(await within(card).findByText(/You’re signed up/i)).toBeInTheDocument()
  })
})

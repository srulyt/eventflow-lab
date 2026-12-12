import { http, HttpResponse } from 'msw'
import { ideaApi, ideaError, ideaTable, openIdeaDb } from '@/mocks/ideas-kit'
import { IDEA_ID, type Sponsor, type SponsorLead, type SponsorSummary } from './types'

function summarize(sponsor: Sponsor, leads: SponsorLead[]): SponsorSummary {
  const own = leads.filter((l) => l.sponsorId === sponsor.id)
  return {
    ...sponsor,
    leadCount: own.length,
    hotLeadCount: own.filter((l) => l.rating === 3).length,
    lastScanAt: own.reduce<string | null>((max, l) => (max === null || l.scannedAt > max ? l.scannedAt : max), null),
  }
}

/** Mock API under /api/v2/ideas/sponsor-lead-capture/. Persisted in db.ideas['sponsor-lead-capture'] and reset with the demo. */
export const handlers = [
  http.get(ideaApi(IDEA_ID, '/events/:eventId/sponsors'), async ({ params }) => {
    const ctx = await openIdeaDb()
    if (ctx.err) return ctx.err
    // Leads only exist once scanned, so totals follow the demo clock.
    const leads = Object.values(ideaTable<SponsorLead>(ctx.db, IDEA_ID, 'leads')).filter(
      (l) => l.eventId === params.eventId && l.scannedAt <= ctx.nowIso,
    )
    const sponsors = Object.values(ideaTable<Sponsor>(ctx.db, IDEA_ID, 'sponsors'))
      .filter((s) => s.eventId === params.eventId)
      .map((s) => summarize(s, leads))
      .sort((a, b) => b.leadCount - a.leadCount || a.name.localeCompare(b.name))
    return HttpResponse.json(sponsors)
  }),

  http.get(ideaApi(IDEA_ID, '/events/:eventId/sponsors/:sponsorId/leads'), async ({ params }) => {
    const ctx = await openIdeaDb()
    if (ctx.err) return ctx.err
    const sponsor = ideaTable<Sponsor>(ctx.db, IDEA_ID, 'sponsors')[String(params.sponsorId)]
    if (!sponsor || sponsor.eventId !== params.eventId) {
      return ideaError(404, 'sponsor_not_found', 'That sponsor is not part of this event.')
    }
    const leads = Object.values(ideaTable<SponsorLead>(ctx.db, IDEA_ID, 'leads'))
      .filter((l) => l.sponsorId === sponsor.id && l.scannedAt <= ctx.nowIso)
      .sort((a, b) => b.scannedAt.localeCompare(a.scannedAt))
    return HttpResponse.json({ sponsor: summarize(sponsor, leads), leads })
  }),
]

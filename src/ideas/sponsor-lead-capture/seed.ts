import type { MockDatabase } from '@/mocks/db/schema'
import { ideaTable } from '@/mocks/db/idea-store'
import { localToUtcIso } from '@/lib/time'
import { IDEA_ID, type LeadRating, type Sponsor, type SponsorLead, type SponsorTier } from './types'

const EVENT_ID = 'evt-dataops-2027'
const TZ = 'America/Chicago'
const EVENT_DAYS = ['2027-03-16', '2027-03-17', '2027-03-18']

const SPONSORS: [id: string, name: string, tier: SponsorTier, booth: string, leadCount: number][] = [
  ['spn-northwind-labs', 'Northwind Labs', 'Platinum', 'A-01', 26],
  ['spn-lumen-analytics', 'Lumen Analytics', 'Platinum', 'A-02', 22],
  ['spn-brightpath-cloud', 'Brightpath Cloud', 'Gold', 'B-07', 17],
  ['spn-quillstream', 'Quillstream', 'Gold', 'B-09', 14],
  ['spn-harbor-data', 'Harbor Data Systems', 'Gold', 'B-12', 12],
  ['spn-tessellate', 'Tessellate Software', 'Silver', 'C-03', 8],
  ['spn-copperline', 'Copperline Security', 'Silver', 'C-05', 6],
  ['spn-ember-pipelines', 'Ember Pipelines', 'Silver', 'C-08', 4],
]

const PEOPLE: [name: string, company: string, jobTitle: string][] = [
  ['Imani Okoye', 'Fernhill Logistics', 'Head of Data Platform'],
  ['Tomás Reyes', 'Alder & Finch Insurance', 'Analytics Engineering Manager'],
  ['Priya Venkataraman', 'Marlowe Health Group', 'Director of Data Engineering'],
  ['Jonas Eklund', 'Saltmarsh Retail', 'Senior Data Engineer'],
  ['Chloe Abernathy', 'Pinecrest Energy', 'VP, Data & Analytics'],
  ['Mateo Silva', 'Brackenridge Bank', 'Data Governance Lead'],
  ['Hannah Goldberg', 'Orchard Row Media', 'BI Developer'],
  ['Kwame Boateng', 'Vantage Freight', 'Chief Data Officer'],
  ['Sofia Lindqvist', 'Birchwood Pharma', 'Machine Learning Engineer'],
  ['Arjun Malhotra', 'Cobalt Harbor Airlines', 'Staff Data Engineer'],
  ['Elena Petrescu', 'Greywater Utilities', 'Data Architect'],
  ['Declan Murphy', 'Ironbridge Manufacturing', 'Platform Engineering Lead'],
  ['Yuki Tanabe', 'Meadowlark Foods', 'Analytics Manager'],
  ['Rosa Delgado', 'Tallow Creek Telecom', 'Director of Insights'],
  ['Idris Haddad', 'Quarry Lane Capital', 'Head of Data Science'],
  ['Freya Johansson', 'Stonebridge Travel', 'Data Product Manager'],
  ['Lucas Moreau', 'Kestrel Mobility', 'Principal Engineer'],
  ['Nadia Karimi', 'Willowbrook Education', 'Analytics Lead'],
  ['Samuel Adeyemi', 'Redfern Construction', 'IT Director'],
  ['Greta Novak', 'Lantern Bay Hotels', 'Senior Analyst'],
  ['Marcus Bellweather', 'Highfield Insurance', 'Data Platform Owner'],
  ['Anika Rao', 'Driftwood Software', 'Engineering Manager'],
  ['Liam O’Sullivan', 'Fairmont Ridge Mining', 'Data Operations Manager'],
  ['Zainab Hussein', 'Clearwater Municipal', 'Chief Information Officer'],
  ['Pablo Ferreira', 'Sundial Apparel', 'Data Engineer'],
  ['Ingrid Halvorsen', 'Northgate Shipping', 'Head of Analytics'],
  ['Dev Chaudhary', 'Amberfield Gaming', 'Lead Data Scientist'],
  ['Mei-Ling Zhou', 'Starling Pay', 'Director of Platform Engineering'],
  ['Colin Whitaker', 'Oakhurst Realty', 'Reporting Analyst'],
  ['Tamsin Ridley', 'Bluebell Pharmacy', 'Data Quality Manager'],
  ['Ravi Nair', 'Granite Peak Mining', 'Solutions Architect'],
  ['Beatriz Costa', 'Marigold Grocers', 'VP, Technology'],
  ['Everett Lowe', 'Copper Kettle Coffee', 'Analytics Engineer'],
  ['Solveig Berg', 'Fjordline Marine', 'Data Governance Analyst'],
  ['Tariq Aziz', 'Parkside Clinics', 'Director of Data Services'],
  ['Joelle Fontaine', 'Rue Verte Cosmetics', 'Head of BI'],
  ['Nikolai Petrov', 'Windmere Power', 'Senior Platform Engineer'],
  ['Adaeze Nwosu', 'Harvest Table Foods', 'Data Product Lead'],
  ['Bruno Castellano', 'Silverline Rail', 'Operations Analytics Lead'],
  ['Wren Calloway', 'Foxglove Studios', 'Data Engineer'],
]

const NOTES: Record<LeadRating, string[]> = {
  3: [
    'Wants a pricing quote before the end of the quarter.',
    'Evaluating replacements for their current pipeline tool; demo booked for next week.',
    'Budget approved for this year. Send the security questionnaire.',
    'Asked for an intro to our solutions team.',
    '',
  ],
  2: [
    'Interested in the data quality features. Follow up after the event.',
    'Wants a case study from a similar industry.',
    'Team is evaluating options next quarter.',
    '',
    'Asked about integrations with their warehouse.',
  ],
  1: ['Stopped by for the swag.', 'Student; no buying role.', '', 'Already uses a competitor.'],
}

/** Rating pattern chosen so every sponsor gets a realistic mix of hot, warm and cold leads. */
function ratingFor(sponsorIndex: number, leadIndex: number): LeadRating {
  const n = (sponsorIndex * 5 + leadIndex * 7) % 10
  if (n < 3) return 3
  if (n < 7) return 2
  return 1
}

/** Fictional, deterministic seed data for DataOps Summit 2027. Runs on every reset and scenario load. */
export function seed(db: MockDatabase): void {
  const sponsors = ideaTable<Sponsor>(db, IDEA_ID, 'sponsors')
  const leads = ideaTable<SponsorLead>(db, IDEA_ID, 'leads')

  SPONSORS.forEach(([id, name, tier, boothNumber, leadCount], sponsorIndex) => {
    sponsors[id] = { id, eventId: EVENT_ID, name, tier, boothNumber }

    for (let i = 0; i < leadCount; i++) {
      const [attendeeName, company, jobTitle] = PEOPLE[(sponsorIndex * 7 + i * 3) % PEOPLE.length]
      const day = EVENT_DAYS[Math.min(EVENT_DAYS.length - 1, Math.floor((i * EVENT_DAYS.length) / leadCount))]
      const minuteOfDay = 9 * 60 + ((i * 41 + sponsorIndex * 17) % 7) * 55 + (i % 5) * 9
      const hh = String(Math.floor(minuteOfDay / 60)).padStart(2, '0')
      const mm = String(minuteOfDay % 60).padStart(2, '0')
      const rating = ratingFor(sponsorIndex, i)
      const notePool = NOTES[rating]
      const leadId = `lead-${sponsorIndex + 1}-${i + 1}`
      leads[leadId] = {
        id: leadId,
        eventId: EVENT_ID,
        sponsorId: id,
        attendeeName,
        company,
        jobTitle,
        scannedAt: localToUtcIso(day, `${hh}:${mm}`, TZ),
        rating,
        note: notePool[(i + sponsorIndex) % notePool.length],
      }
    }
  })
}

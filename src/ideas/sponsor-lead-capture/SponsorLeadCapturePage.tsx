import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Download, Flame, ScanLine, Search, Store, Users } from 'lucide-react'
import { toast } from 'sonner'
import { useEventDetail } from '@/api/hooks'
import { PageHeader, StatCard, StatusPill, type PillTone } from '@/components/shared/Page'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { downloadCsv } from '@/lib/csv'
import { formatNumber } from '@/lib/format'
import { formatEventDayShort, formatEventTime } from '@/lib/time'
import { cn } from '@/lib/utils'
import { usePrototypeStore } from '@/prototype/store'
import { useSponsorLeads, useSponsors } from './api'
import { RATING_LABELS, type LeadRating, type SponsorSummary, type SponsorTier } from './types'

const TIER_TONE: Record<SponsorTier, PillTone> = { Platinum: 'info', Gold: 'neutral', Silver: 'neutral' }
const RATING_TONE: Record<LeadRating, PillTone> = { 3: 'success', 2: 'info', 1: 'neutral' }
const HEAD = 'bg-[#F3F5F8]'

/**
 * Sponsor lead capture (Organizer › Event day › Sponsor leads).
 * One route, two views: the sponsor list, and a sponsor's leads when `?sponsor=<id>` is set.
 */
export default function SponsorLeadCapturePage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [searchParams] = useSearchParams()
  const sponsorId = searchParams.get('sponsor')
  return sponsorId ? <SponsorDetail eventId={eventId} sponsorId={sponsorId} /> : <SponsorList eventId={eventId} />
}

function useZone(eventId: string | undefined) {
  const { data } = useEventDetail(eventId)
  return { event: data?.event, timeZone: data?.event.timeZone ?? 'America/Chicago' }
}

function ScanTime({ iso, timeZone }: { iso: string | null; timeZone: string }) {
  if (!iso) return <span className="text-muted-foreground">—</span>
  return (
    <span className="tabular text-muted-foreground">
      {formatEventDayShort(iso, timeZone)}, {formatEventTime(iso, timeZone)}
    </span>
  )
}

function SponsorList({ eventId }: { eventId: string | undefined }) {
  const clockIso = usePrototypeStore((s) => s.clockIso)
  const { event, timeZone } = useZone(eventId)
  const { data: sponsors, isLoading, isError, error, refetch } = useSponsors(eventId, clockIso)
  const [search, setSearch] = useState('')
  const [tier, setTier] = useState('all')

  const all = useMemo(() => sponsors ?? [], [sponsors])
  const totalLeads = all.reduce((sum, s) => sum + s.leadCount, 0)
  const totalHot = all.reduce((sum, s) => sum + s.hotLeadCount, 0)
  const withLeads = all.filter((s) => s.leadCount > 0).length

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return all.filter(
      (s) =>
        (tier === 'all' || s.tier === tier) &&
        (!q || s.name.toLowerCase().includes(q) || s.boothNumber.toLowerCase().includes(q)),
    )
  }, [all, search, tier])

  const filtering = search.trim() !== '' || tier !== 'all'

  return (
    <div>
      <PageHeader
        eyebrow={event?.name}
        title="Sponsor leads"
        description="See the leads each sponsor has captured by scanning attendee badges at their booth."
      />

      {isLoading ? (
        <LoadingState rows={6} label="Loading sponsor leads" />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => void refetch()} />
      ) : all.length === 0 ? (
        <EmptyState
          icon={<Store />}
          title="No sponsors at this event"
          description="Sponsors with a booth appear here once they have been added to the event."
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Sponsors" icon={<Store />} value={formatNumber(all.length)} hint={`${withLeads} with leads so far`} />
            <StatCard label="Leads captured" icon={<ScanLine />} value={formatNumber(totalLeads)} hint="Badge scans at sponsor booths" />
            <StatCard
              label="Hot leads"
              icon={<Flame />}
              value={formatNumber(totalHot)}
              hint="Rated 3 of 3 by the sponsor"
              progress={totalLeads > 0 ? Math.round((totalHot / totalLeads) * 100) : 0}
            />
            <StatCard
              label="Leads per sponsor"
              icon={<Users />}
              value={formatNumber(Math.round(totalLeads / all.length))}
              hint="Average across all sponsors"
            />
          </div>

          <section aria-label="Sponsors" className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <div className="flex flex-wrap items-center gap-2.5 border-b border-border/80 px-4 py-3.5">
              <div className="relative min-w-56 flex-1 sm:max-w-sm">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search sponsor or booth"
                  aria-label="Search sponsor or booth"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select value={tier} onValueChange={setTier}>
                <SelectTrigger className="w-40" aria-label="Filter by tier">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All tiers</SelectItem>
                  <SelectItem value="Platinum">Platinum</SelectItem>
                  <SelectItem value="Gold">Gold</SelectItem>
                  <SelectItem value="Silver">Silver</SelectItem>
                </SelectContent>
              </Select>
              <div className="tabular ml-auto text-sm text-muted-foreground" aria-live="polite">
                <span className="font-semibold text-foreground">{rows.length}</span> {rows.length === 1 ? 'sponsor' : 'sponsors'}
              </div>
            </div>

            {rows.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<Search />}
                  title="No sponsors match"
                  description="Try a different name or booth, or clear the filters."
                  action={
                    filtering ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSearch('')
                          setTier('all')
                        }}
                      >
                        Clear filters
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <Table containerClassName="max-h-[32rem] overflow-auto scrollbar-thin" aria-label="Sponsors and their leads">
                <TableHeader className="sticky top-0 z-10 shadow-[0_1px_0_0_var(--border)]">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className={HEAD}>Sponsor</TableHead>
                    <TableHead className={HEAD}>Tier</TableHead>
                    <TableHead className={HEAD}>Booth</TableHead>
                    <TableHead className={cn(HEAD, 'text-right')}>Leads</TableHead>
                    <TableHead className={cn(HEAD, 'text-right')}>Hot leads</TableHead>
                    <TableHead className={HEAD}>Last scan</TableHead>
                    <TableHead className={HEAD}>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((s) => (
                    <SponsorRow key={s.id} sponsor={s} timeZone={timeZone} />
                  ))}
                </TableBody>
              </Table>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

function SponsorRow({ sponsor, timeZone }: { sponsor: SponsorSummary; timeZone: string }) {
  const [, setSearchParams] = useSearchParams()
  const open = () => setSearchParams({ sponsor: sponsor.id })
  return (
    <TableRow
      className="cursor-pointer focus-visible:bg-muted focus-visible:outline-none"
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => e.key === 'Enter' && open()}
    >
      <TableCell className="py-3 font-medium text-foreground">{sponsor.name}</TableCell>
      <TableCell className="py-3">
        <StatusPill tone={TIER_TONE[sponsor.tier]} dot={false}>
          {sponsor.tier}
        </StatusPill>
      </TableCell>
      <TableCell className="tabular py-3 text-muted-foreground">{sponsor.boothNumber}</TableCell>
      <TableCell className="tabular py-3 text-right">{formatNumber(sponsor.leadCount)}</TableCell>
      <TableCell className="tabular py-3 text-right">{formatNumber(sponsor.hotLeadCount)}</TableCell>
      <TableCell className="py-3">
        <ScanTime iso={sponsor.lastScanAt} timeZone={timeZone} />
      </TableCell>
      <TableCell className="py-3 text-right">
        <Button
          variant="outline"
          size="sm"
          aria-label={`View leads for ${sponsor.name}`}
          onClick={(e) => {
            e.stopPropagation()
            open()
          }}
        >
          View leads
        </Button>
      </TableCell>
    </TableRow>
  )
}

function RatingCell({ rating }: { rating: LeadRating }) {
  return (
    <div className="flex items-center gap-2">
      <span className="tabular text-sm font-medium text-foreground">{rating} / 3</span>
      <StatusPill tone={RATING_TONE[rating]} dot={false}>
        {RATING_LABELS[rating]}
      </StatusPill>
    </div>
  )
}

function SponsorDetail({ eventId, sponsorId }: { eventId: string | undefined; sponsorId: string }) {
  const clockIso = usePrototypeStore((s) => s.clockIso)
  const { event, timeZone } = useZone(eventId)
  const { data, isLoading, isError, error, refetch } = useSponsorLeads(eventId, sponsorId, clockIso)
  const [search, setSearch] = useState('')
  const [rating, setRating] = useState('all')

  const sponsor = data?.sponsor
  const leads = useMemo(() => data?.leads ?? [], [data])
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return leads.filter(
      (l) =>
        (rating === 'all' || String(l.rating) === rating) &&
        (!q || [l.attendeeName, l.company, l.jobTitle, l.note].some((v) => v.toLowerCase().includes(q))),
    )
  }, [leads, search, rating])
  const filtering = search.trim() !== '' || rating !== 'all'

  function handleExport() {
    if (!sponsor) return
    downloadCsv(
      leads.map((l) => ({
        Sponsor: sponsor.name,
        Booth: sponsor.boothNumber,
        'Attendee name': l.attendeeName,
        Company: l.company,
        'Job title': l.jobTitle,
        'Scanned at': `${formatEventDayShort(l.scannedAt, timeZone)} ${formatEventTime(l.scannedAt, timeZone)}`,
        Rating: l.rating,
        'Rating label': RATING_LABELS[l.rating],
        Note: l.note,
      })),
      `${event?.slug ?? 'event'}-${sponsor.id.replace(/^spn-/, '')}-leads.csv`,
    )
    toast.success(`Exported ${leads.length} ${leads.length === 1 ? 'lead' : 'leads'} for ${sponsor.name}`)
  }

  return (
    <div>
      <PageHeader
        eyebrow={event?.name}
        title={sponsor?.name ?? 'Sponsor leads'}
        titleAdornment={sponsor ? <StatusPill tone={TIER_TONE[sponsor.tier]} dot={false}>{sponsor.tier}</StatusPill> : undefined}
        description={sponsor ? `Booth ${sponsor.boothNumber}. Leads captured by scanning attendee badges.` : 'Leads captured at this sponsor’s booth.'}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to={{ search: '' }}>
                <ArrowLeft />
                All sponsors
              </Link>
            </Button>
            <Button variant="outline" onClick={handleExport} disabled={!sponsor || leads.length === 0}>
              <Download />
              Export CSV
            </Button>
          </>
        }
      />

      {isLoading ? (
        <LoadingState rows={6} label="Loading leads" />
      ) : isError ? (
        <ErrorState title="Unable to load leads" message={error instanceof Error ? error.message : undefined} onRetry={() => void refetch()} />
      ) : !sponsor ? null : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Leads captured" icon={<ScanLine />} value={formatNumber(sponsor.leadCount)} />
            <StatCard
              label="Hot leads"
              icon={<Flame />}
              value={formatNumber(sponsor.hotLeadCount)}
              hint="Rated 3 of 3"
              progress={sponsor.leadCount > 0 ? Math.round((sponsor.hotLeadCount / sponsor.leadCount) * 100) : 0}
            />
            <StatCard
              label="Last scan"
              icon={<Users />}
              value={<span className="text-xl"><ScanTimeText iso={sponsor.lastScanAt} timeZone={timeZone} /></span>}
              hint={`Times shown in ${timeZone.replace('_', ' ')}`}
            />
          </div>

          {leads.length === 0 ? (
            <EmptyState
              icon={<ScanLine />}
              title="No leads captured yet"
              description="Leads appear here as soon as this sponsor scans an attendee badge at their booth."
              action={
                <Button variant="outline" size="sm" asChild>
                  <Link to={{ search: '' }}>All sponsors</Link>
                </Button>
              }
            />
          ) : (
            <section aria-label="Leads" className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
              <div className="flex flex-wrap items-center gap-2.5 border-b border-border/80 px-4 py-3.5">
                <div className="relative min-w-56 flex-1 sm:max-w-sm">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    placeholder="Search name, company, title or note"
                    aria-label="Search leads"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <Select value={rating} onValueChange={setRating}>
                  <SelectTrigger className="w-40" aria-label="Filter by rating">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All ratings</SelectItem>
                    <SelectItem value="3">3 · Hot</SelectItem>
                    <SelectItem value="2">2 · Warm</SelectItem>
                    <SelectItem value="1">1 · Cold</SelectItem>
                  </SelectContent>
                </Select>
                <div className="tabular ml-auto text-sm text-muted-foreground" aria-live="polite">
                  <span className="font-semibold text-foreground">{rows.length}</span> {rows.length === 1 ? 'lead' : 'leads'}
                </div>
              </div>

              {rows.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    icon={<Search />}
                    title="No leads match"
                    description="Try a different search, or clear the filters."
                    action={
                      filtering ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSearch('')
                            setRating('all')
                          }}
                        >
                          Clear filters
                        </Button>
                      ) : undefined
                    }
                  />
                </div>
              ) : (
                <Table containerClassName="max-h-[32rem] overflow-auto scrollbar-thin" aria-label={`Leads for ${sponsor.name}`}>
                  <TableHeader className="sticky top-0 z-10 shadow-[0_1px_0_0_var(--border)]">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className={HEAD}>Attendee</TableHead>
                      <TableHead className={HEAD}>Company</TableHead>
                      <TableHead className={HEAD}>Job title</TableHead>
                      <TableHead className={HEAD}>Scanned at</TableHead>
                      <TableHead className={HEAD}>Rating</TableHead>
                      <TableHead className={HEAD}>Note</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="py-3 font-medium text-foreground">{l.attendeeName}</TableCell>
                        <TableCell className="py-3">{l.company}</TableCell>
                        <TableCell className="py-3 text-muted-foreground">{l.jobTitle}</TableCell>
                        <TableCell className="py-3">
                          <ScanTime iso={l.scannedAt} timeZone={timeZone} />
                        </TableCell>
                        <TableCell className="py-3">
                          <RatingCell rating={l.rating} />
                        </TableCell>
                        <TableCell className="max-w-72 py-3 whitespace-normal text-muted-foreground">{l.note || '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  )
}

function ScanTimeText({ iso, timeZone }: { iso: string | null; timeZone: string }) {
  if (!iso) return <>No scans yet</>
  return (
    <>
      {formatEventDayShort(iso, timeZone)}, {formatEventTime(iso, timeZone)}
    </>
  )
}

import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Calendar,
  CreditCard,
  Lock,
  Mail,
  MapPin,
  Palette,
  Save,
  ScanLine,
  Ticket,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { InitialsAvatar, PageHeader, Panel, StatusPill } from '@/components/shared/Page'
import { ErrorState, LoadingState } from '@/components/shared/StateViews'
import { useEventDetail, useUpdateEvent } from '@/api/hooks'
import type { EventRecord } from '@/api/types'
import { formatDateRange } from '@/lib/time'
import { cn } from '@/lib/utils'

const TIMEZONES = [
  'America/Chicago',
  'America/New_York',
  'America/Denver',
  'America/Los_Angeles',
  'UTC',
]

const SECTIONS = [
  { id: 'settings-details', label: 'Event details', icon: Calendar },
  { id: 'settings-email', label: 'Email', icon: Mail },
  { id: 'settings-branding', label: 'Attendee Portal branding', icon: Palette },
  { id: 'settings-team', label: 'Team', icon: Users },
  { id: 'settings-plan', label: 'Plan & add-ons', icon: CreditCard },
] as const

const PLAN_PRICE = { starter: '$1,200/yr', pro: '$6,000/yr', enterprise: 'Custom pricing' } as const

function monogram(text: string) {
  const letters = text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return letters || 'EF'
}

function FormRow({
  label,
  help,
  htmlFor,
  children,
}: {
  label: string
  help?: string
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <div className="grid gap-2 py-4 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] md:gap-8 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-border/70">
      <div className="space-y-1">
        <Label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
          {label}
        </Label>
        {help && <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">{help}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

function SaveBar({
  dirty,
  pending,
  onReset,
  label,
}: {
  dirty: boolean
  pending: boolean
  onReset: () => void
  label: string
}) {
  return (
    <div className="flex items-center justify-end gap-2">
      <span className="mr-auto text-xs text-muted-foreground" aria-live="polite">
        {dirty ? 'You have unsaved changes' : 'All changes saved'}
      </span>
      <Button type="button" variant="ghost" size="sm" disabled={!dirty || pending} onClick={onReset}>
        Discard
      </Button>
      <Button type="submit" size="sm" disabled={!dirty || pending}>
        <Save data-icon="inline-start" />
        {pending ? 'Saving…' : label}
      </Button>
    </div>
  )
}

export function OrganizerSettingsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { data, isLoading, isError, error, refetch } = useEventDetail(eventId)
  const updateEvent = useUpdateEvent(eventId ?? '')

  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [venueName, setVenueName] = useState('')
  const [timeZone, setTimeZone] = useState('America/Chicago')
  const [emailSenderName, setEmailSenderName] = useState('')
  const [brandingAccentColor, setBrandingAccentColor] = useState('#2563EB')
  const [brandingLogoText, setBrandingLogoText] = useState('')
  const [activeSection, setActiveSection] = useState<string>(SECTIONS[0].id)

  const saved = data?.event
  const savedName = saved?.name ?? ''
  const savedCity = saved?.city ?? ''
  const savedVenue = saved?.venueName ?? ''
  const savedTz = saved?.timeZone ?? 'America/Chicago'
  const savedSender = saved?.emailSenderName ?? ''
  const savedColor = saved?.brandingAccentColor ?? '#2563EB'
  const savedLogo = saved?.brandingLogoText ?? ''

  // Each panel resyncs only when its own saved values change, so saving one panel keeps other drafts.
  useEffect(() => {
    setName(savedName)
    setCity(savedCity)
    setVenueName(savedVenue)
    setTimeZone(savedTz)
  }, [savedName, savedCity, savedVenue, savedTz])
  useEffect(() => setEmailSenderName(savedSender), [savedSender])
  useEffect(() => {
    setBrandingAccentColor(savedColor)
    setBrandingLogoText(savedLogo)
  }, [savedColor, savedLogo])

  const ready = Boolean(data)
  useEffect(() => {
    if (!ready || typeof IntersectionObserver === 'undefined') return
    const targets = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el !== null,
    )
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting)
        if (visible.length > 0) {
          visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
          setActiveSection(visible[0].target.id)
        }
      },
      { rootMargin: '-10% 0px -70% 0px' },
    )
    targets.forEach((t) => observer.observe(t))
    return () => observer.disconnect()
  }, [ready])

  if (isLoading) return <LoadingState rows={5} label="Loading event settings" />
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  const { account, event } = data

  const save = async (patch: Partial<EventRecord>, successMessage: string) => {
    try {
      await updateEvent.mutateAsync(patch)
      toast.success(successMessage)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings')
    }
  }

  const detailsDirty =
    name !== savedName || city !== savedCity || venueName !== savedVenue || timeZone !== savedTz
  const emailDirty = emailSenderName !== savedSender
  const brandingDirty = brandingAccentColor !== savedColor || brandingLogoText !== savedLogo

  const goTo = (id: string) => {
    setActiveSection(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const pending = updateEvent.isPending
  const previewAccent = /^#[0-9a-fA-F]{6}$/.test(brandingAccentColor) ? brandingAccentColor : savedColor

  return (
    <div>
      <PageHeader
        eyebrow={event.name}
        title="Settings"
        description="Event details, time zone, email sender, Attendee Portal branding, team members, and plan summary."
      />

      <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="hidden lg:block">
          <ul className="sticky top-24 space-y-1">
            {SECTIONS.map((s) => {
              const Icon = s.icon
              const active = activeSection === s.id
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => goTo(s.id)}
                    aria-current={active ? 'true' : undefined}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                      active
                        ? 'bg-accent text-accent-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {s.label}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="min-w-0 space-y-6">
          {/* Event details */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void save({ name, city, venueName, timeZone }, 'Event details saved')
            }}
          >
            <Panel
              id="settings-details"
              className="scroll-mt-24"
              title="Event details"
              description="The basics attendees see on the portal and in emails."
              footer={
                <SaveBar
                  dirty={detailsDirty}
                  pending={pending}
                  label="Save event details"
                  onReset={() => {
                    setName(savedName)
                    setCity(savedCity)
                    setVenueName(savedVenue)
                    setTimeZone(savedTz)
                  }}
                />
              }
            >
              <FormRow label="Event name" htmlFor="set-name" help="Shown at the top of the Attendee Portal.">
                <Input id="set-name" value={name} onChange={(e) => setName(e.target.value)} />
              </FormRow>
              <FormRow label="Venue" htmlFor="set-venue" help="Where the event takes place.">
                <Input id="set-venue" value={venueName} onChange={(e) => setVenueName(e.target.value)} />
              </FormRow>
              <FormRow label="City" htmlFor="set-city">
                <Input id="set-city" value={city} onChange={(e) => setCity(e.target.value)} />
              </FormRow>
              <FormRow
                label="Event time zone"
                htmlFor="set-tz"
                help="All session times are shown in this zone."
              >
                <Select value={timeZone} onValueChange={setTimeZone}>
                  <SelectTrigger id="set-tz" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormRow>
            </Panel>
          </form>

          {/* Email */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void save({ emailSenderName }, 'Email sender saved')
            }}
          >
            <Panel
              id="settings-email"
              className="scroll-mt-24"
              title="Email"
              description="How confirmations, reminders and announcements appear in attendee inboxes."
              footer={
                <SaveBar
                  dirty={emailDirty}
                  pending={pending}
                  label="Save email settings"
                  onReset={() => setEmailSenderName(savedSender)}
                />
              }
            >
              <FormRow
                label="Email sender name (per event)"
                htmlFor="set-sender"
                help="The “From” name on every email for this event."
              >
                <Input
                  id="set-sender"
                  value={emailSenderName}
                  onChange={(e) => setEmailSenderName(e.target.value)}
                />
              </FormRow>
            </Panel>
          </form>

          {/* Branding */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void save(
                { brandingAccentColor, brandingLogoText },
                'Attendee Portal branding saved',
              )
            }}
          >
            <Panel
              id="settings-branding"
              className="scroll-mt-24"
              title="Attendee Portal branding"
              description="Used in the Attendee Portal event hero banner."
              footer={
                <SaveBar
                  dirty={brandingDirty}
                  pending={pending}
                  label="Save branding"
                  onReset={() => {
                    setBrandingAccentColor(savedColor)
                    setBrandingLogoText(savedLogo)
                  }}
                />
              }
            >
              <FormRow label="Logo text" htmlFor="set-logo" help="Short organization name shown beside the monogram.">
                <Input
                  id="set-logo"
                  value={brandingLogoText}
                  onChange={(e) => setBrandingLogoText(e.target.value)}
                />
              </FormRow>
              <FormRow label="Accent color" htmlFor="set-color" help="Colors the hero badge and event accents.">
                <div className="flex items-center gap-2">
                  <input
                    id="set-color"
                    type="color"
                    aria-label="Accent color picker"
                    value={previewAccent}
                    onChange={(e) => setBrandingAccentColor(e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded-lg border border-input bg-card p-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  />
                  <Input
                    aria-label="Accent color hex value"
                    value={brandingAccentColor}
                    onChange={(e) => setBrandingAccentColor(e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>
              </FormRow>
              <div className="pt-4">
                <div className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Live preview
                </div>
                <div
                  className="rounded-2xl border p-5"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${previewAccent} 7%, white)`,
                    borderColor: `color-mix(in srgb, ${previewAccent} 22%, white)`,
                  }}
                  role="img"
                  aria-label={`Preview of the Attendee Portal hero for ${name || event.name} using accent ${previewAccent}`}
                >
                  <div
                    className="inline-flex max-w-full items-center gap-2.5 rounded-xl py-1.5 pr-3.5 pl-1.5 text-white shadow-card"
                    style={{ backgroundColor: previewAccent }}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/20 text-xs font-bold tracking-wide">
                      {monogram(brandingLogoText)}
                    </span>
                    <span className="truncate text-[0.6875rem] font-bold tracking-widest uppercase">
                      {brandingLogoText || 'Your logo text'}
                    </span>
                  </div>
                  <div className="mt-4 text-xl font-semibold text-foreground">{name || event.name}</div>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="size-4" aria-hidden="true" />
                      {formatDateRange(event.startDate, event.endDate)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-4" aria-hidden="true" />
                      {venueName || event.venueName}, {city || event.city}
                    </span>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <span
                      className="inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-medium text-white"
                      style={{ backgroundColor: previewAccent }}
                    >
                      My QR code
                    </span>
                    <span className="inline-flex h-9 items-center rounded-lg border border-border-strong bg-card px-3.5 text-sm font-medium">
                      Browse sessions
                    </span>
                  </div>
                </div>
              </div>
            </Panel>
          </form>

          {/* Team */}
          <Panel
            id="settings-team"
            className="scroll-mt-24"
            title={`Team (${account.name})`}
            description={`${account.team.length} ${account.team.length === 1 ? 'person has' : 'people have'} access to this account.`}
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-border/80">
              {account.team.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-5 py-3.5">
                  <InitialsAvatar name={m.name} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-foreground">{m.name}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {m.title} · {m.email}
                    </div>
                  </div>
                  <StatusPill tone={m.role === 'admin' ? 'info' : 'neutral'} dot={false} className="capitalize">
                    {m.role}
                  </StatusPill>
                </li>
              ))}
            </ul>
          </Panel>

          {/* Plan */}
          <Panel
            id="settings-plan"
            className="scroll-mt-24"
            title="Plan & add-ons"
            description={`Read-only subscription details for ${account.name} (customer since ${account.customerSince}).`}
          >
            <div className="grid gap-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
              <div className="rounded-xl border border-primary/25 bg-accent/60 p-5">
                <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Current plan
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold text-foreground capitalize">{account.plan}</span>
                  <span className="tabular text-sm text-muted-foreground">
                    ({PLAN_PRICE[account.plan]})
                  </span>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Lock className="size-3.5" aria-hidden="true" />
                  Contact your EventFlow account manager to change plans.
                </p>
              </div>
              <ul className="space-y-3 text-sm">
                <li className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-muted-foreground">
                    <ScanLine className="size-4" aria-hidden="true" />
                    Session Scan
                  </span>
                  <StatusPill tone={account.hasSessionScan ? 'success' : 'neutral'}>
                    {account.hasSessionScan ? 'Included (Enterprise)' : 'Not included — Enterprise only'}
                  </StatusPill>
                </li>
                <li className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-muted-foreground">
                    <Ticket className="size-4" aria-hidden="true" />
                    Session Reservations add-on
                  </span>
                  <StatusPill tone={account.hasReservationsAddon ? 'success' : 'neutral'}>
                    {account.hasReservationsAddon
                      ? 'Enabled ($12,000/yr)'
                      : 'Not enabled — Enterprise add-on'}
                  </StatusPill>
                </li>

              </ul>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}

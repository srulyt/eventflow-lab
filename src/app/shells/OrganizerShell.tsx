import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  BarChart3,
  CalendarDays,
  Check,
  ChevronsUpDown,
  ExternalLink,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  MapPin,
  Megaphone,
  Menu,
  Plug,
  QrCode,
  ScanLine,
  Settings,
  Ticket,
  Users,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { EventFlowWordmark } from '@/components/shared/EventFlowWordmark'
import { InitialsAvatar, StatusPill } from '@/components/shared/Page'
import { useAccountDetail, useEventDetail } from '@/api/hooks'
import type { AccountRecord, EventRecord } from '@/api/types'
import { usePrototypeStore } from '@/prototype/store'
import { PERSONAS } from '@/prototype/personas'
import { formatDateRange } from '@/lib/time'
import { getEventPhase } from '@/lib/event-phase'
import { cn } from '@/lib/utils'
import { getIdeaRoutes } from '@/ideas'
import { IdeaMarker } from '@/ideas/IdeaRouteGate'
import { isFlagEnabled } from '@/prototype/flags'

interface NavItem {
  to: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  requiresSessionScan?: boolean
  requiresReservationsAddon?: boolean
  /** Contributed by a feature-flagged idea (src/ideas/). */
  idea?: boolean
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Plan',
    items: [
      { to: 'overview', label: 'Overview', icon: LayoutDashboard },
      { to: 'registrations', label: 'Registrations', icon: Users },
      { to: 'sessions', label: 'Sessions', icon: CalendarDays },
      { to: 'reservations', label: 'Reservations', icon: Ticket, requiresReservationsAddon: true },
    ],
  },
  {
    label: 'Event day',
    items: [
      { to: 'checkin', label: 'Check-in & badges', icon: QrCode },
      { to: 'session-scan', label: 'Session Scan', icon: ScanLine, requiresSessionScan: true },
      { to: 'announcements', label: 'Announcements', icon: Megaphone },
    ],
  },
  {
    label: 'Insights',
    items: [{ to: 'reports', label: 'Reports', icon: BarChart3 }],
  },
  {
    label: 'Setup',
    items: [
      { to: 'integrations', label: 'Integrations', icon: Plug },
      { to: 'settings', label: 'Settings', icon: Settings },
    ],
  },
]

const IDEA_NAV = getIdeaRoutes('organizer').filter((r) => r.nav)

const PLAN_LABEL: Record<AccountRecord['plan'], string> = {
  starter: 'Starter plan',
  pro: 'Pro plan',
  enterprise: 'Enterprise plan',
}

function EventContextCard({ event, clockIso }: { event: EventRecord; clockIso: string }) {
  const phase = getEventPhase(event, clockIso)
  return (
    <div className="rounded-xl border border-border bg-card p-3.5 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <StatusPill tone={phase.tone}>{phase.label}</StatusPill>
        <span className="tabular text-xs font-medium text-muted-foreground">{phase.detail}</span>
      </div>
      <div className="mt-2.5 text-sm leading-snug font-semibold text-foreground">{event.name}</div>
      <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
        <CalendarDays className="size-3.5 shrink-0" />
        {formatDateRange(event.startDate, event.endDate)} {event.startDate.slice(0, 4)}
      </div>
      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
        <MapPin className="size-3.5 shrink-0" />
        <span className="truncate">{event.city}</span>
      </div>
    </div>
  )
}

function SidebarNav({
  eventId,
  account,
  onNavigate,
}: {
  eventId: string
  account?: AccountRecord
  onNavigate?: () => void
}) {
  const flags = usePrototypeStore((s) => s.flags)
  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: [
      ...group.items,
      ...IDEA_NAV.filter((r) => (r.nav?.group ?? 'Plan') === group.label && isFlagEnabled(flags, r.flagId)).map(
        (r): NavItem => ({ to: r.path, label: r.nav!.label, icon: r.nav!.icon, idea: true }),
      ),
    ],
  }))

  return (
    <nav aria-label="Event navigation" className="space-y-5">
      {groups.map((group) => (
        <div key={group.label}>
          <div className="mb-1.5 px-3 text-[0.6875rem] font-semibold tracking-wider text-[#7A8394] uppercase">
            {group.label}
          </div>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              if (item.requiresReservationsAddon && account && !account.hasReservationsAddon) return null
              const isPlanDisabled = Boolean(item.requiresSessionScan && account && !account.hasSessionScan)
              const Icon = item.icon

              if (isPlanDisabled) {
                return (
                  <li key={item.to}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div
                          aria-disabled="true"
                          tabIndex={0}
                          className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm text-[#8A93A3] select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          <Icon className="size-4 shrink-0" />
                          <span className="flex-1">{item.label}</span>
                          <Lock className="size-3.5" aria-hidden="true" />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="right">Enterprise plan</TooltipContent>
                    </Tooltip>
                  </li>
                )
              }

              return (
                <li key={item.to}>
                  <NavLink
                    to={`/organizer/${eventId}/${item.to}`}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                        isActive
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r-full before:bg-primary'
                          : 'text-[#3B4455] hover:bg-[#EEF0F4] hover:text-foreground',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className={cn('size-4 shrink-0', isActive ? 'text-primary' : 'text-[#6B7486]')} />
                        <span className="flex-1">{item.label}</span>
                        {item.idea && <IdeaMarker />}
                      </>
                    )}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function PlanFooter({ account }: { account?: AccountRecord }) {
  if (!account) return null
  return (
    <div className="rounded-lg border border-dashed border-border-strong px-3 py-2.5 text-xs text-muted-foreground">
      <div className="font-semibold text-foreground">{PLAN_LABEL[account.plan]}</div>
      <div className="mt-0.5 leading-relaxed">
        {account.plan === 'enterprise'
          ? [account.hasSessionScan && 'Session Scan', account.hasReservationsAddon && 'Reservations add-on']
              .filter(Boolean)
              .join(' · ') || 'No add-ons'
          : 'Session Scan and Reservations need Enterprise'}
      </div>
    </div>
  )
}

export function OrganizerShell() {
  const { eventId, accountId: routeAccountId } = useParams<{ eventId: string; accountId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { personaId, accountId, clockIso, setAccountAndEvent } = usePrototypeStore()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const { data: eventDetail } = useEventDetail(eventId)
  const resolvedAccountId = eventDetail?.account.id ?? routeAccountId ?? accountId
  const { data: accountDetail } = useAccountDetail(resolvedAccountId)

  const account = eventDetail?.account ?? accountDetail?.account
  const event = eventDetail?.event
  const persona =
    resolvedAccountId === PERSONAS['organizer-small'].accountId
      ? PERSONAS['organizer-small']
      : personaId.startsWith('organizer')
        ? PERSONAS[personaId]
        : PERSONAS['organizer-enterprise']

  const accountHome = `/organizer/accounts/${resolvedAccountId}`
  const currentSection = location.pathname.split('/')[3] ?? 'overview'

  const switchEvent = (id: string) => {
    setAccountAndEvent(resolvedAccountId, id)
    navigate(`/organizer/${id}/${eventId ? currentSection : 'overview'}`)
  }

  return (
    <div className="flex min-h-[calc(100vh-var(--proto-offset,0px))] flex-col bg-background">
      <header className="sticky top-(--proto-offset,0px) z-30 border-b border-[#DDE1E7] bg-[#F1F3F6]/95 backdrop-blur supports-backdrop-filter:bg-[#F1F3F6]/85">
        <div className="flex h-14 items-center gap-2 px-3 sm:px-5">
          {eventId && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              aria-label="Open event navigation"
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu />
            </Button>
          )}

          <Link
            to={accountHome}
            className="flex shrink-0 items-center gap-2 rounded-md px-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            aria-label="EventFlow Organizer, account home"
          >
            <EventFlowWordmark className="text-[1.125rem]" />
            <span className="hidden rounded-md bg-[#E2E6EC] px-1.5 py-0.5 text-[0.6875rem] font-semibold text-[#475063] sm:inline">
              Organizer
            </span>
          </Link>

          <span aria-hidden="true" className="mx-1 hidden h-5 w-px bg-[#D3D8E0] sm:block" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Switch event"
                className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[#E4E8EE] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-expanded:bg-[#E4E8EE]"
              >
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="hidden truncate text-[0.6875rem] font-medium text-muted-foreground sm:block">
                    {account?.name ?? 'Loading account…'}
                  </span>
                  <span className="max-w-[46vw] truncate text-sm font-semibold text-foreground sm:max-w-xs">
                    {event?.name ?? 'All events'}
                  </span>
                </span>
                <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-80">
              <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                {account?.name} events
              </DropdownMenuLabel>
              <div className="max-h-80 overflow-y-auto">
                {accountDetail?.events.map((ev) => {
                  const phase = getEventPhase(ev, clockIso)
                  return (
                    <DropdownMenuItem key={ev.id} onClick={() => switchEvent(ev.id)} className="items-start gap-2.5 py-2">
                      <span className="mt-0.5 flex size-4 items-center justify-center">
                        {ev.id === event?.id && <Check className="size-4 text-primary" />}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-medium">{ev.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatDateRange(ev.startDate, ev.endDate)} {ev.startDate.slice(0, 4)} · {ev.city.split(',')[0]}
                        </span>
                      </span>
                      <StatusPill tone={phase.tone} className="mt-0.5">
                        {phase.label}
                      </StatusPill>
                    </DropdownMenuItem>
                  )
                })}
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate(accountHome)}>
                <LayoutGrid />
                All events
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            {event && (
              <Button variant="outline" size="sm" asChild className="hidden md:inline-flex">
                <Link to={`/portal/${event.id}`}>
                  <ExternalLink />
                  Preview portal
                </Link>
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`User menu: ${persona.name}`}
                  className="flex items-center gap-2 rounded-full py-1 pr-1 pl-1 transition-colors hover:bg-[#E4E8EE] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:pr-2.5"
                >
                  <InitialsAvatar name={persona.name} size="sm" className="bg-primary text-white" />
                  <span className="hidden text-sm font-medium text-foreground md:inline">{persona.name}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>
                  <div className="text-sm font-semibold text-foreground">{persona.name}</div>
                  <div className="text-xs font-normal text-muted-foreground">{persona.role}</div>
                  <div className="text-xs font-normal text-muted-foreground">{persona.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate(accountHome)}>Account home</DropdownMenuItem>
                {event && (
                  <>
                    <DropdownMenuItem onClick={() => navigate(`/portal/${event.id}`)}>Preview Attendee Portal</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(`/register/${event.id}`)}>
                      Public registration page
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/')}>Back to Prototype Launcher</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="flex min-w-0 flex-1">
        {eventId && (
          <aside className="sticky top-[calc(var(--proto-offset,0px)+3.5rem)] hidden h-[calc(100vh-var(--proto-offset,0px)-3.5rem)] w-64 shrink-0 flex-col gap-5 overflow-y-auto border-r border-sidebar-border bg-sidebar px-3 py-4 scrollbar-thin lg:flex">
            {event && <EventContextCard event={event} clockIso={clockIso} />}
            <SidebarNav eventId={eventId} account={account} />
            <div className="mt-auto">
              <PlanFooter account={account} />
            </div>
          </aside>
        )}

        {eventId && (
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetContent side="left" className="w-72 gap-0 overflow-y-auto bg-sidebar p-0">
              <SheetHeader className="border-b border-border px-4 py-3">
                <SheetTitle>
                  <EventFlowWordmark />
                </SheetTitle>
                <SheetDescription className="sr-only">Event navigation</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-5 px-3 py-4">
                {event && <EventContextCard event={event} clockIso={clockIso} />}
                <SidebarNav eventId={eventId} account={account} onNavigate={() => setMobileNavOpen(false)} />
                <PlanFooter account={account} />
              </div>
            </SheetContent>
          </Sheet>
        )}

        <main id="main-content" className="min-w-0 flex-1">
          <div className={cn('mx-auto w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8', eventId ? 'max-w-[1440px]' : 'max-w-6xl')}>
            <Outlet key={eventId ?? resolvedAccountId} />
          </div>
        </main>
      </div>
    </div>
  )
}

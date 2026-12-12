import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom'
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  LayoutDashboard,
  Megaphone,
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EventFlowWordmark } from '@/components/shared/EventFlowWordmark'
import { useAccountDetail, useEventDetail } from '@/api/hooks'
import { usePrototypeStore } from '@/prototype/store'
import { PERSONAS } from '@/prototype/personas'
import { initialsFromName } from '@/lib/format'
import { cn } from '@/lib/utils'

interface NavItem {
  to: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  requiresSessionScan?: boolean
  requiresReservationsAddon?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { to: 'overview', label: 'Overview', icon: LayoutDashboard },
  { to: 'registrations', label: 'Registrations', icon: Users },
  { to: 'sessions', label: 'Sessions', icon: CalendarDays },
  { to: 'reservations', label: 'Reservations', icon: Ticket, requiresReservationsAddon: true },
  { to: 'checkin', label: 'Check-in & badges', icon: QrCode },
  { to: 'session-scan', label: 'Session Scan', icon: ScanLine, requiresSessionScan: true },
  { to: 'announcements', label: 'Announcements', icon: Megaphone },
  { to: 'reports', label: 'Reports', icon: BarChart3 },
  { to: 'integrations', label: 'Integrations', icon: Plug },
  { to: 'settings', label: 'Settings', icon: Settings },
]

export function OrganizerShell() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()
  const { personaId, accountId, setAccountAndEvent } = usePrototypeStore()
  const persona = PERSONAS[personaId]

  const { data: eventDetail } = useEventDetail(eventId)
  const resolvedAccountId = eventDetail?.account.id ?? accountId
  const { data: accountDetail } = useAccountDetail(resolvedAccountId)

  const account = eventDetail?.account ?? accountDetail?.account
  const event = eventDetail?.event

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Light gray top bar with hairline bottom border */}
      <header className="sticky top-0 z-30 flex min-h-13 flex-wrap items-center justify-between gap-1 border-b border-neutral-200 bg-neutral-100/95 px-3 py-1 backdrop-blur-sm sm:flex-nowrap sm:px-4">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            to={`/organizer/accounts/${resolvedAccountId}`}
            className="flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded"
          >
            <EventFlowWordmark />
            <Badge
              variant="secondary"
              className="hidden bg-neutral-200/80 text-neutral-700 font-medium text-[11px] sm:inline-flex"
            >
              Organizer
            </Badge>
          </Link>

          <span className="hidden text-neutral-300 sm:inline">/</span>

          <Link
            to={`/organizer/accounts/${resolvedAccountId}`}
            className="hidden truncate text-sm font-medium text-neutral-700 hover:text-neutral-950 sm:block"
          >
            {account?.name ?? 'Loading account…'}
          </Link>

          {event && (
            <>
              <span className="text-neutral-300">/</span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 min-w-0 shrink gap-1.5 font-semibold text-neutral-900">
                    <span className="max-w-36 truncate sm:max-w-[240px]">{event.name}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-72 max-h-96 overflow-y-auto">
                  <DropdownMenuLabel className="text-xs text-neutral-500">
                    Switch event ({account?.name})
                  </DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => navigate(`/organizer/accounts/${resolvedAccountId}`)}>
                    <ClipboardCheck className="h-3.5 w-3.5 mr-2" />
                    All events (Account home)
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {accountDetail?.events.map((ev) => (
                    <DropdownMenuItem
                      key={ev.id}
                      onClick={() => {
                        setAccountAndEvent(resolvedAccountId, ev.id)
                        navigate(`/organizer/${ev.id}/sessions`)
                      }}
                      className={cn(ev.id === event.id && 'bg-blue-50 text-[#1D4ED8] font-medium')}
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="truncate">{ev.name}</span>
                        <span className="text-[11px] text-neutral-500">
                          {ev.startDate} · {ev.city} · {ev.status}
                        </span>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>

        {/* User menu */}
        <div className="flex items-center gap-2 shrink-0">
          {event && (
            <Button variant="outline" size="xs" asChild className="hidden lg:inline-flex">
              <Link to={`/portal/${event.id}`}>Preview portal</Link>
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button aria-label={`User menu: ${persona.name}`} variant="ghost" size="sm" className="gap-2 h-8">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-[11px] font-semibold text-white">
                  {initialsFromName(persona.name)}
                </span>
                <span className="hidden md:inline text-sm text-neutral-800">{persona.name}</span>
                <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="text-sm font-medium">{persona.name}</div>
                <div className="text-xs font-normal text-neutral-500">{persona.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate(`/organizer/accounts/${resolvedAccountId}`)}>
                Account home
              </DropdownMenuItem>
              {event && (
                <DropdownMenuItem onClick={() => navigate(`/register/${event.id}`)}>
                  Public registration page
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/')}>
                Back to Prototype Launcher
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex flex-1 min-w-0 flex-col md:flex-row">
        {/* Left sidebar nav when inside an event */}
        {eventId && (
          <aside className="shrink-0 border-b border-neutral-200 bg-neutral-50/70 py-2 md:w-56 md:border-r md:border-b-0 md:py-3">
            <nav aria-label="Event navigation" className="flex gap-1 overflow-x-auto px-2 md:block md:space-y-0.5">
              {NAV_ITEMS.map((item) => {
                // Reservations only appears with the add-on
                if (item.requiresReservationsAddon && account && !account.hasReservationsAddon) {
                  return null
                }

                // Features the account's plan doesn't include appear disabled with "Enterprise plan" tooltip
                const isPlanDisabled = Boolean(
                  item.requiresSessionScan && account && !account.hasSessionScan,
                )

                const Icon = item.icon

                if (isPlanDisabled) {
                  return (
                    <Tooltip key={item.to}>
                      <TooltipTrigger asChild>
                        <div
                          aria-disabled="true"
                          tabIndex={0}
                          className="flex shrink-0 cursor-not-allowed items-center gap-2.5 rounded-md px-3 py-2 text-sm text-neutral-500 select-none"
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="right">Enterprise plan</TooltipContent>
                    </Tooltip>
                  )
                }

                return (
                  <NavLink
                    key={item.to}
                    to={`/organizer/${eventId}/${item.to}`}
                    className={({ isActive }) =>
                      cn(
                        'flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors border-l-2',
                        isActive
                          ? 'border-[#2563EB] bg-blue-50 text-[#1D4ED8]'
                          : 'border-transparent text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950',
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>
          </aside>
        )}

        <main className="flex-1 min-w-0 bg-white px-4 py-5 sm:px-6 sm:py-6">
          <Outlet key={eventId ?? resolvedAccountId} />
        </main>
      </div>
    </div>
  )
}

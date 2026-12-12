import { Link, NavLink, Outlet, useParams } from 'react-router-dom'
import { Bell, Calendar, CalendarCheck, Home, Map as MapIcon } from 'lucide-react'
import { EventFlowWordmark } from '@/components/shared/EventFlowWordmark'
import { InitialsAvatar } from '@/components/shared/Page'
import { useEventDetail } from '@/api/hooks'
import { PERSONAS } from '@/prototype/personas'
import { formatDateRange } from '@/lib/time'
import { cn } from '@/lib/utils'
import { getIdeaRoutes } from '@/ideas'
import { IdeaMarker } from '@/ideas/IdeaRouteGate'
import { isFlagEnabled } from '@/prototype/flags'
import { usePrototypeStore } from '@/prototype/store'

interface PortalNavItem {
  to: string
  label: string
  shortLabel: string
  icon: React.ComponentType<{ className?: string }>
  end: boolean
  idea?: boolean
}

const IDEA_NAV = getIdeaRoutes('portal').filter((r) => r.nav)

const PORTAL_NAV: PortalNavItem[] = [
  { to: '', label: 'Event home', shortLabel: 'Home', icon: Home, end: true },
  { to: 'sessions', label: 'Sessions', shortLabel: 'Sessions', icon: Calendar, end: false },
  { to: 'agenda', label: 'My Agenda', shortLabel: 'Agenda', icon: CalendarCheck, end: false },
  { to: 'map', label: 'Venue map', shortLabel: 'Map', icon: MapIcon, end: false },
  { to: 'announcements', label: 'Announcements', shortLabel: 'Updates', icon: Bell, end: false },
]

export function PortalShell() {
  const { eventId } = useParams<{ eventId: string }>()
  const { data } = useEventDetail(eventId)
  const event = data?.event
  const attendee = PERSONAS.attendee
  const flags = usePrototypeStore((s) => s.flags)
  const navItems: PortalNavItem[] = [
    ...PORTAL_NAV,
    ...IDEA_NAV.filter((r) => isFlagEnabled(flags, r.flagId)).map((r) => ({
      to: r.path,
      label: r.nav!.label,
      shortLabel: r.nav!.shortLabel ?? r.nav!.label,
      icon: r.nav!.icon,
      end: false,
      idea: true,
    })),
  ]

  const cityShort = event?.city.split(',')[0] ?? ''
  const dateLabel = event ? formatDateRange(event.startDate, event.endDate) : ''

  return (
    <div className="flex min-h-[calc(100vh-var(--proto-offset,0px))] flex-col bg-background pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="sticky top-(--proto-offset,0px) z-30 border-b border-border bg-card/95 backdrop-blur supports-backdrop-filter:bg-card/85">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to={`/portal/${eventId}`}
              className="shrink-0 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              aria-label="EventFlow Attendee Portal home"
            >
              <EventFlowWordmark className="text-base sm:text-lg" />
            </Link>
            {event && (
              <>
                <span aria-hidden="true" className="hidden h-5 w-px bg-border sm:block" />
                <p className="min-w-0 truncate text-xs text-muted-foreground sm:text-sm">
                  <span className="font-semibold text-foreground">{event.name}</span>
                  <span className="hidden sm:inline">
                    {' '}
                    | {cityShort}, {dateLabel}
                  </span>
                </p>
              </>
            )}
          </div>

          <Link
            to={`/portal/${eventId}/me`}
            aria-label="My registration and QR code"
            className="flex shrink-0 items-center gap-2 rounded-full p-0.5 transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:pr-3"
          >
            <InitialsAvatar name={attendee.name} size="sm" />
            <span className="hidden text-sm font-medium text-foreground sm:inline">Me</span>
          </Link>
        </div>

        <nav aria-label="Attendee portal navigation" className="hidden md:block">
          <div className="mx-auto flex max-w-5xl items-center gap-1 px-4 sm:px-6">
            {navItems.map((item) => {
              const Icon = item.icon
              const target = item.to ? `/portal/${eventId}/${item.to}` : `/portal/${eventId}`
              return (
                <NavLink
                  key={item.label}
                  to={target}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      '-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                      isActive
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:border-border-strong hover:text-foreground',
                    )
                  }
                >
                  <Icon className="size-4" />
                  {item.label}
                  {item.idea && <IdeaMarker />}
                </NavLink>
              )
            })}
          </div>
        </nav>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
        <Outlet key={eventId} />
      </main>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="grid" style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}>
          {navItems.map((item) => {
            const Icon = item.icon
            const target = item.to ? `/portal/${eventId}/${item.to}` : `/portal/${eventId}`
            return (
              <NavLink
                key={item.label}
                to={target}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'group flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-medium focus-visible:outline-none',
                    isActive ? 'text-primary' : 'text-[#5A6372]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'flex h-7 w-12 items-center justify-center rounded-full transition-colors group-focus-visible:ring-2 group-focus-visible:ring-ring',
                        isActive && 'bg-accent',
                      )}
                    >
                      <Icon className="size-5" />
                    </span>
                    <span>{item.shortLabel}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

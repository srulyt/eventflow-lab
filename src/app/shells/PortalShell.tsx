import { Link, NavLink, Outlet, useParams } from 'react-router-dom'
import {
  Bell,
  Calendar,
  CalendarCheck,
  Home,
  Map as MapIcon,
  User,
} from 'lucide-react'
import { EventFlowWordmark } from '@/components/shared/EventFlowWordmark'
import { useEventDetail } from '@/api/hooks'
import { formatDateRange } from '@/lib/time'
import { cn } from '@/lib/utils'

const PORTAL_NAV = [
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

  const cityShort = event?.city.split(',')[0] ?? ''
  const dateLabel = event ? formatDateRange(event.startDate, event.endDate) : ''

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50/50 pb-16 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={`/portal/${eventId}`}
              className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded"
            >
              <EventFlowWordmark className="text-base sm:text-lg" />
            </Link>
            {event && (
              <>
                <span className="text-neutral-300 hidden sm:inline">|</span>
                <span className="truncate text-xs sm:text-sm font-medium text-neutral-700">
                  {event.name} | {cityShort}, {dateLabel}
                </span>
              </>
            )}
          </div>

          <Link
            to={`/portal/${eventId}/me`}
            aria-label="My registration and QR code"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <User className="h-4 w-4" />
          </Link>
        </div>

        {/* Desktop horizontal navigation */}
        <nav
          aria-label="Attendee portal navigation"
          className="hidden md:block border-t border-neutral-100 bg-white"
        >
          <div className="mx-auto flex max-w-5xl items-center gap-1 px-4">
            {PORTAL_NAV.map((item) => {
              const Icon = item.icon
              const target = item.to ? `/portal/${eventId}/${item.to}` : `/portal/${eventId}`
              return (
                <NavLink
                  key={item.label}
                  to={target}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'border-[#2563EB] text-[#2563EB]'
                        : 'border-transparent text-neutral-600 hover:text-neutral-900',
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              )
            })}
          </div>
        </nav>
      </header>

      {/* Main content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:py-6">
        <Outlet key={eventId} />
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-neutral-200 bg-white md:hidden"
      >
        <div className="grid grid-cols-5">
          {PORTAL_NAV.map((item) => {
            const Icon = item.icon
            const target = item.to ? `/portal/${eventId}/${item.to}` : `/portal/${eventId}`
            return (
              <NavLink
                key={item.label}
                to={target}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium min-h-[54px]',
                    isActive ? 'text-[#2563EB]' : 'text-neutral-600',
                  )
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

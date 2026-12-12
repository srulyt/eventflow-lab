import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { LoadingState } from '@/components/shared/StateViews'
import { OrganizerShell } from './shells/OrganizerShell'
import { PortalShell } from './shells/PortalShell'
import { LauncherPage } from '@/prototype/LauncherPage'
import { getIdeaRoutes } from '@/ideas'
import { IdeaRouteGate } from '@/ideas/IdeaRouteGate'

const OutboxPage = lazy(() => import('@/prototype/OutboxPage').then((m) => ({ default: m.OutboxPage })))
const IdeasPage = lazy(() => import('@/prototype/IdeasPage').then((m) => ({ default: m.IdeasPage })))
const FeedbackPage = lazy(() => import('@/prototype/FeedbackPage').then((m) => ({ default: m.FeedbackPage })))
const DesignSystemPage = lazy(() => import('@/prototype/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage })))
const ComparePage = lazy(() => import('@/prototype/ComparePage').then((m) => ({ default: m.ComparePage })))
const AccountHomePage = lazy(() => import('@/features/organizer/AccountHomePage').then((m) => ({ default: m.AccountHomePage })))
const OrganizerOverviewPage = lazy(() => import('@/features/organizer/OverviewPage').then((m) => ({ default: m.OrganizerOverviewPage })))
const OrganizerRegistrationsPage = lazy(() => import('@/features/organizer/RegistrationsPage').then((m) => ({ default: m.OrganizerRegistrationsPage })))
const OrganizerSessionsPage = lazy(() => import('@/features/organizer/SessionsPage').then((m) => ({ default: m.OrganizerSessionsPage })))
const OrganizerReservationsPage = lazy(() => import('@/features/organizer/ReservationsPage').then((m) => ({ default: m.OrganizerReservationsPage })))
const OrganizerCheckInPage = lazy(() => import('@/features/organizer/CheckInPage').then((m) => ({ default: m.OrganizerCheckInPage })))
const OrganizerSessionScanPage = lazy(() => import('@/features/organizer/SessionScanPage').then((m) => ({ default: m.OrganizerSessionScanPage })))
const OrganizerAnnouncementsPage = lazy(() => import('@/features/organizer/AnnouncementsPage').then((m) => ({ default: m.OrganizerAnnouncementsPage })))
const OrganizerReportsPage = lazy(() => import('@/features/organizer/ReportsPage').then((m) => ({ default: m.OrganizerReportsPage })))
const OrganizerIntegrationsPage = lazy(() => import('@/features/organizer/IntegrationsPage').then((m) => ({ default: m.OrganizerIntegrationsPage })))
const OrganizerSettingsPage = lazy(() => import('@/features/organizer/SettingsPage').then((m) => ({ default: m.OrganizerSettingsPage })))
const PortalHomePage = lazy(() => import('@/features/portal/PortalHomePage').then((m) => ({ default: m.PortalHomePage })))
const PortalSessionsPage = lazy(() => import('@/features/portal/PortalSessionsPage').then((m) => ({ default: m.PortalSessionsPage })))
const PortalSessionDetailPage = lazy(() => import('@/features/portal/PortalSessionDetailPage').then((m) => ({ default: m.PortalSessionDetailPage })))
const PortalAgendaPage = lazy(() => import('@/features/portal/PortalAgendaPage').then((m) => ({ default: m.PortalAgendaPage })))
const PortalVenueMapPage = lazy(() => import('@/features/portal/PortalVenueMapPage').then((m) => ({ default: m.PortalVenueMapPage })))
const PortalAnnouncementsPage = lazy(() => import('@/features/portal/PortalAnnouncementsPage').then((m) => ({ default: m.PortalAnnouncementsPage })))
const PortalMePage = lazy(() => import('@/features/portal/PortalMePage').then((m) => ({ default: m.PortalMePage })))
const PublicRegistrationPage = lazy(() => import('@/features/registration/PublicRegistrationPage').then((m) => ({ default: m.PublicRegistrationPage })))
const StaffAppPage = lazy(() => import('@/features/staff/StaffAppPage').then((m) => ({ default: m.StaffAppPage })))

const ORGANIZER_IDEA_ROUTES = getIdeaRoutes('organizer')
const PORTAL_IDEA_ROUTES = getIdeaRoutes('portal')
const STANDALONE_IDEA_ROUTES = getIdeaRoutes('standalone')

export function AppRoutes() {
  return (
    <Suspense fallback={<div className="p-5"><LoadingState rows={4} label="Opening EventFlow screen" /></div>}>
    <Routes>
      {/* Prototype launcher & tools */}
      <Route path="/" element={<LauncherPage />} />
      <Route path="/prototype/outbox" element={<OutboxPage />} />
      <Route path="/prototype/ideas" element={<IdeasPage />} />
      <Route path="/prototype/feedback" element={<FeedbackPage />} />
      <Route path="/prototype/compare" element={<ComparePage />} />
      <Route path="/prototype/design-system" element={<DesignSystemPage />} />

      {/* Organizer account home */}
      <Route path="/organizer/accounts/:accountId" element={<OrganizerShell />}>
        <Route index element={<AccountHomePage />} />
      </Route>

      {/* Organizer event dashboard */}
      <Route path="/organizer/:eventId" element={<OrganizerShell />}>
        <Route index element={<Navigate to="sessions" replace />} />
        <Route path="overview" element={<OrganizerOverviewPage />} />
        <Route path="registrations" element={<OrganizerRegistrationsPage />} />
        <Route path="sessions" element={<OrganizerSessionsPage />} />
        <Route path="reservations" element={<OrganizerReservationsPage />} />
        <Route path="checkin" element={<OrganizerCheckInPage />} />
        <Route path="session-scan" element={<OrganizerSessionScanPage />} />
        <Route path="announcements" element={<OrganizerAnnouncementsPage />} />
        <Route path="reports" element={<OrganizerReportsPage />} />
        <Route path="integrations" element={<OrganizerIntegrationsPage />} />
        <Route path="settings" element={<OrganizerSettingsPage />} />
        {/* Screens contributed by feature-flagged ideas (src/ideas/<idea-id>/idea.ts) */}
        {ORGANIZER_IDEA_ROUTES.map(({ path, component: Page, flagId, ideaTitle }) => (
          <Route key={path} path={path} element={<IdeaRouteGate flagId={flagId} title={ideaTitle}><Page /></IdeaRouteGate>} />
        ))}
      </Route>

      {/* Attendee Portal */}
      <Route path="/portal/:eventId" element={<PortalShell />}>
        <Route index element={<PortalHomePage />} />
        <Route path="sessions" element={<PortalSessionsPage />} />
        <Route path="sessions/:sessionId" element={<PortalSessionDetailPage />} />
        <Route path="agenda" element={<PortalAgendaPage />} />
        <Route path="map" element={<PortalVenueMapPage />} />
        <Route path="announcements" element={<PortalAnnouncementsPage />} />
        <Route path="me" element={<PortalMePage />} />
        {PORTAL_IDEA_ROUTES.map(({ path, component: Page, flagId, ideaTitle }) => (
          <Route key={path} path={path} element={<IdeaRouteGate flagId={flagId} title={ideaTitle}><Page /></IdeaRouteGate>} />
        ))}
      </Route>

      {STANDALONE_IDEA_ROUTES.map(({ path, component: Page, flagId, ideaTitle }) => (
        <Route
          key={path}
          path={path}
          element={
            <div className="mx-auto max-w-5xl px-4 py-6">
              <IdeaRouteGate flagId={flagId} title={ideaTitle}><Page /></IdeaRouteGate>
            </div>
          }
        />
      ))}

      {/* Public Registration */}
      <Route path="/register/:eventId" element={<PublicRegistrationPage />} />

      {/* Staff App */}
      <Route path="/staff" element={<StaffAppPage />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  )
}

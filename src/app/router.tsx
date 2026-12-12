import { Navigate, Route, Routes } from 'react-router-dom'
import { OrganizerShell } from './shells/OrganizerShell'
import { PortalShell } from './shells/PortalShell'
import { LauncherPage } from '@/prototype/LauncherPage'
import { OutboxPage } from '@/prototype/OutboxPage'
import { IdeasPage } from '@/prototype/IdeasPage'
import { FeedbackPage } from '@/prototype/FeedbackPage'
import { ComparePage } from '@/prototype/ComparePage'
import { AccountHomePage } from '@/features/organizer/AccountHomePage'
import { OrganizerOverviewPage } from '@/features/organizer/OverviewPage'
import { OrganizerRegistrationsPage } from '@/features/organizer/RegistrationsPage'
import { OrganizerSessionsPage } from '@/features/organizer/SessionsPage'
import { OrganizerReservationsPage } from '@/features/organizer/ReservationsPage'
import { OrganizerCheckInPage } from '@/features/organizer/CheckInPage'
import { OrganizerSessionScanPage } from '@/features/organizer/SessionScanPage'
import { OrganizerAnnouncementsPage } from '@/features/organizer/AnnouncementsPage'
import { OrganizerReportsPage } from '@/features/organizer/ReportsPage'
import { OrganizerIntegrationsPage } from '@/features/organizer/IntegrationsPage'
import { OrganizerSettingsPage } from '@/features/organizer/SettingsPage'
import { PortalHomePage } from '@/features/portal/PortalHomePage'
import { PortalSessionsPage } from '@/features/portal/PortalSessionsPage'
import { PortalSessionDetailPage } from '@/features/portal/PortalSessionDetailPage'
import { PortalAgendaPage } from '@/features/portal/PortalAgendaPage'
import { PortalVenueMapPage } from '@/features/portal/PortalVenueMapPage'
import { PortalAnnouncementsPage } from '@/features/portal/PortalAnnouncementsPage'
import { PortalMePage } from '@/features/portal/PortalMePage'
import { PublicRegistrationPage } from '@/features/registration/PublicRegistrationPage'
import { StaffAppPage } from '@/features/staff/StaffAppPage'

export function AppRoutes() {
  return (
    <Routes>
      {/* Prototype launcher & tools */}
      <Route path="/" element={<LauncherPage />} />
      <Route path="/prototype/outbox" element={<OutboxPage />} />
      <Route path="/prototype/ideas" element={<IdeasPage />} />
      <Route path="/prototype/feedback" element={<FeedbackPage />} />
      <Route path="/prototype/compare" element={<ComparePage />} />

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
      </Route>

      {/* Public Registration */}
      <Route path="/register/:eventId" element={<PublicRegistrationPage />} />

      {/* Staff App */}
      <Route path="/staff" element={<StaffAppPage />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

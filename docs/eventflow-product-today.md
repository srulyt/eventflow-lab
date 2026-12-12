# EventFlow — Product Baseline (December 2026)

This document captures EventFlow **as it exists in December 2026**, including its deliberate product limits. All prototype screens outside feature-flagged ideas must stay faithful to this baseline.

## 1. EventFlow in Brief

- **Company:** EventFlow, Inc. (Denver, founded 2016). Sells event-registration and event-management SaaS to organizers of professional events: associations, chambers of commerce, training firms, agencies, and conference producers.
- **Users:** **Organizers** are paying customers. **Attendees** use EventFlow for free via the web-only Attendee Portal.
- **Scale & Segments:** 2,350 organizer accounts; typical event has 50–500 attendees and one or a few tracks.
  - **Small:** single track, 50–300 attendees, 69% of accounts.
  - **Mid-market:** 2–4 tracks, 150–600 attendees.
  - **Enterprise:** 3–8 tracks, 300–1,400 attendees.
- **Plans:**
  - **Starter:** $1,200/yr, one event.
  - **Pro:** $6,000/yr.
  - **Enterprise:** custom pricing.
  - **Session Scan:** Enterprise only.
  - **Session Reservations:** $12,000/yr add-on, Enterprise only.
- **Product Principles (UI Voice):** *Organizers stay in control. No surprises for attendees. Simple beats clever. The data belongs to the organizer.*

## 2. Personas

| Persona | Who | Default Landing Screen |
|---|---|---|
| Organizer (Enterprise) | Nina Petrova, Director of Event Operations, SummitWorks | DataOps Summit 2027 › Sessions |
| Attendee | Priyanka Shah, Senior Data Engineer, Halvorsen Freight | Attendee Portal › Event home |
| Door staff | Chris Novak, door staff at DataOps Summit 2027, Room 18A | Staff app (`/staff`) |
| Organizer (Small) | Tom Becker, Executive Director, Riverbend Chamber of Commerce | Annual Meeting and Business Expo 2027 › Overview |

Public registration pages (`/register/<event>`) require no persona.

## 3. Product Surfaces & Exact Rules

### 3.1 Organizer Dashboard (Desktop-first, usable from 1024px)
- **Top bar:** Light gray with hairline bottom border, Event**Flow** wordmark, `"Organizer"`, account name, event switcher, user menu.
- **Left nav:** Overview · Registrations · Sessions · Reservations (only with add-on) · Check-in & badges · Session Scan · Announcements · Reports · Integrations · Settings. Plan-excluded features appear disabled with an `"Enterprise plan"` tooltip.
- **Account home:** Lists upcoming and past events with dates, city, status, registrations.
- **Overview:** KPI cards (registrations vs expected, gross revenue, check-ins on event days, days to event), registrations-over-time chart, ticket-type breakdown, recent registrations, catalog status.
- **Registrations:** Paged searchable table (name, email, company, job title, ticket type, status, registered at), ticket-type & status filters, CSV export, attendee drawer (details, payment, check-in, resend confirmation, cancel, refund). Tabs: Ticket types, Discount codes (usage limit per ticket type), Ticket waitlist (event-level waitlist for sold-out ticket types with "Offer ticket"), Registration form (including conditional "show if any" question: Dietary requirements shown if any meal add-on is picked).
- **Sessions:** Table columns Time · Session · Track · Room · Capacity · Interest ★ · Actions (Edit). Day & track filters, title-only search, sorting on every column including Interest. Subtitle: `"<Day> | Interest updated <N> min ago"`. Footnote: `"Interest = attendees who have starred the session (current count). Capacity is entered by the organizer."` Actions: Export CSV, Import CSV (upload + validation preview + import), Add session. Side sheet for Add/Edit with title, abstract, speakers, track, tags, format, level, room, start/end, optional room capacity, and Reservation required (only with add-on and when capacity is set). Catalog states: Draft, Scheduled to publish, Published, with "Publish catalog".
- **Reservations (add-on):** Lists reservation-required sessions: reserved, capacity, seats remaining, attendee list. No waitlist.
- **Check-in & badges:** Checked in vs registered, search-and-check-in, recent check-ins, badge preview (name, company, QR), badge printer status.
- **Session Scan:** Staff app devices (name, staff member, assigned room, app version 6.4, last sync, unsent scans), room assignments, banner `"Scan data appears in reports the next morning, after overnight processing."` No live occupancy view.
- **Announcements:** Compose (subject, body, audience: everyone or ticket type), email & web push channels, send now or schedule, history of sent announcements.
- **Reports:** Session Attendance (completed sessions only, room capacity, scanned attendance, uncapped utilization %, "data as of", filters, CSV export), Registrations, Payouts (gross, Stripe fees, refunds, EventFlow fees, net — separate fee columns from 1 Oct 2026 onward, combined earlier).
- **Integrations:** Fake connectors (Salesforce, HubSpot with custom property mapping, Zoom, Microsoft Teams, Stripe test mode), REST API keys (`ef_demo_...` create/revoke), webhooks (`session.changed`, `reservation.created`, `reservation.cancelled`).
- **Settings:** Event details & time zone, email sender name per event, portal branding (accent color, logo text), team members, plan and add-ons (read-only).

### 3.2 Attendee Portal (Web only, responsive, mobile-first at 375px)
- **Header:** EventFlow wordmark + `"<Event Name> | <City>, <Dates>"`.
- **Nav:** Event home · Sessions · My Agenda · Venue map · Announcements (bottom tab bar on phones), plus Me (registration, ticket, QR).
- **Event home:** Organizer-branded hero (accent color + logo text), dates & city, latest announcements, `"My QR code"` button. During event hours, opens on **Now and Next** (sessions happening now and starting within 60 minutes).
- **Sessions:** Header `"96 sessions | 6 tracks"`, title-only search (`"Search session titles"`), Track and Tags dropdowns, day chips, accessible result count announcements. Row: time, title, `"Speakers and abstract on session page"`, track chip, room, star toggle in `"My Agenda"` column.
- **Session detail:** Track/format chips, title, When (event timezone), Where (room, level, `"View on venue map"`), About this session, Speakers (initials avatar, name, company). Side card: `"☆ Add to My Agenda"` / `"Added to My Agenda"`, `"Add to calendar"`, `"Reminder 15 min before"` toggle, note `"Session changes are sent to attendees who added this session to My Agenda."`, and reservation controls (`Reserve a seat` / `Fully reserved` / `Cancel reservation`, `"Reservations close 1 hour before the session."`) when applicable.
- **My Agenda:** Header `"<N> starred sessions | <Day>"`, day chips, cards with time column and blue left accent bar, `"Export to calendar"` (`.ics`), global Reminders toggle, timezone footnote.
- **Venue map:** Static multi-level SVG floor plan with labeled rooms, zoomable on phones.
- **Announcements:** Newest first, simulated web push opt-in (never real browser Notification/Push APIs).
- **Me:** Registration details, ticket, QR code.

### 3.3 Public Registration (`/register/<event>`)
- Steps: event info → ticket selection → attendee details (with conditional dietary question) → discount code → payment (**Test mode** with prefilled test card, simulated success) → confirmation (QR code + calendar link).
- Sold-out tickets offer `"Join waitlist"`.

### 3.4 Staff App (`/staff`, phone frame on desktop)
- Sign in with staff code, Home (event, room, sync status, unsent scans badge), Check-in (QR scan + simulated Print badge), Session Scan (current/next session in assigned room, simulated camera scan or typed badge ID, Web Audio tone, duplicates accepted on device and deduplicated overnight), Offline toggle (queues scans and batch-uploads when back online).

### 3.5 Exact Behavioral Limits
- **Search:** Session titles only, case-insensitive. Speaker or abstract-only terms return `No sessions match "…"`.
- **Stars & Interest:** Per-attendee stars; attendees never see star counts. Organizers see current total only, refreshed every 15 minutes, no history/trend/forecast.
- **Room capacity:** Informational only; hidden from attendees except `"Fully reserved"` on reservation sessions.
- **Session Reservations:** Capped at room capacity (`409 session_full`), closes 1 hour before start (`422 reservations_closed`), overlapping reservations refused (`409 conflict`), requires Enterprise add-on (`403 addon_not_enabled`), auto-adds to My Agenda, cancelable until 1 hour before start, no waitlist, no-show seats never released.
- **My Agenda:** No overlap warning (unless an off-by-default idea flag is turned on), no offline mode, reminders 15 min before via web push or email.
- **Change alerts:** Triggered only on **time or room** edits; batched at the top of each hour; multiple edits within an hour coalesce into one alert with latest details; title/abstract edits send nothing; organizers never see when alerts were sent.
- **Session Scan:** Processed nightly at 02:00 UTC. No live occupancy view. Utilization = `scanned_attendance / room_capacity`, uncapped (>100% shown as-is).
- **Ticket waitlist:** Event-level waitlist for sold-out ticket types only.

### 3.6 Explicitly Not in the Product (Do Not Build in Baseline)
- Session recommendations of any kind (no "Recommended", "Suggested", "Popular", "Trending", "People who starred...", or AI agendas).
- Any AI feature (no assistants, chat, AI search, or AI summaries).
- Attendee-visible capacity, live occupancy, "session full" indicators, or seat counts (except `"Fully reserved"` on reservation sessions).
- Capacity planning tools (forecasts, room-fit warnings, room-swap suggestions, Interest history/trends).
- Session waitlists, no-show release, real-time change alerts, SMS.
- Full-text search across abstracts or speakers.
- Native apps, attendee networking/messaging, session ratings/speaker feedback, cross-event attendee profiles.

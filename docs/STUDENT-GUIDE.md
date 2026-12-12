# Student guide: prototyping a business concept in EventFlow

You'll take a **business concept** and, with an AI coding agent, turn it into a **working UI prototype** inside EventFlow. EventFlow is a realistic, fully clickable event-management product with fictional data. Your idea plugs into the existing product: it looks native, it works against a mock API, and it can be switched on and off for demos.

You don't need to know React. You do need to describe your concept clearly and review what the agent builds.

---

## 1. Set up (10 minutes)

**Option A: GitHub Codespaces or Dev Container (no local install).** Open the repo in a Codespace. The dev container installs everything (`npm ci`). Then run `npm run dev` and open the forwarded port 5173.

**Option B: local.** Install Node.js 22, then:

```bash
npm ci
npm run dev        # http://localhost:5173
```

Run `npm run check` once. It should end with all tests passing and a successful build.

## 2. Take the tour (15 minutes)

Open http://localhost:5173. The **Launcher** is the front door.

| Try | Why |
|---|---|
| **Open as Nina**: browse Sessions, Registrations and Check-in | The organizer dashboard (the paying customer) |
| **Open as Priyanka**: star a session, open My Agenda on a phone-sized window | The Attendee Portal (mobile-first) |
| **Open as Chris**: sign in with `DATAOPS-18A` | The door-staff app |
| **Shift + D**: the Demo Panel | Change persona and the demo clock, load scenarios, toggle ideas, reset data |
| **Ideas**: turn on *Volunteer shift sign-up* | See a finished example idea across two personas |
| **Design system** (Launcher tile or `/#/prototype/design-system`) | Every component your idea should use |
| **Shift + P** | Presentation mode, which hides the violet prototype chrome |

Read `docs/eventflow-product-today.md` once. It describes the product **as it is today**, including what deliberately does **not** exist yet. Gaps like these are great ideas to explore.

## 3. Write your concept brief (20 minutes)

Copy `docs/templates/concept-brief.md` and fill it in. The best briefs have:

- **One clear persona.** Who is it for: Nina the organizer, Priyanka the attendee, or someone new like a sponsor?
- **A concrete journey** of 3–6 steps.
- **Example data**, for instance: "a lead has name, company, sponsor, time scanned, rating".
- **The place it lives.** An organizer page (and which sidebar group), an attendee page, a standalone page for a new role, or a small change to an existing screen.

## 4. Ask your agent to build it

Any agent works: GitHub Copilot (VS Code agent mode, CLI or coding agent), Claude Code, Codex, Cursor and others. They all read `AGENTS.md`, which points them to the design system, the component library and the idea kit.

**GitHub Copilot in VS Code:** type `/new-idea` in chat and paste your brief.

**Any other agent:** paste this prompt.

```text
Build this business concept as a new idea in the EventFlow prototype.
Follow AGENTS.md and docs/IDEAS.md: scaffold it with `npm run new-idea`, use only the
EventFlow design system (docs/DESIGN.md, docs/COMPONENTS.md), put its data behind the
idea mock API, keep the December 2026 baseline unchanged when the flag is off, write tests,
and run `npm run check` until it passes. Don't ask me questions — make sensible
assumptions and list them at the end, with the link to open the idea.

<paste your concept brief here>
```

The agent will:
- create `src/ideas/<your-idea>/` with the screens, mock data, mock API and tests;
- make sure everything passes;
- give you a link such as `http://localhost:5173/?flags=<your-idea>#/organizer/evt-dataops-2027/<your-idea>`.

**Prefer to start by hand?** Run `npm run new-idea -- my-idea --title "My idea" --shell organizer --group "Event day"`. It creates a working page you can edit, with every place you need to change marked `TODO`.

## 5. Review and iterate

Open the link the agent gave you and walk through the journey as the persona would. Check the following:

- [ ] **The journey works end to end.** Every button does something, and nothing dead-ends.
- [ ] **It looks native.** It uses the same headers, cards, tables, pills and spacing as the rest of EventFlow. Compare it with `/prototype/design-system`.
- [ ] **Organizer pages** work at laptop width. **Attendee pages** work on a phone; use your browser's device toolbar at 375 px.
- [ ] **Empty and error states** look reasonable. Use "Fail the next request" or "Simulate offline" in the Demo Panel.
- [ ] **With the idea switched off**, the product looks exactly like before.
- [ ] **The data is believable but fictional**, using `@example.com` emails.

Ask for changes in plain language, for example: "Make the leads table sortable by rating", "Add an export button", "Show an empty state when a sponsor has no leads", or "Add a variant B that uses cards instead of a table".

## 6. Demo it

- **Share link:** `?flags=<your-idea>` turns the idea on for whoever opens the link. Use **Copy link** in the prototype bar to include the persona and clock as well.
- **Compare:** `/prototype/compare` shows the baseline and your idea side by side.
- **Feedback:** the 💬 button captures reactions tagged with your idea, and `/prototype/feedback` exports them.
- **Presentation mode:** Shift + P hides the prototype chrome.
- **Reset demo:** on the Launcher or in the Demo Panel, this restores all data, including your idea's seed data.

## 7. Submit

Run `npm run check` (it must pass), then open a pull request. The PR template contains the checklist reviewers will use.

---

## Where things are

| You want… | Look at |
|---|---|
| The rules for agents | `AGENTS.md` |
| How ideas work | `docs/IDEAS.md` |
| What EventFlow does today | `docs/eventflow-product-today.md` |
| The design rules | `docs/DESIGN.md` |
| Every component, with examples | `docs/COMPONENTS.md` and `/prototype/design-system` |
| Complete example ideas | `src/ideas/volunteer-shifts/` (forms and sign-ups), `src/ideas/sponsor-lead-capture/` (dashboard, list → detail, export) |
| A small inline A/B idea | `src/ideas/agenda-overlap-warning/` |
| The concept brief template | `docs/templates/concept-brief.md` |

## FAQ

**My page says "… is switched off".** The idea's flag is off. Click **Turn idea on**, use the Demo Panel, or add `?flags=<your-idea>` to the URL.

**I changed the seed data but don't see it.** Data is saved in your browser. Click **Reset demo**.

**My page is empty even with the idea on.** The demo clock starts on 2 March 2027, two weeks before the event. If your data happens on event days, add `&scenario=event-day` to the link, or move the clock in the Demo Panel.

**Can my idea change an existing screen?** Yes. Ask for an "inline" idea. The change only appears when your flag is on.

**Can my idea add a brand-new user type (sponsor, speaker, exhibitor…)?** Yes. Ask for a "standalone" page at `/ideas/<your-idea>`.

**Can I connect a real API, AI service or payment provider?** No. Everything is simulated in the browser, so make the mock behave the way the real thing would.

**`npm run check` fails.** Paste the error to your agent and ask it to fix it. The idea-registry test explains exactly what is missing, for example a README section.

# Revenue OS · AIVI prototype

[Open the CRM](https://rishi3035.github.io/revenue-os-crm/) · [Executive dashboard](https://rishi3035.github.io/revenue-os-crm/Dashboard.html)

Open docs/index.html to choose a workspace, or open docs/Dashboard.html to jump directly to the CampusOS executive demo. It includes the UI, font, icons and data generator. To use an HTTP origin with consistent browser storage, run `python3 -m http.server 4173 --directory docs` and visit http://localhost:4173.

![CampusOS executive dashboard with weekly bookings and monthly goal progress](Dashboard.png)

## Try the 14 profiles in each workspace

Choose CampusOS or HMW, then choose a demo profile. Use the top-right profile menu to change roles. The two products have separate sample accounts and calendars. Use fictional data only.

Each product has its own ten sales employees, two team leads and two executives. Choose any of the 14 names. Each lead opens with their five-person team selected and can switch to all departments. Both executives see the full product. Employees see their own calls and bookings, assigned accounts and the shared open pool. Demo profiles simulate these views locally.

![CampusOS demo profiles](Profiles.png)

- Employee opens Today. Log calls, set reminders, select a pipeline card to verify a contact, or drag the card to request a stage change. A demo outcome offers a slot on the calendar.
- Team lead opens Overview. Review activity, compare call targets, and open an employee’s calendar. Meetings → Team day shows availability across staff. Use Accounts to assign selected open leads.
- Executive opens the last completed month. Select a department, employee or month. Select the revenue figure to see the underlying accounts. Live pipeline values describe current records.

## Meetings

Select a slot or use New meeting or Block time. A booking belongs to one employee. Another booking for that employee cannot overlap it. Times use the browser’s time zone. Enter an HTTPS invitation link for one-click joining in a new tab. Without one, Join demo opens a local note-taking room. The calendar file downloads a single booking as an ICS file with UTC times and its invitation link, excluding meeting notes. Removing a booking does not change the linked lead's stage.

## Scope

This is a local interactive prototype. Profiles simulate roles. The app uses browser storage, with an in-memory fallback. There is no live authentication, shared database, email, dialer, conferencing service, calendar sync or production CRM connection. Changes are local to this browser and origin. Settings → Reset demo replaces local sample records for the selected workspace.

Revenue uses plan value of deals currently won by close month and current owner. It does not track payments. Editing a plan or reopening a deal can change historical totals. Targets are illustrative and editable in Settings. The reporting month governs booked revenue and monthly calls. Live pipeline, today's queue and bookings keep their own dates. Location and partner filters scope account figures. Call and goal figures use the selected employees.

## Rebuild

Edit the files in src and run `python3 src/build.py` with Python 3.10 or later. The build writes index.html and Dashboard.html to the repository root and to docs/. Either location works for GitHub Pages. The font and icon licenses are included. The optional Playwright checks in tests use a local Chromium installation and the server above.

## Reporting and motion

Use Overview to compare the selected 30 days, 13 weeks or 12 months with the preceding period. The chart ends today for the current month, or on the last day of the selected month. A partial month on the 12-month view compares with a full month. The main figure covers the entire chart. The target card and monthly report use the selected month only. Hover over the curve or use arrow keys to inspect a period. Click a point or plan to see its deals. The bars on Monthly target show cumulative revenue every two days. Select Filters to narrow the data. Select an employee or department in a report to focus the dashboard.

The reference-inspired visual theme uses a warm office backdrop, a stretching top navigation highlight and animated charts. The app respects the operating system's reduced motion setting. Use the sun or moon button to switch theme. The office photograph comes from https://images.unsplash.com/photo-1497366811353-6870744d04b2 under the Unsplash License. Outfit and Lucide licenses are embedded.

## Browser checks

Start the local server on port 4173 as described above. With Python Playwright and Chromium installed at `/usr/bin/chromium`, run these from the repository root.

```sh
python3 tests/roster.py
python3 tests/dashboard.py
python3 tests/meetings.py
python3 tests/reports.py
python3 tests/viewport.py
```

The tests use new browser contexts with fictional records. They cover chart totals, filter and drilldown interactions, stage changes, calendar conflicts, downloads, local persistence and responsive layouts.

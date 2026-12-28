# Revenue OS · AIVI prototype

[Open the CRM](https://rishi3035.github.io/revenue-os-crm/) · [Executive dashboard](https://rishi3035.github.io/revenue-os-crm/Dashboard.html)

Choose CampusOS or HMW and a demo profile. Each workspace has ten employees, two team leads and two executives. Use the profile menu to switch people. The two products keep separate sales records, calendars, attendance and payslip drafts.

**Use fictional data only.** This is a public front-end demo. The profile picker simulates roles and provides no access control. Changes are stored in this browser on the current site. No information is sent to a production CRM, payment provider or payroll system.

![CampusOS executive dashboard with daily bookings and monthly progress](Dashboard.png)

## Appearance and daily practice

Use the sun or moon in the top bar to change mode. This preference applies to both products and the sign-in screens in this browser. The role determines the workspace background. Employees get teal hills, team leads get a violet sunset and executives get gold and charcoal mountains. The workspace and profile pickers share a separate architectural background.

In **CampusOS → Playbook**, use **Overview** to practise a daily question and review selling points and buyer priorities. **Pitchbook** has the short pitch, acting scripts and a comparison table. **Q&A** supports bilingual search, category filters and copying a response. Switch the material between English and Hinglish. **Plans & scripts** retains the CRM examples. HMW keeps its own playbook.

- **Live local demo** — Run `node server/demo.cjs` with Node.js 24 and open http://127.0.0.1:4311/. The server reads the sales guide on opening Playbook, on **Refresh**, and every five minutes while visible. If an update fails, the last successful copy stays available for the session. For a private deployment, see the [integration guide](server/README.md#campusos-playbook).
- **Static demo** — GitHub Pages and offline files link to each section on AIVI. For in-app practice, save the sales page as HTML in your browser, then choose **Open saved HTML**. A saved page is a snapshot. Reopen a newer file to update it. Switching profiles, signing out or reloading clears imported content.

The build includes the reader only. Keep actual guide files and responses outside this repository. The app reads the JSON data block without executing source-page scripts.

## Attendance and pay

1. Select an employee or team lead and choose **Check in**. Use **Attendance → Check out** to finish. Reopening the same shift preserves the original check-in. A later check-in after checkout creates a new shift. Executives skip check-in.
2. **My shift** shows time in CRM, time away and elapsed shift time to the second. Switching tabs, minimizing the window, leaving the site or losing focus pauses CRM time. A five-minute input timeout also pauses the timer. The app observes activity signals only on this page. It does not record typed keys, screenshots or other websites. Use **Add context** for calls, research, breaks or other work. Team leads see their own five employees and themselves. Executives can review all twelve staff. In the browser-only demo managers can also correct attendance times. Recorded CRM activity remains separate from those corrections.
3. As an executive, open **Attendance → Payroll & targets**. Select a month, department or person. Employee progress uses individual booked revenue. Lead progress uses the total for their five employees. Department and company totals count each sale once.
4. Select **Payslip** to review a sample monthly salary in INR. Enter any incentive and deduction, save the draft or use **Print / Save PDF**. Estimated pay equals salary plus incentive minus deductions. Attendance and targets inform the review. No automatic proration, tax rules, incentive policy or actual payments are applied.

**Review gaps in context.** A continuous gap of 30 minutes or more appears under **To review**. Day details show time away alongside call results, scheduled meetings, won deals and staff notes. An inactive tab alone cannot tell you whether someone worked. Timers use recent foreground signals. Crashes, network loss and sleep can cause missing time. Missing check-outs are flagged in the register for previous days. Sample historical shifts have no recorded CRM time.

**Test shared attendance** with Node.js 24 by running `node server/demo.cjs` and opening http://127.0.0.1:4311/ in two browsers. Use one as an employee and the other as a manager. The [dummy backend guide](server/README.md) documents local SQLite storage, role scopes and the optional server adapter. GitHub Pages uses browser storage. The loopback demo shares attendance only and uses fictional identities.

![Executive monthly payroll review and staff targets](Payroll.png)

## Work a lead

![CampusOS demo profiles](Profiles.png)

Use the sidebar for Today, Pipeline, Demos, Deals, Meetings, Playbook and Attendance. On a phone use the menu at the top. Add college in CampusOS or Add lead in HMW creates a record. Select a name to see next steps, contact details and a timeline. Use **Edit details** to change the record.

Employees open Today with their callback queue. Team leads open Overview with their department selected and can switch to all departments. Executives open Overview with the previous full month in Monthly target. All three roles can move leads from Pipeline using drag and drop or Move. A move opens a form for review before saving.

Colleges in CampusOS and Companies in HMW are directories. A stage describes where one record is in the sales process. New leads start in the open pool. Verify a contact by phone or LinkedIn to advance. Team leads and executives can assign records individually or in bulk.

**CampusOS** uses Not interested → Start → Follow-up call → Email sent → Confirm demo time → Demo scheduled → MOU sent → MOU signed → Warm lead → Pilot → Paid → Closed. Drag left from Start to park a college. Paid and Closed count as won, with the booking date preserved when moving between them. Legacy Pilot live bookings keep their original dates in Closed. The new Pilot stage is still open.

**HMW** places Not interested to the left of Start and keeps its scan, score, follow-up, trial, proposal and Closed won stages.

## Call log and calendar

Employees and team leads can choose **Log call** from Overview, Today or the lead. Choose one of the six quick outcomes or use the full result list. Check the suggested stage and select **Save call**. Contact and time are prefilled. Add a note or next step as needed. Busy and No answer suggest another attempt in one hour. Call back suggests tomorrow. You can keep, change or clear any reminder. A future reminder is preserved by default. A call older than the latest recorded conversation adds to history without replacing the current stage or reminder. Select a note to open the thread. Call log supports search and date, employee and result filters.

![Post-call update with an editable stage and reminder](Call-log.png)

A booked demo offers a calendar slot. In Meetings use the top date button to jump to a day. Select a free slot, New meeting or Block time. Bookings use the browser’s time zone and check for overlaps per employee. Enter an HTTPS invitation link for quick joining. Without one, Join demo opens a local note-taking room. Download a calendar file for an individual booking. Meeting notes are excluded from the file.

## Read the dashboard

The executive overview keeps bookings, monthly target and open issues visible. Expand detailed employee reports, pipeline and calls below the chart. Employees and leads see callbacks and an Open Today shortcut above revenue. The date filter controls the revenue chart, period totals, employee comparison and recent calls. Today and Yesterday compare two individual days. Longer ranges cover 7 days, 30 days, 13 weeks, 6 months or 12 months. Month-based ranges include the current partial month. The prior series shows the preceding period. Hover or use the arrow keys to inspect the chart. Select a point, plan or revenue figure for the underlying deals.

Monthly target has a separate month selector for the target and monthly reports. Revenue is the plan value of won deals grouped by booking date and current owner. Reopening a deal or editing a plan can change historical results. Location and partner filters narrow leads, bookings and related calls. Calendar and sales targets follow the selected staff. Attendance and payroll use their own filters. Settings lets managers change sample targets. Reset demo replaces local data including attendance and payslip drafts for the selected product.

## Rebuild and test

Open `index.html` or run `python3 -m http.server 4173 --directory docs` and visit http://localhost:4173 for consistent browser storage. Edit the files in `src` and run `python3 src/build.py` with Python 3.10 or later. The build writes both entry points to the root and `docs/`. GitHub Pages serves the root of `main`.

The Playwright checks use isolated browser contexts, Python Playwright and Chromium at `/usr/bin/chromium`. Set `CRM_URL` to test another local port.

```sh
node tests/attendance.cjs
node tests/playbook.cjs
python3 tests/playbook.py
python3 tests/dummy.py
python3 tests/presence.py
python3 tests/workflows.py
python3 tests/roster.py
python3 tests/dashboard.py
python3 tests/meetings.py
python3 tests/reports.py
python3 tests/viewport.py
```

Both modes respect reduced motion preferences. The workspace uses the supplied E3, L3 and X3 artwork. The login scene was generated separately. Outfit and Lucide licenses are embedded.

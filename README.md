# Revenue OS · AIVI prototype

[Open the CRM](https://rishi3035.github.io/revenue-os-crm/) · [Executive dashboard](https://rishi3035.github.io/revenue-os-crm/Dashboard.html)

Choose CampusOS or HMW and a demo profile. Each workspace has ten employees, two team leads and two executives. Use the profile menu to switch people. The two products keep separate sales records, calendars, attendance and payslip drafts.

**Use fictional data only.** This is a public front-end demo. The profile picker simulates roles and provides no access control. Changes are stored in this browser on the current site. No information is sent to a production CRM, payment provider or payroll system.

![CampusOS executive dashboard with daily bookings and monthly progress](Dashboard.png)

## Attendance and pay

1. Enter as an employee or team lead. Your first visit each day records the local check-in time. Use **Attendance → Check out** at the end of the shift. Switching profiles and signing out leave attendance unchanged. A second visit preserves the original check-in and an existing check-out.
2. Open Attendance to see the daily register, month totals and individual history. Hours count completed shifts. Earlier weekdays contain sample shifts. A missing check-in stays unmarked until a manager records a status. Team leads see themselves and their five employees. They can correct their employees’ records. Executives can correct all twelve records in the workspace.
3. As an executive, open **Attendance → Payroll & targets**. Select a month, department or person. Employee progress uses individual booked revenue. Lead progress uses the total for their five employees. Department and company totals count each sale once.
4. Select **Payslip** to review a sample monthly salary in INR. Enter any incentive and deduction, save the draft or use **Print / Save PDF**. Estimated pay equals salary plus incentive minus deductions. Attendance and targets inform the review. No automatic proration, tax rules, incentive policy or actual payments are applied.

![Executive monthly payroll review and staff targets](Payroll.png)

## Work a lead

![CampusOS demo profiles](Profiles.png)

Employees open Today with their callback queue. Team leads open Overview with their department selected and can switch to all departments. Executives open Overview with the previous full month in Monthly target. All three roles can move leads from Pipeline using drag and drop or Move. A move opens a form for review before saving.

Colleges in CampusOS and Companies in HMW are directories. A stage describes where one record is in the sales process. New leads start in the open pool. Verify a contact by phone or LinkedIn to advance. Team leads and executives can assign records individually or in bulk.

**CampusOS** uses Not interested → Start → Follow-up call → Email sent → Confirm demo time → Demo scheduled → MOU sent → MOU signed → Warm lead → Pilot → Paid → Closed. Drag left from Start to park a college. Paid and Closed count as won, with the booking date preserved when moving between them. Legacy Pilot live bookings keep their original dates in Closed. The new Pilot stage is still open.

**HMW** places Not interested to the left of Start and keeps its scan, score, follow-up, trial, proposal and Closed won stages.

## Call log and calendar

Employees and team leads can choose **Log call** from Overview, Today or the lead. Enter the contact, time, outcome, discussion, next action and callback. The outcome suggests a stage, which can be changed before saving. A call older than the latest recorded conversation adds to history without replacing the current stage or reminder. Select a note to open the thread. Call log supports search and date, employee and result filters.

A booked demo offers a calendar slot. In Meetings use the top date button to jump to a day. Select a free slot, New meeting or Block time. Bookings use the browser’s time zone and check for overlaps per employee. Enter an HTTPS invitation link for quick joining. Without one, Join demo opens a local note-taking room. Download a calendar file for an individual booking. Meeting notes are excluded from the file.

## Read the dashboard

The date filter controls the revenue chart, period totals, employee comparison and recent calls. Today and Yesterday compare two individual days. Longer ranges cover 7 days, 30 days, 13 weeks, 6 months or 12 months. Month-based ranges include the current partial month. The prior series shows the preceding period. Hover or use the arrow keys to inspect the chart. Select a point, plan or revenue figure for the underlying deals.

Monthly target has a separate month selector for the target and monthly reports. Revenue is the plan value of won deals grouped by booking date and current owner. Reopening a deal or editing a plan can change historical results. Location and partner filters narrow leads, bookings and related calls. Calendar and sales targets follow the selected staff. Attendance and payroll use their own filters. Settings lets managers change sample targets. Reset demo replaces local data including attendance and payslip drafts for the selected product.

## Rebuild and test

Open `index.html` or run `python3 -m http.server 4173 --directory docs` and visit http://localhost:4173 for consistent browser storage. Edit the files in `src` and run `python3 src/build.py` with Python 3.10 or later. The build writes both entry points to the root and `docs/`. GitHub Pages serves the root of `main`.

The Playwright checks use isolated browser contexts, Python Playwright and Chromium at `/usr/bin/chromium`. Set `CRM_URL` to test another local port.

```sh
python3 tests/workflows.py
python3 tests/roster.py
python3 tests/dashboard.py
python3 tests/meetings.py
python3 tests/reports.py
python3 tests/viewport.py
```

The dark interface retains the animated navigation and charts and respects reduced motion preferences. The [office photograph](https://images.unsplash.com/photo-1497366811353-6870744d04b2) is used under the Unsplash License. Outfit and Lucide licenses are embedded.

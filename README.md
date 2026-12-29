# AIVI CRM · Revenue OS

![AIVI CRM homepage](Homepage.jpg)

[Sales tour](Tour.jpg) · [Desktop and phone preview](Workspace.jpg) · [Team dashboards](Teams.jpg) · [Product pipelines](Pipelines.jpg) · [Sign-in preview](Sign-in.jpg) · [Workspace sign-in](Workspace-login.jpg) · [Request access preview](Request-access.jpg)

Scroll over a feature card to move one card per gesture. A horizontal trackpad gesture, Shift + wheel, arrow keys and swiping also work. Scrolling outside the cards or past the last card continues down the page.

Independent project. Run `python3 src/build.py` after changing files under `src/`, then `python3 -m http.server 4173` and visit http://localhost:4173/. The public homepage and the private service share `src/landing.js` and `src/landing.css`. The device tour uses fictional leads and never writes to the CRM.

[CRM homepage](https://rishi3035.github.io/revenue-os-crm/) · [Sign in](https://rishi3035.github.io/revenue-os-crm/#login) · [Request access](https://rishi3035.github.io/revenue-os-crm/#request) · [Executive dashboard](https://rishi3035.github.io/revenue-os-crm/Dashboard.html)

**Get started** opens product selection. Choose CampusOS or HMW and sign in with an approved browser demo email or select **Explore sample dashboard** to use the sample profiles. Access requests require approval.

**Employee sign-in** · The [sign-in page](https://revenue-os-crm.vercel.app/#login) has email and password fields, password visibility controls and a [reset page](https://revenue-os-crm.vercel.app/#reset). The public site previews these forms with fictional details only. See the [Firebase integration guide](FIREBASE.md) to connect your existing authentication and authorization flow.

**Optional private team workspace** · [Setup and permissions](server/PRIVATE.md). Run the private service for email sign-in, account requests, admin tools, shared pipelines and employee meetings. The links above open the public demo.

## Try account management

- Choose CampusOS or HMW, then **Explore sample dashboard** and a Team Lead or Executive profile. Select **Create account** on Overview, Team or Settings. **Team → Accounts** lists the accounts you can manage. Team leads can add employees within their own team. Executives can add employees and team leads across teams.
- Choose **Get started → CampusOS or HMW → Request access** to submit a fictional request. Use **Open admin demo** to review requests or create any role. Only the admin can delete accounts. The sample profiles remain available.
- Choose **Get started**, select your product and enter the approved fictional email in the same browser on the same site. Demo accounts are shared across products. The public demo sends no email and has no server authentication. **Draft email** opens the local mail app. Use the [private service](server/PRIVATE.md) for shared accounts, real email delivery and server-enforced permissions.

## Demo profiles

Choose CampusOS or HMW and a demo profile. Each workspace has ten employees, two team leads and two executives. Use the profile menu to switch people. The two products keep separate sales records, calendars, attendance and payslip drafts.

**Use fictional data only.** This is a public front-end demo. The profile picker simulates roles and provides no access control. Changes are stored in this browser on the current site. No information is sent to a production CRM, payment provider or payroll system.

![CampusOS executive dashboard with daily bookings and monthly progress](Dashboard.png)

## Appearance and daily practice

Use the sun or moon in the top bar to change mode. This preference applies to both products and the sign-in screens in this browser. The homepage, access forms and all three dashboard roles use the same architectural scene, warm surfaces and peach accents.

In **CampusOS → Playbook**, use **Overview** to practise a daily question and review selling points and buyer priorities. **Pitchbook** has the short pitch, acting scripts and a comparison table. **Q&A** supports bilingual search, category filters and copying a response. Switch the material between English and Hinglish. **Plans & scripts** retains the CRM examples. HMW keeps its own playbook.

- **Live local demo** — Run `node server/demo.cjs` with Node.js 24 and open http://127.0.0.1:4311/. The server reads the sales guide on opening Playbook, on **Refresh**, and every five minutes while visible. If an update fails, the last successful copy stays available for the session. For a private deployment, see the [integration guide](server/README.md#campusos-playbook).
- **Static demo** — GitHub Pages and offline files link to each section on AIVI. For in-app practice, save the sales page as HTML in your browser, then choose **Open saved HTML**. A saved page is a snapshot. Reopen a newer file to update it. Switching profiles, signing out or reloading clears imported content.

The build includes the reader only. Keep actual guide files and responses outside this repository. The app reads the JSON data block without executing source-page scripts.

## Attendance and pay

1. Select an employee or team lead and choose **Check in**. Use **Attendance → Check out** to finish. Reopening the same shift preserves the original check-in. A later check-in after checkout creates a new shift. Executives skip check-in.
2. **My shift** shows time in CRM, time away and elapsed shift time to the second. For travel, research, meetings or demos, choose **Attendance → Work timer**, pick an activity and a time limit and start the timer. It continues off-tab until you end it, check out, reach the limit or reach midnight. Joining a linked Meet from the CRM during its scheduled time starts a timer for the remaining full minutes, up to three hours, if no timer is running. Use **Work timer → End timer** when you finish early. These intervals show in day details and count once even when using the CRM simultaneously. Otherwise leaving the CRM or five minutes without input pauses CRM time. The app observes activity signals only on this page. It does not record typed keys, screenshots or other websites. Use **Add context** for calls, research, breaks or other work. Team leads see their own five employees and themselves. Executives can review all twelve staff. In the browser-only demo managers can also correct attendance times. Recorded CRM activity remains separate from those corrections.
3. As an executive, open **Attendance → Payroll & targets**. Select a month, department or person. Employee progress uses individual booked revenue. Lead progress uses the total for their five employees. Department and company totals count each sale once.
4. Select **Payslip** to review a sample monthly salary in INR. Enter any incentive and deduction, save the draft or use **Print / Save PDF**. Estimated pay equals salary plus incentive minus deductions. Attendance and targets inform the review. No automatic proration, tax rules, incentive policy or actual payments are applied.

**Review gaps in context.** In **Attendance**, select **Needs review** to see long gaps and missing check-outs for the selected day and staff. Day details show time away alongside call results, scheduled meetings, won deals and staff notes. An inactive tab alone cannot tell you whether someone worked. Timers use recent foreground signals. Crashes, network loss and sleep can cause missing time. Missing check-outs are flagged in the register for previous days. Sample historical shifts have no recorded CRM time.

**Test shared attendance** with Node.js 24 by running `node server/demo.cjs` and opening http://127.0.0.1:4311/ in two browsers. Use one as an employee and the other as a manager. The [dummy backend guide](server/README.md) documents local SQLite storage, role scopes and the optional server adapter. GitHub Pages uses browser storage. The loopback demo shares attendance only and uses fictional identities.

![Executive monthly payroll review and staff targets](Payroll.png)

## Work a lead

![CampusOS demo profiles](Profiles.png)

The top bar opens Overview, Pipeline, Colleges or Companies, Today, Call log, Meetings and Attendance. On a phone, swipe the tabs or tap the grid button to open **All sections**. Team is available to managers. Open **Pipeline** or the directory to use **Add College** in CampusOS or **Add Lead** in HMW. **Search CRM** in the directory finds pages, leads and contacts. Ctrl+K or ⌘K opens it anywhere in the workspace. Select a name to see next steps, contact details and a timeline. Use **Edit details** to change the record.

Employees open Today with their callback queue. Team leads open Overview with their department selected. Their sales records are scoped to their own team. Executives open Overview with the previous full month in Monthly target. All three roles can move leads from Pipeline using drag and drop or Move. A move opens a form for review before saving.

Colleges in CampusOS and Companies in HMW are directories. A stage describes where one record is in the sales process. New leads start in the open pool. Verify a contact by phone or LinkedIn to advance. Team leads and executives can assign records individually or in bulk.

**CampusOS** uses Not interested → Follow up later → New lead → Follow-up call → Email sent → Awaiting demo confirmation → Demo scheduled → Demo completed → MOU sent → MOU signed → Qualified lead → Pilot in progress → Payment received → Closed won. The final two stages count as won and preserve the original booking date.

**HMW** uses Not interested → Follow up later → New lead → Scan completed → Score shared → Follow-up in progress → Trial verified → Proposal sent → Closed won.

Drag a card to **Follow up later** or choose it from the stage menu. Select one, two or three months or enter a future date and time. Add the customer’s instructions and save. The lead stays open and appears in Upcoming until the callback is due. Use **Not interested** for a firm decline that clears the reminder.

## Visits and annual pricing

In **Today → Field & client visits → Log visit**, employees can plan or complete a field or client visit for today. Choose an assigned account or type a prospect name. Enter the time, location and optional notes. The visit appears in Today, History and the linked account timeline. Managers can review visits in their selected scope. Location and channel filters include visits linked to matching accounts.

In CampusOS, booking a demo requires no pricing. After the demo, open the college or **More → Demos → Demo follow-up**, select **Complete demo**, enter **Students to onboard** and select **Confirm pricing**. You can also choose **Demo completed** in the pipeline or as a call result. Moving directly to a later stage asks you to confirm the demo took place.

The rate is **₹200 + GST per student per year**. For example, 500 students gives an annual base amount of ₹1,00,000. GST is pending and excluded from totals. Unconfirmed colleges contribute no estimated revenue. **Overview** shows open student quotes, students to onboard and booked students in the selected period. Select a figure for the colleges and rates. Paid and Closed count once. Earlier bookings keep their recorded values. HMW continues to use plan prices.

Visits, quotes and sales records in the public demo stay in the same browser and workspace. Switching demo profiles there allows managers to see the results. The shared attendance server does not sync sales records between devices.

## Call log and calendar

Employees and team leads can choose **Log call** from Overview, Today or the lead. Choose one of the six quick outcomes or use the full result list. Check the suggested stage and select **Save call**. Contact and time are prefilled. Add a note or next step as needed. Busy and No answer suggest another attempt in one hour. Call back suggests tomorrow. You can keep, change or clear any reminder. A future reminder is preserved by default. A call older than the latest recorded conversation adds to history without replacing the current stage or reminder. Select a note to open the thread. Call log supports search and date, employee and result filters.

![Post-call update with an editable stage and reminder](Call-log.png)

Select **New meeting** or **New demo** to reserve a slot. The CRM checks the employee’s existing bookings for overlaps. Connected meetings reserve busy time automatically. Bookings can also be exported to a calendar file without private CRM notes.

**Google Calendar and Meet** · Connect a Google account in **Meetings → Google Calendar**. Enter the guest list and agenda in the CRM and select **Create Meet & invite**. Google creates the event, generates its Meet link and sends invitations. Changes and cancellations are sent from the CRM. The connection requires a [one-time OAuth setup](server/GOOGLE_CALENDAR.md). Without configuration, bookings remain in the CRM and no invitations are sent.

## Read the dashboard

The executive overview keeps bookings, monthly target and open issues visible. Employee results, pipeline and recent calls open in full below the chart. Select a heading to collapse or reopen it. Employees and leads see callbacks and an Open Today shortcut above revenue. The date filter controls the revenue chart, period totals, employee comparison and recent calls. Today and Yesterday compare two individual days. Longer ranges cover 7 days, 30 days, 13 weeks, 6 months or 12 months. Month-based ranges include the current partial month. The prior series shows the preceding period. Hover or use the arrow keys to inspect the chart. Select a point, plan or revenue figure for the underlying deals.

Monthly target has a separate month selector for the target and monthly reports. Revenue uses won deal values grouped by booking date and current owner. Reopening a deal or changing its pricing can change historical results. Location and partner filters narrow leads, bookings and related calls. Calendar and sales targets follow the selected staff. Attendance and payroll use their own filters. Settings lets managers change sample targets. Reset demo replaces local data including attendance and payslip drafts for the selected product.

## Rebuild and test

Open `index.html` or run `python3 -m http.server 4173 --directory docs` and visit http://localhost:4173 for consistent browser storage. Edit the files in `src` and run `python3 src/build.py` with Python 3.10 or later. The build writes both entry points to the root and `docs/`. GitHub Pages serves the root of `main`.

The Playwright checks use isolated browser contexts, Python Playwright and Chromium at `/usr/bin/chromium`. Set `CRM_URL` to test another local port.

```sh
node --test tests/*.cjs
python3 tests/accounts.py
python3 tests/sign_in.py
python3 tests/google_meet.py
python3 tests/daily.py
python3 tests/playbook.py
python3 tests/dummy.py
python3 tests/presence.py
python3 tests/work_timer.py
python3 tests/workflows.py
python3 tests/roster.py
python3 tests/dashboard.py
python3 tests/meetings.py
python3 tests/reports.py
python3 tests/navigation.py
python3 tests/fieldwork.py
python3 tests/viewport.py
```

The active tab slides between features. Cards appear in sequence, totals count up and charts draw on entry. Both modes respect reduced motion preferences. Executives can print from **Overview → Reports** and **Attendance → Payroll & targets**. Executive reports open at full height. Select a report heading to collapse or reopen it. The login scene was generated separately. Outfit and Lucide licenses are embedded.

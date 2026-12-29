# Attendance simulator and integration

## Test with two browsers

Use Node.js 24 and run `node server/demo.cjs` from the repository root. Visit http://127.0.0.1:4311/ in two browser windows on the same computer. Sign in as a fictional employee in one and an executive in the other. Check in, work in the employee window, move to the other window, then return. Check out in Attendance. In the executive window, open Attendance and select Day details. A manager refreshes at 15-second intervals when visible. Set `PORT` to change the local port. The app stores attendance in `server/demo.sqlite` by default. Set `ATTENDANCE_DB` to use another path outside the web root.

This demonstration shares attendance only. CRM records, simulated role switching, sales performance data and salary drafts remain browser-side examples. The loopback server allows choosing any fictional profile. Never expose it as a public or employee-facing service. GitHub Pages is static and uses the browser-only version.

## CampusOS playbook

The loopback demo also serves `GET /api/campus-sales`. It fetches the fixed CampusOS sales URL on demand, validates the embedded `app-data` JSON and returns it with `Cache-Control: private, no-store`. It forwards no CRM data or credentials and writes no guide files. The URL is defined in `src/campus-feed.js`. If it changes, update that file, rebuild and restart the server. Content updates at the same URL require no rebuild.

For a private host, mount the handler after your own session and CampusOS permission checks. Provide the endpoint in the page before the main CRM script.

```js
const { playbookHandler } = require('./server/playbook.cjs')
app.get('/api/campus-sales', requireSession, requireCampusAccess, playbookHandler)
```

```html
<script>window.revenuePlaybook = '/api/campus-sales'</script>
```

If the CRM runs on the exact origin of the sales guide, it reads the source directly. The guide currently permits same-origin framing only. GitHub Pages runs on a separate origin and has no private API, so the static build provides section links and an in-memory HTML reader. Never publish the loopback server or treat the demo profile picker as authentication.

## Connect a host application

`attendance.cjs` exports the server-side service. It accepts server-authenticated staff identities and applies roster scope. The demo server supplies simulated identities. A production host must supply its own authentication, authorization, origin and CSRF checks, payload limits, rate limits, retention policy and secure storage. The repository contains no credentials.

Example mounting pattern for an Express-compatible host after its authentication and CSRF middleware

```js
const { createAttendance } = require('./server/attendance.cjs')
const attendance = createAttendance({
  filename: process.env.ATTENDANCE_DB,
  timeZone: 'Asia/Kolkata'
})
app.all('/api/attendance', resolveAttendanceActor, attendance.handler)
```

The host's `resolveAttendanceActor` sets `req.attendanceActor` from the active session. Workspace 0 is CampusOS and 1 is HMW. Roles 0, 1 and 2 are employee, team lead and executive. The demo's `profileId` is the zero-based index in that role. The roster maps stable user IDs to display indexes 0–9 for staff and 10–11 for team leads. Team IDs must match the host's roster. For instance

```js
req.attendanceActor = {
  workspace: 0, role: 1, profileId: 0, userId: 'manager-1',
  members: [
    { id: 'agent-1', index: 0, team: 'north' },
    { id: 'manager-1', index: 10, team: 'north' }
  ]
}
```

Use `server/transport.js` in the authenticated page before loading the application. Bind `window.revenueAttendance = attendanceClient({ csrfToken: () => currentCsrfToken })` and replace the demo picker with the host's signed-in identity and roster. The browser and server should use the same workday time zone. Use the same time zone in any reports. Manager attendance corrections in the local prototype are disabled when the example service is attached. Changes to an actual time record need authorization and an audit trail in the host system.

| Request | Effect |
| --- | --- |
| `GET /api/attendance?month=YYYY-MM` | Returns authorized days for the specified month. Employees see themselves, leads see themselves and their employees, executives see both teams in their workspace. |
| `POST /api/attendance` with `{ "type": "in", "tab": "opaque-tab-id" }` | Starts or resumes the current user's shift. Repeated check-ins for an open shift are idempotent. |
| `active`, `away`, `idle` | Use the same event shape. Foreground activity sends a pulse every 10 seconds. Pauses are sent immediately on blur, hide or page exit. |
| `note` with an optional context string in the `note` field | Attaches up to 240 characters entered by the employee to the current shift. |
| `work` | Include `kind` (Travel, Research, Demo or Meeting), `minutes` (integer 1–180) and `tab`. Starts a bounded work interval using server time. |
| `resume` | Include `tab`. Ends the current work timer early and resumes normal tracking. |
| `out` | Ends the shift. A later check-in creates another interval. |

Responses contain `workspace`, `role`, `profileId` and `days[YYYY-MM-DD][staffIndex]`. Each value is a list of shifts. A shift stores its start, last observed time, optional end, last state, an opaque tab reference, foreground spans and any employee note. Use `activityClock.totals` in `src/clock.js` to aggregate the spans. Use server timestamps in milliseconds. No call discussions, salary fields, page content, visited URLs, pointer coordinates or keystrokes are sent by the attendance timer.

## Interpretation

Browser signals are estimates. The app can miss a final pulse on crash, offline use, abrupt close or device sleep. It discards gaps between active signals longer than 25 seconds. A single shift cannot credit two CRM tabs simultaneously. After five minutes without input, interaction resumes tracking. Shift duration includes breaks until check-out. The CRM timer excludes time away. The day report highlights continuous gaps of at least 30 minutes. Missing check-outs on earlier days are flagged separately.

A gap may represent research, a meeting, a call or a connection problem. Review notes and customer outcomes with the person. The prototype does not calculate pay deductions or employment ratings from browser activity.

Work timers count toward CRM time without foreground heartbeats. The server stores the selected activity and interval, clips it at midnight or check-out and merges overlapping foreground work. Managers see the activity in day details. A Meet join is a link click, not proof of presence. Travel and research are self-reported. No browsing history, GPS or meeting content is collected. Firebase deployments should implement the same events in the authenticated attendance adapter. The public demo stores attendance locally.

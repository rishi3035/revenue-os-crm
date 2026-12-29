# Revenue OS private workspace

This optional Node service uses email links and its own database. For the email and password frontend with an existing Firebase backend, see the [Firebase integration guide](../FIREBASE.md).

Use Node.js 24 and a configured local mail transport with /usr/sbin/sendmail. Use a dedicated origin and a persistent database outside any web root. A fresh database creates one administrator from CRM_ADMIN. Later starts use the existing users.

```sh
export CRM_ADMIN=owner@example.org
export MAIL_FROM=crm@example.org
export CRM_DB=/var/lib/revenue-os/private.sqlite
export CRM_ORIGIN=https://crm.example.org
node server/private.cjs
```

Replace the example addresses and origin. Create the database directory first and give the service user exclusive write access. Forward the dedicated HTTPS origin to 127.0.0.1:4312, preserving the Origin header. Set PORT to change the port. For single-machine testing omit CRM_ORIGIN and open http://127.0.0.1:4312/login. Keep the default loopback binding. Run a single server process and configure per-client request limits at the reverse proxy. The built-in request limit is shared across clients behind the same proxy. Back up the database and restrict access to backups.

1. Open the CRM homepage at / and select **Sign in** or open /login with the bootstrap email. Click the email link and choose Continue. Links expire after 15 minutes and work once. Sessions expire after eight hours.
2. On /workspace, choose **Create account** to send an invitation. Open **Accounts** at /users to manage users within your scope. Applicants can use /request. Review the email and identity independently before approving, especially for privileged roles. The administrator selects the role and team. Team names match exactly across both products.
3. Use the directory to resend invitations, send a plain-text email or suspend or restore access. Only administrators can approve or decline requests and delete accounts. Suspension revokes sessions and outstanding links. Reassign leads in both products and resolve upcoming meetings before deletion. Administrators cannot suspend or delete themselves. If invitation delivery fails after saving a user, fix mail delivery and resend the invitation.
4. Switch between CampusOS and HMW. Use Edit / move or drag a lead to Follow up later, choose a future time and add a note. Times display in each browser’s local time zone. Check Callbacks for due and upcoming calls. Refresh to see other users’ changes. Reminders are in-app.
5. Use **Meetings** to book a demo or block time. All roles manage their own meetings. Employees can use a separate personal Google account to host calls. Follow the [Google Calendar and Meet guide](GOOGLE_CALENDAR.md) to enable automatic invitations or use Calendar drafts without configuration.

| Role | Lead access in both products | User administration |
| --- | --- | --- |
| Employee | Own | No |
| Team lead | Own and employees on the same team | Create and manage employees on their team |
| Executive | All | Create and manage team leads and employees across teams |
| Admin | All | Create all roles, manage other users, review requests and delete accounts |

The server reads the current role and team from SQLite on each authenticated request. It enforces the scope on reads and changes, regardless of the role or team sent by the browser. Account requests never grant permissions. An approved user signs in through their own mailbox. Restrict access to the mail server and do not log sign-in links.

The private service provides accounts, shared pipelines and private employee bookings. It starts with empty pipelines and does not import browser data. The original dashboards, attendance, payroll and training tools remain separate demo features. GitHub Pages cannot host the private service. Keep real data out of the demo.

Run `node --test tests/private.test.cjs` with Node 24. Tests use an in-memory database and a fake mail transport.

To check the sign-in, account creation and suspension screens, serve the generated demo from the repository root with `python3 -m http.server 4173 --bind 127.0.0.1 --directory docs` and run `python3 tests/accounts.py` in a second terminal with Python Playwright and Chromium available. The test starts its own private service on loopback with temporary email delivery. Set TEST_PORT or CHROMIUM to override the defaults.

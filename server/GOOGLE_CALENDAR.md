# Google Calendar and Meet for Revenue OS

Employees sign in to the [private CRM](PRIVATE.md) using their approved work email. A Zoho mailbox works for this. In **Meetings** they can authorize a separate personal Google account. Google authorization never grants CRM access or changes anyone’s role, team or sign-in address.

**Guests see the organizer’s Google address.** Check company policy before using personal accounts for customer meetings. Use the private CRM for real contacts. Use fictional data in the public demo.

## Start with a Calendar draft

No Google configuration is needed to open a prefilled draft.

1. Open **Meetings → New demo**. Choose the lead, date and time. Add guest addresses and an agenda that guests may see.
2. In the public demo, select **Save & set up Meet → Open Google Calendar**. In the private workspace without a connection, use **Save booking → Open Google Calendar draft**.
3. Check the organizer account, time zone and guests in Google Calendar. Choose **Add Google Meet video conferencing** if necessary, then save and send the invitation. For a time block, mark the event busy and private and leave guests and conferencing empty.
4. Copy the Meet joining link back to the CRM using **Paste Meet link** in the demo or **Edit** in the private workspace. **Copy invitation** gives you the title, date, time zone, joining link and public agenda for the TPO. Private CRM notes and the guest list are excluded from the copied text.

Opening a draft puts the event details and guest addresses in a Google Calendar URL that can be recorded in browser history. Share the invitation or Meet link, never the draft URL. Each draft opens a new event. Handle edits and cancellations in Google Calendar as well as the CRM.

## Enable automatic calendar updates once for the team

A company-controlled Google Cloud project can serve all employees. No per-employee API key, Gmail password, Google Workspace subscription or separate Meet API is needed for this integration. The organizer must have Calendar and Google Meet available.

1. Select the project and [enable the Google Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com).
2. In Google Auth Platform, fill in Branding and choose **External** for Audience so personal Gmail accounts can authorize the app. While testing, add the employees’ **Google** addresses as test users. Before a wider rollout, complete Google’s applicable publishing and verification requirements.
3. In Data Access, declare `openid`, `email` and `https://www.googleapis.com/auth/calendar.events.owned`. The Calendar permission allows access to events on calendars the organizer owns. Revenue OS targets its own bookings on the organizer’s primary calendar. It requests no Gmail inbox access.
4. [Create an OAuth client](https://console.cloud.google.com/auth/clients) of type **Web application**. Add the exact private CRM origin to **Authorized JavaScript origins**, for example `https://crm.example.org`. Include a non-default port if used. Omit paths and trailing slashes. For a local test, use `http://127.0.0.1:4312`. The browser popup flow needs no application callback endpoint.
5. Keep the [private service settings](PRIVATE.md) and add the **public client ID** to the service environment. Restart the service. Never paste a client secret into the app, commit a credential file or authorize a shared public demo origin.

```sh
export GOOGLE_CLIENT_ID='replace-with-your-web-client-id.apps.googleusercontent.com'
node server/private.cjs
```

## Schedule, edit and cancel

1. Open **Meetings → Connect Google Calendar**. Choose the intended host account, approve access and verify the address shown next to Google Calendar. Allow the Google popup if the browser blocks it.
2. Choose **New demo**, enter the details and select **Create Meet & invite**. The CRM saves the booking and immediately asks Google to create the Calendar event, generate a Meet link and send guest updates. Check the organizer and **Synced** status before copying the invitation. Guest calendar settings can require an RSVP before the event appears.
3. Use **Edit → Update & notify guests** for schedule or attendee changes. **Cancel on Google** cancels the event and requests guest notifications. Use **Block time → Block on Google** for a private busy event without guests or a Meet link.
4. If an update is pending, reconnect the original organizer, check the existing event in Calendar and use **Retry Google sync**. The CRM reuses the same event ID to avoid duplicate bookings. If Google cannot generate a Meet link, check that conferencing is available on the account and add the conference to the existing event in Google Calendar before retrying.

Calendar updates run when the employee saves or cancels a linked booking in the CRM. The CRM checks for overlaps with that employee’s CRM bookings. It does not import other personal events, guest responses or changes made directly in Google Calendar. It runs no background synchronization. Check Google Calendar for other commitments. Changes made in the CRM can overwrite manual event edits.

Only the signed-in employee can manage their bookings. The private database stores booking details, guest addresses, organizer email, event ID, Meet link and update status. Google access tokens stay in the open page’s memory. Reconnect after a reload, sign-out or token expiry, usually about an hour. **Disconnect** clears the connection and requests revocation from Google. Access can also be removed under [Google Account connections](https://myaccount.google.com/connections).

## Move from Zoho to Google Workspace

Keep each employee’s existing CRM account if the work address stays the same. Check that Workspace permits Calendar, Meet and the OAuth app. An administrator may need to approve the client ID. Choose **Switch account** or reconnect with the new Workspace address for future bookings. During a staged migration, keep the original organizers authorized until their scheduled calls are complete.

Existing events remain on the original calendar. To change the host, cancel with the original account and rebook from Workspace. Resolve upcoming bookings before removing a CRM account. Suspending an employee blocks CRM access but leaves existing Google events in place.

## Verify the installation

Run `node --test tests/*.cjs`, `python3 tests/accounts.py` and `python3 tests/google_meet.py` as described in the [README](../README.md#rebuild-and-test). Browser tests simulate Google and send no real invites. For a live acceptance check, use a test organizer and a consenting test guest. Confirm one event and one working Meet link, reschedule the event, check the guest update and cancel it. Verify a separate busy block has no guests or conference.

See Google’s [browser token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model) and [Calendar event creation reference](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert).

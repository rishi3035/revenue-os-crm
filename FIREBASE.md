# Connect the CRM sign-in form to Firebase

The web frontend accepts an existing account’s email and password. Google Calendar authorization lives in Meetings and has no effect on CRM identity or roles. This change adds the frontend connection points only. It does not provision Firebase, change an existing backend or create password records in the browser.

## Routes

| Page | What the frontend does |
| --- | --- |
| `#login` | Sends the email, unmodified password and chosen workspace to the sign-in provider. Clears the password field on submission. |
| `#reset` | Requests a password reset email. The confirmation is the same for known and unknown email addresses. |
| `#request` | Submits name and email for administrator review. No role or password is collected. |

With no provider, the public build displays a preview. It does not submit credentials or send reset emails. **Open a demo account** is a separate browser-only path for fictional accounts. Connecting a provider removes the demo links and disables the dashboard and admin shortcuts on normal navigation. Browser navigation and visibility controls cannot secure data.

## Integration

Install `window.revenueAuth` before [src/auth.js](src/auth.js) runs. The static build inlines that file inside the page. A synchronous bootstrap script in the page head can install the methods and await SDK initialization inside each one. If using a bundler, import and initialize your provider before the CRM entry script. Rebuild with `python3 src/build.py` when changing the static templates. Keep the public demo separate from the production origin.

Use your existing Firebase Auth instance and service functions. The following example shows the interface. Supply your own implementations of `establishSession` and `submitAccessRequest` using your backend’s existing API.

```js
import { signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth'

export function installRevenueAuth(auth, establishSession, submitAccessRequest) {
  window.revenueAuth = {
    async signIn({ email, password, product }) {
      const { user } = await signInWithEmailAndPassword(auth, email, password)
      try {
        const idToken = await user.getIdToken()
        await establishSession({ idToken, product })
        return { authenticated: true }
      } catch (error) {
        await signOut(auth)
        throw error
      }
    },
    resetPassword({ email }) {
      return sendPasswordResetEmail(auth, email)
    },
    requestAccess({ name, email, product }) {
      return submitAccessRequest({ name, email, product })
    },
  }
}
```

- Resolve `establishSession` only after the backend verifies the Firebase ID token and authorizes the active user for `CampusOS` or `HMW`. Reject failed or suspended accounts. Load roles and team assignments from trusted records. Enforce them on every protected operation.
- A successful result navigates to the same origin at `/workspace?product=CampusOS` or `/workspace?product=HMW`. Point the redirect in [src/auth.js](src/auth.js) at the protected workspace if your route differs. The optional [Node email-link example](server/PRIVATE.md) has an independent session system and does not verify Firebase tokens.
- If the backend issues session cookies, use a protected session exchange with CSRF checks and secure, HTTP-only cookies. Clear both the app session and Firebase Auth state on logout. Never log credentials or tokens. Keep service-account keys on the server.
- Reject failed requests with the Firebase error code where available. The UI maps common errors to safe messages. For access requests, resolve only after the backend has accepted the request. Keep approval and account provisioning in your existing admin workflow.

## Check the handoff

Serve `docs` with `python3 -m http.server 4173 --bind 127.0.0.1 --directory docs`. Run `python3 tests/sign_in.py` and `python3 tests/accounts.py` with Playwright, Chromium and Node 24. The tests use a simulated provider and temporary mail delivery. They need no real passwords, tokens or Firebase project.

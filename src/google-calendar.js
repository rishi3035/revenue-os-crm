// Browser OAuth. Calendar authorization is independent of the employee's CRM
// email. Keep the token in this closure only, never in storage or a booking.
const googleCalendar = (() => {
  const api = 'https://www.googleapis.com/calendar/v3/calendars/primary/events'
  const scope =
    'openid email https://www.googleapis.com/auth/calendar.events.owned'
  let clientID,
    session,
    generation = 0,
    loading = false
  function configure(id) {
    if (!id || !/^[-a-z0-9]+\.apps\.googleusercontent\.com$/i.test(id)) return
    clientID = id
    if (window.google?.accounts || loading) return
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    loading = true
    script.onload = script.onerror = () => {
      loading = false
    }
    document.head.append(script)
  }
  function disconnect(revoke = false) {
    generation++
    const previous = session
    session = null
    if (revoke && previous)
      window.google.accounts.oauth2.revoke(previous.token, () => {})
  }
  function current() {
    if (session && session.until <= Date.now()) disconnect()
    return session?.email || ''
  }
  function connect() {
    if (!window.google?.accounts?.oauth2) {
      configure(clientID)
      throw Error(
        'Google sign-in is unavailable. Check your connection or use a Calendar draft.',
      )
    }
    disconnect()
    const attempt = generation
    return new Promise((resolve, reject) => {
      const fail = () =>
        reject(
          Error(
            'Google Calendar was not connected. Allow the popup and grant Calendar access.',
          ),
        )
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: clientID,
        scope,
        include_granted_scopes: false,
        error_callback: fail,
        callback: async (response) => {
          if (
            response.error ||
            !response.access_token ||
            !response.scope?.split(' ').includes(scope.split(' ')[2])
          )
            return fail()
          try {
            const token = response.access_token
            const info = await fetch(
              'https://www.googleapis.com/oauth2/v3/userinfo',
              {
                headers: { Authorization: 'Bearer ' + token },
                redirect: 'error',
                cache: 'no-store',
              },
            )
            const profile = await info.json()
            if (
              attempt !== generation ||
              !info.ok ||
              !profile.email_verified ||
              !profile.email
            )
              return fail()
            session = {
              email: profile.email.toLowerCase(),
              token,
              until:
                Date.now() + (Number(response.expires_in || 3600) - 60) * 1000,
            }
            resolve(session.email)
          } catch {
            fail()
          }
        },
      })
      client.requestAccessToken({ prompt: 'select_account' })
    })
  }
  function key() {
    return crypto.randomUUID().replaceAll('-', '')
  }
  // Use the same Calendar event ID on a retry, including after a lost response.
  async function sync(event, remove = false) {
    const account = current()
    if (!account || event.organizer !== account)
      throw Error(
        'Connect the original Google organizer account to manage this event.',
      )
    const epoch = generation
    if (!/^[a-f0-9]{32}$/.test(event.googleId))
      throw Error('Invalid calendar reference.')
    const path = '/' + event.googleId
    const update = '?conferenceDataVersion=1&sendUpdates=all'
    async function request(method, suffix, body, etag) {
      if (epoch !== generation || !current())
        throw Error('Reconnect Google Calendar.')
      const result = await fetch(api + suffix, {
        method,
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
        headers: {
          Authorization: 'Bearer ' + session.token,
          ...(body && { 'Content-Type': 'application/json' }),
          ...(etag && { 'If-Match': etag }),
        },
        body: body ? JSON.stringify(body) : undefined,
      })
      if (epoch !== generation)
        throw Error(
          'Google account changed. Reconnect the original organizer and check the event.',
        )
      if (result.status === 401) {
        disconnect()
        throw Error('Google authorization expired. Reconnect and try again.')
      }
      if (method === 'GET' && [404, 410].includes(result.status)) return null
      if (result.status === 412)
        throw Error(
          'Google Calendar changed. Review the event before retrying.',
        )
      if (!result.ok)
        throw Error(
          'Google Calendar could not complete the request (' +
            result.status +
            '). Check permissions and retry.',
        )
      return result.status === 204 ? null : result.json()
    }
    const existing = await request('GET', path)
    const marker = existing?.extendedProperties?.private
    if (
      existing &&
      existing.status !== 'cancelled' &&
      (!existing.organizer?.self || marker?.revenueBooking !== event.googleId)
    )
      throw Error('This Google event is not managed by this booking.')
    if (Number(marker?.revenueRevision) > event.revision)
      throw Error(
        'A newer booking is already on Google Calendar. Refresh before continuing.',
      )
    if (remove) {
      if (existing && existing.status !== 'cancelled')
        await request('DELETE', path + '?sendUpdates=all', null, existing.etag)
      return
    }
    if (existing?.status === 'cancelled' || (!existing && event.synced))
      throw Error(
        'The original event is missing. Check Google Calendar before scheduling again.',
      )
    let result = existing
    const version = String(event.revision)
    if (!existing || marker?.revenueRevision !== version) {
      const datetime = (ms) => ({
        dateTime: new Date(ms).toISOString(),
        timeZone: event.zone,
      })
      const payload = {
        summary: event.title,
        description: event.agenda || '',
        start: datetime(event.startAt),
        end: datetime(event.endAt),
        attendees: event.guests
          .filter((email) => email !== account)
          .map((email) => {
            const previous = existing?.attendees?.find(
              (a) => a.email.toLowerCase() === email,
            )
            return previous?.responseStatus
              ? { email, responseStatus: previous.responseStatus }
              : { email }
          }),
        extendedProperties: {
          private: { revenueBooking: event.googleId, revenueRevision: version },
        },
      }
      if (event.block || event.type === 2) {
        payload.transparency = 'opaque'
        payload.visibility = 'private'
        delete payload.attendees
      }
      if (!existing) {
        payload.id = event.googleId
        if (!event.block && event.type !== 2)
          payload.conferenceData = {
            createRequest: {
              requestId: key(),
              conferenceSolutionKey: { type: 'hangoutsMeet' },
            },
          }
      }
      result = existing
        ? await request('PATCH', path + update, payload, existing.etag)
        : await request('POST', update, payload)
    }
    if (event.block || event.type === 2) return ''
    for (
      let i = 0;
      i < 5 &&
      result?.conferenceData?.createRequest?.status?.statusCode === 'pending';
      i++
    ) {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      result = await request('GET', path)
    }
    const url =
      result?.hangoutLink ||
      result?.conferenceData?.entryPoints?.find(
        (e) => e.entryPointType === 'video',
      )?.uri
    if (!url || !/^https:\/\/meet\.google\.com\/[a-z0-9-]+/i.test(url)) {
      throw Error(
        'Calendar event saved. Meet link unavailable. Check the event in Google or retry to retrieve the link.',
      )
    }
    return url
  }
  return {
    configure,
    connect,
    disconnect,
    current,
    key,
    sync,
    enabled: () => !!clientID,
  }
})()
if (typeof module !== 'undefined') module.exports = googleCalendar

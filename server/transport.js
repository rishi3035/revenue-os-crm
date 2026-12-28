// Optional same-origin adapter. Load in the authenticated host before the CRM bundle.
// Do not include this script on public Pages or use its demo profile picker to authenticate.
function attendanceClient({ endpoint = '/api/attendance', csrfToken }) {
  const url = new URL(endpoint, location.origin)
  if (url.origin !== location.origin)
    throw new Error('Expected a same-origin attendance service')
  let queue = Promise.resolve()
  function request(event, month) {
    const target = new URL(url)
    if (month) target.searchParams.set('month', month)
    const send = async () => {
      const response = await fetch(target, {
        method: event ? 'POST' : 'GET',
        credentials: 'same-origin',
        redirect: 'error',
        cache: 'no-store',
        keepalive: true,
        headers: event
          ? { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken() }
          : {},
        body: event ? JSON.stringify(event) : undefined,
      })
      if (!response.ok) throw new Error('Attendance HTTP ' + response.status)
      return response.json()
    }
    // Avoid a delayed check-in arriving after the first heartbeat or checkout.
    queue = queue.then(send, send)
    return queue
  }
  return {
    send: (event) => request(event),
    read: (month) => request(null, month),
  }
}

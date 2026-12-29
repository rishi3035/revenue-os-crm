// Only the fields below belong in a guest invitation. CRM notes stay private.
const invitations = (() => {
  function guests(raw = '') {
    if (typeof raw !== 'string' || raw.length > 3000)
      throw Error('Check the guest list.')
    const list = [
      ...new Set(
        raw
          .toLowerCase()
          .split(/[,;\s]+/)
          .filter(Boolean),
      ),
    ]
    if (list.length > 30) throw Error('Invite up to 30 guests at a time.')
    if (
      list.some(
        (email) =>
          email.length > 254 ||
          !/^[a-z0-9_+.-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email) ||
          email.includes('..'),
      )
    )
      throw Error('Enter valid guest email addresses separated by commas.')
    return list
  }
  function time(date, clock) {
    const value = new Date(date + 'T' + clock + ':00')
    if (
      !Number.isFinite(+value) ||
      value.getHours() * 60 + value.getMinutes() !==
        Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5))
    )
      throw Error('Choose a valid local meeting time.')
    return +value
  }
  const stamp = (ms) =>
    new Date(ms).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  function calendarUrl(event) {
    const link = new URL('https://calendar.google.com/calendar/render')
    link.searchParams.set('action', 'TEMPLATE')
    link.searchParams.set('text', event.title)
    link.searchParams.set(
      'dates',
      stamp(event.startAt) + '/' + stamp(event.endAt),
    )
    link.searchParams.set('ctz', event.zone)
    const details = [event.agenda, event.url].filter(Boolean).join('\n\n')
    if (details) link.searchParams.set('details', details)
    if (event.url) link.searchParams.set('location', event.url)
    if (event.guests.length)
      link.searchParams.set('add', event.guests.join(','))
    return link.href
  }
  function text(event) {
    const fmt = new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: event.zone,
    })
    return [
      event.title,
      fmt.formatRange(event.startAt, event.endAt) + ' (' + event.zone + ')',
      event.url ? 'Join: ' + event.url : '',
      event.agenda,
    ]
      .filter(Boolean)
      .join('\n')
  }
  return { guests, time, calendarUrl, text }
})()
if (typeof module !== 'undefined') module.exports = invitations

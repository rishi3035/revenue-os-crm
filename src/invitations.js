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
  function shareLinks(event) {
    if (!event.url || (event.googleId && event.synced !== event.revision)) return ''
    const subject = encodeURIComponent(event.title.replace(/[\r\n]+/g, ' '))
    const message = encodeURIComponent(text(event))
    return `<a class="button" rel="noreferrer" href="mailto:?subject=${subject}&amp;body=${message}">Share by email</a>
      <a class="button" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${message}">Share on WhatsApp</a>`
  }
  return { guests, time, text, shareLinks }
})()
if (typeof module !== 'undefined') module.exports = invitations

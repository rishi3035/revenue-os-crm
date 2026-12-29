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
  function subject(event) {
    const title = event.title.replace(/[\r\n]+/g, ' ').trim()
    if (!event.demo) return title
    const brand = 'AIVI ' + event.product + ' Demo'
    if (title.startsWith(brand + ':')) return title
    const name = (event.organization || title.replace(/\s+demo$/i, ''))
      .replace(/[\r\n]+/g, ' ')
      .trim()
    return name ? brand + ': ' + name : brand
  }
  function body(event) {
    const fmt = new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: event.zone,
    })
    const when =
      fmt.formatRange(event.startAt, event.endAt) + ' (' + event.zone + ')'
    if (!event.demo)
      return [when, event.url && 'Join: ' + event.url, event.agenda]
        .filter(Boolean)
        .join('\n')
    const campus = event.product === 'CampusOS'
    return [
      'Hello,',
      campus
        ? 'We’re looking forward to showing you CampusOS and discussing how it can support your placement team.'
        : 'We’re looking forward to giving you a walkthrough of HMW and answering your questions.',
      when,
      event.url && 'Join us on Google Meet\n' + event.url,
      event.agenda,
      campus
        ? 'Please feel free to share this invitation with your placement colleagues.'
        : '',
      'Best regards,\nTeam AIVI',
    ]
      .filter(Boolean)
      .join('\n\n')
  }
  function text(event) {
    return subject(event) + (event.demo ? '\n\n' : '\n') + body(event)
  }
  function shareLinks(event) {
    if (!event.url || (event.googleId && event.synced !== event.revision))
      return ''
    return `<a class="button" rel="noreferrer" href="mailto:?subject=${encodeURIComponent(subject(event))}&amp;body=${encodeURIComponent(body(event))}">Share by email</a>
      <a class="button" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(text(event))}">Share on WhatsApp</a>`
  }
  return { guests, time, text, shareLinks }
})()
if (typeof module !== 'undefined') module.exports = invitations

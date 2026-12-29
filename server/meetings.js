// Personal calendars are authorized separately from the CRM session.
function meetButton(action, label, id = 0, css = '') {
  return `<button type="button" data-meeting="${action}" data-id="${id}" class="${css}">${label}</button>`
}
function meetingPage() {
  const email = googleCalendar.current()
  const account = email ? escapeHTML(email) : 'Not connected'
  const controls = googleCalendar.enabled()
    ? meetButton(
        'connect',
        email ? 'Switch account' : 'Connect Google Calendar',
      ) + (email ? meetButton('disconnect', 'Disconnect') : '')
    : 'Google Calendar setup is pending. CRM bookings will not send invitations.'
  const upcoming = bookings.filter((b) => b.endAt > Date.now())
  const past = bookings.filter((b) => b.endAt <= Date.now()).reverse()
  main.innerHTML = `<div class="row"><h1>Meetings</h1>${button('product', product === 'HMW' ? 'Open CampusOS' : 'Open HMW')}
     ${meetButton('new', 'New demo', 0, 'primary')}</div>
    <article><b>Google Calendar · ${account}</b>
    <p>CRM sign-in · ${escapeHTML(me.email)}. You can host meetings with a different Gmail or Workspace account. Guests see the organizer’s email. Existing events stay with the original organizer.</p>
    ${email ? '<small>Connected in this tab. Reconnect after a reload or when Google access expires.</small>' : ''}
    <div class="row">${controls}</div></article>
    <h2>Upcoming · ${product}</h2>
    ${upcoming.map(bookingCard).join('') || '<p>No upcoming bookings.</p>'}
    ${past.length ? '<details><summary>Past bookings</summary>' + past.map(bookingCard).join('') + '</details>' : ''}`
}
function demoInvitation(e) {
  return {
    ...e,
    product,
    demo: !e.block,
    organization: deals.find((d) => d.id === e.deal)?.name,
  }
}
function bookingCard(e) {
  const action = (name, label) => meetButton(name, label, e.id)
  const linked = !!e.googleId
  const status = e.synced === e.revision ? 'Synced' : 'Update pending'
  return `<article><small>${e.block ? 'Busy' : 'Demo'} · ${linked ? escapeHTML(e.organizer) + ' · ' + status : 'CRM booking'}</small>
    <p class="inviteText">${escapeHTML(invitations.text(demoInvitation(e)))}</p>
    ${e.guests.length ? '<small>Guests · ' + escapeHTML(e.guests.join(', ')) + '</small>' : ''}
    <div class="row">
    ${e.url ? '<a target="_blank" rel="noopener noreferrer" href="' + escapeHTML(e.url) + '">Join Meet</a>' : ''}
    ${e.block ? '' : action('copy', 'Copy invitation') + invitations.shareLinks(demoInvitation(e))}
    ${linked && e.synced !== e.revision ? action('retry', 'Retry Google sync') : ''}
    ${e.block ? '' : action('edit', 'Edit')}${action('remove', linked ? 'Cancel on Google' : 'Remove from CRM')}</div></article>`
}
async function verifyBooking(e) {
  const latest = await api('board', { product })
  if (
    latest.me.id !== me.id ||
    !latest.meetings.some(
      (item) => item.id === e.id && item.revision === e.revision,
    )
  )
    throw Error('Your calendar changed. Refresh before continuing.')
}
async function publishBooking(e) {
  try {
    const url = await googleCalendar.sync(e)
    await api('finish-meeting', {
      product,
      id: e.id,
      revision: e.revision,
      organizer: e.organizer,
      url,
    })
    notify('Google Calendar updated. Your invitation is ready to copy.')
  } catch (err) {
    notify('Booking saved in CRM. ' + err.message)
  }
}
function scheduleBooking(old) {
  const account = googleCalendar.current()
  if (googleCalendar.enabled() && !account)
    throw Error('Connect Google Calendar first.')
  if (old?.googleId && old.organizer !== account)
    throw Error('Connect ' + old.organizer + ' to edit this booking.')
  const begin = old
    ? new Date(old.startAt)
    : new Date(Math.ceil((Date.now() + 60000) / 900000) * 900000)
  if (!old && begin.getHours() === 23) begin.setHours(33, 0, 0, 0)
  const finish = old ? new Date(old.endAt) : new Date(+begin + 3600000)
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const sync = !!account
  const details =
    '<label>Linked lead<select name="deal">' +
    option(0, 'No linked lead', 0) +
    deals
      .filter((d) => d.owner === me.id)
      .map((d) => option(d.id, d.name, old?.deal))
      .join('') +
    '</select></label>' +
    input(
      'guests',
      'Add guests',
      old?.guests.join(', '),
      'text',
      'maxlength="3000" placeholder="tpo@example.org, guest@example.org"',
    ) +
    '<label>Agenda for guests<textarea name="agenda" maxlength="1200">' +
    escapeHTML(old?.agenda) +
    '</textarea></label>'
  const hint = sync
    ? 'Reserve time, add Meet and notify guests from ' + escapeHTML(account)
    : 'CRM only. No invitations will be sent.'
  editor(
    old ? 'Edit booking' : 'New demo',
    details +
      input('title', 'Title', old?.title || '') +
      input(
        'date',
        'Date · ' + zone,
        local(begin).slice(0, 10),
        'date',
        'required min="2000-01-01" max="2099-12-31"',
      ) +
      input('start', 'Start', local(begin).slice(11), 'time', 'required') +
      input('end', 'End', local(finish).slice(11), 'time', 'required') +
      '<small>' +
      hint +
      '</small>',
    sync
      ? old?.googleId
        ? 'Update & notify guests'
        : 'Create Meet & invite'
      : 'Save booking',
    async (data) => {
      if (sync && account !== googleCalendar.current())
        throw Error('Reconnect Google Calendar first.')
      const result = await api('booking', {
        ...data,
        product,
        zone,
        expectedOwner: me.id,
        id: old?.id,
        revision: old?.revision,
        startAt: invitations.time(data.date, data.start),
        endAt: invitations.time(data.date, data.end),
        organizer: sync ? account : '',
      })
      if (sync) await publishBooking(result)
    },
  )
  form.elements.deal.onchange = () => {
    const lead = deals.find((d) => d.id === Number(form.elements.deal.value))
    if (lead && !form.elements.title.value)
      form.elements.title.value = lead.name + ' demo'
  }
}
document.addEventListener('click', async (event) => {
  const el = event.target.closest('[data-meeting]')
  if (!el || !meetingView || el.disabled) return
  const item = bookings.find((e) => e.id === Number(el.dataset.id))
  el.disabled = true
  try {
    switch (el.dataset.meeting) {
      case 'connect':
        await googleCalendar.connect()
        break
      case 'disconnect':
        googleCalendar.disconnect(true)
        break
      case 'new':
        return scheduleBooking()
      case 'edit':
        return scheduleBooking(item)
      case 'copy':
        try {
          await navigator.clipboard.writeText(
            invitations.text(demoInvitation(item)),
          )
          notify('Invitation copied')
        } catch {
          editor(
            'Copy invitation',
            '<textarea rows="7" readonly>' +
              escapeHTML(invitations.text(demoInvitation(item))) +
              '</textarea>',
            'Done',
            async () => {},
          )
          form.querySelector('textarea').select()
        }
        return
      case 'retry':
        await verifyBooking(item)
        await publishBooking(item)
        break
      case 'remove':
        if (
          !confirm(
            item.googleId
              ? 'Cancel the Google event and notify guests?'
              : 'Remove from CRM only?',
          )
        )
          return
        if (item.googleId) {
          await verifyBooking(item)
          await googleCalendar.sync(item, true)
        }
        await api('remove-meeting', {
          product,
          id: item.id,
          revision: item.revision,
        })
        break
    }
    await refresh()
  } catch (err) {
    notify(err.message)
  } finally {
    el.disabled = false
  }
})

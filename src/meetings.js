const beforeDemo = (s) => [0, 1, 2, 8, deferredStage].includes(s)
let viewDay, miniMonth, mode
const pad = (n) => String(n).padStart(2, '0')
const hhmm = (m) => pad(Math.floor(m / 60)) + ':' + pad(m % 60)
const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
const clock = (t) =>
  (+t.slice(0, 2) % 12 || 12) +
  t.slice(2, 5) +
  (+t.slice(0, 2) >= 12 ? ' PM' : ' AM')
const shift = (s, days) => {
  let d = new Date(s + 'T12:00')
  d.setDate(d.getDate() + days)
  return day(d).slice(0, 10)
}
const monday = (s) => shift(s, -((new Date(s + 'T12:00').getDay() + 6) % 7))
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone
const eventTypes = ['Meeting', 'Demo', 'Time block']
const eventColor = ['#e89561', '#53b9a0', '#9ab3ea']
const eventIcon = ['video', 'presentation', 'lock']
function seedMeetings(list, first = 0, events = []) {
  let nextId = Math.max(0, ...events.map((e) => e.id)) + 1
  for (let i = first; i < baseAttendance.length; i++) {
    const mine = list.filter((l) => l.owner === i)
    const add = (type, title, d, start, duration, lead = -1) => {
      let date = shift(today(), d)
      if (
        events.some(
          (e) =>
            e.rep === i &&
            e.date === date &&
            minutes(e.start) < start + duration &&
            minutes(e.end) > start,
        )
      )
        return
      events.push({
        id: nextId++,
        rep: i,
        lead,
        type,
        title,
        date,
        start: hhmm(start),
        end: hhmm(start + duration),
        url: '',
        notes: '',
        demo: true,
      })
    }
    let sample = mine.find((l) => l.stage === 3)
    let start = Math.min(
      1320,
      Math.ceil(minutes(now().slice(11)) / 15) * 15 + 15 + i * 15,
    )
    if (sample)
      add(
        1,
        sample.name + ' · ' + (h ? 'Walkthrough' : 'Demo'),
        0,
        start,
        60,
        sample.id,
      )
    for (let d = -6; d < 10; d++) {
      let dow = new Date(shift(today(), d) + 'T12:00').getDay()
      if (dow === 0 && d !== 0) continue
      const n = (dow + i) % 5
      if (dow % 2 === 1 || !d) add(0, 'Sales sync', d, 540 + 30 * (n % 3), 45)
      if ((dow + i) % 3 !== 1 || !d)
        add(2, 'Focus time', d, 780 + 30 * (n % 2), 60)
      if (n !== 3)
        add(
          0,
          [
            'Pilot review',
            'Proposal review',
            'Discovery call',
            'Weekly recap',
            'Partner check-in',
          ][n],
          d,
          900 + (n % 3) * 45,
          60,
          mine[n]?.id,
        )
      if (d === 1 || d === 3 || d === -2)
        add(1, (mine[2]?.name || 'Product') + ' demo', d, 660, 60, mine[2]?.id)
    }
  }
  return events
}
const events = () =>
  db.events
    .filter((e) => inScope(e.rep))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
const eventById = (id) => db.events.find((e) => e.id === id)
const ended = (e) => e.date + 'T' + e.end <= now()
const live = (e) => !ended(e) && e.date + 'T' + e.start <= now()
const meetLink = (id) =>
  action('calendar-plus', 'Schedule', 'eventForm(0,-1,' + id + ')', 'ghost')
const dateLine = (e) =>
  (e.date === today() ? 'Today' : dayOf(e.date)) +
  ' · ' +
  clock(e.start) +
  ' – ' +
  clock(e.end)
const join = (e) =>
  e.type === 2
    ? ''
    : e.url
      ? `<a class="button primary" rel="noopener noreferrer" target="_blank" title="Open ${esc(new URL(e.url).hostname)}" href="${esc(e.url)}">${svg('video', 15)} Join ${svg('arrow-up-right', 13)}</a>`
      : action('video', 'Join demo', 'practice(' + e.id + ')', 'primary')
function nextCard() {
  const e = events().find((e) => e.type !== 2 && !ended(e))
  return `<div class="upnext"><div class="row"><div class="marker">${svg('video', 20)}</div><div class="grow"><small>${e ? (live(e) ? 'In progress' : 'Next meeting') : 'Calendar'}</small><h3>${e ? linkTo(esc(e.title), 'eventInfo(' + e.id + ')') : 'No meetings scheduled'}</h3><p>${e ? dateLine(e) + (role ? ' · ' + people[e.rep] : '') : 'Your calendar is clear.'}</p></div>${e ? join(e) : ''}${icon('calendar-days', 'Open calendar', e ? "modal.close();chooseDate('" + e.date + "');navigate(3)" : 'modal.close();navigate(3)')}</div></div>`
}
function chooseDate(date) {
  viewDay = date
  miniMonth = date.slice(0, 7)
}
function goDay(date) {
  if ($('mini')) $('modal').close()
  chooseDate(date)
  draw()
}
function slideMonth(n) {
  const d = new Date(miniMonth + '-01T12:00')
  d.setMonth(d.getMonth() + n)
  miniMonth = day(d).slice(0, 7)
  $('mini').innerHTML = miniCalendar()
}
function pickDate() {
  miniMonth = viewDay.slice(0, 7)
  openForm('Choose a date', '<div id="mini">' + miniCalendar() + '</div>')
}
function miniCalendar() {
  let start = monday(miniMonth + '-01'),
    dates = new Set(events().map((e) => e.date))
  return `<div class="row"><h3>${dayOf(miniMonth + '-01', { month: 'long', year: 'numeric' })}</h3><div class="push">${icon('chevron-left', 'Previous month', 'slideMonth(-1)')}${icon('chevron-right', 'Next month', 'slideMonth(1)')}</div></div><div class="dateGrid">${'MTWTFSS'
    .split('')
    .map((x) => '<small>' + x + '</small>')
    .join('')}${seq(42, (i) => {
    let d = shift(start, i)
    return `<button type="button" aria-label="${d}" onclick="goDay('${d}')" class="${d === viewDay ? 'chosen' : d === today() ? 'todayDate' : d.slice(0, 7) !== miniMonth ? 'faint' : ''} ${dates.has(d) ? 'booked' : ''}">${+d.slice(-2)}</button>`
  })}</div>`
}
function agendaEntry(e) {
  return `<div class="row agenda" style="--tone:${eventColor[e.type]}"><div class="marker">${svg(eventIcon[e.type])}</div><button type="button" class="plain grow" onclick="eventInfo(${e.id})"><b>${esc(e.title)}</b><small>${dateLine(e)}${role ? ' · ' + people[e.rep] : ''}</small></button>${e.type === 2 ? '<small>Busy</small>' : ended(e) ? '<small>Past</small>' : join(e)}${icon('chevron-right', 'Event details', 'eventInfo(' + e.id + ')')}</div>`
}
function calendar() {
  let es = events(),
    start = monday(viewDay),
    dayList = es.filter((e) => e.date === viewDay)
  if (mode === 'week' && role && names().length > 1) mode = 'team'
  let isTeam = mode === 'team',
    isWeek = mode === 'week',
    steps = isWeek ? 7 : 1,
    visibleDates = isWeek
      ? Array.from({ length: 7 }, (_, i) => shift(start, i))
      : [viewDay]
  let cols = isTeam
    ? names().map((i) => ({ rep: i, date: viewDay }))
    : visibleDates.map((d) => ({ rep: names()[0], date: d }))
  let ev = es.filter((e) => visibleDates.includes(e.date))
  let range = isWeek
    ? dayOf(start) +
      ' – ' +
      dayOf(shift(start, 6), {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : dayOf(viewDay, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
  let options = [
    ...(role ? ['team'] : []),
    ...(names().length === 1 ? ['week'] : []),
    'agenda',
  ]
  let toolbar = `<div class="row toolbar">${btn('Today', 'goDay(today())')}${icon('chevron-left', 'Previous period', 'goDay(shift(viewDay,-' + steps + '))')}${icon('chevron-right', 'Next period', 'goDay(shift(viewDay,' + steps + '))')}<button class="dateLauncher" onclick="pickDate()" aria-label="Choose a date">${svg('calendar-days', 17)}${range}${svg('chevron-down', 15)}</button><div class="push">${segment(
    options.map((x) =>
      x === 'team' ? 'Team day' : x === 'week' ? 'Week' : 'Agenda',
    ),
    options.indexOf(mode),
    (i) => "mode='" + options[i] + "';draw()",
  )}</div></div>`
  let top = Math.min(8, ...ev.map((e) => Math.floor(minutes(e.start) / 60))),
    bottom = Math.max(19, ...ev.map((e) => Math.ceil(minutes(e.end) / 60)))
  let slots = (bottom - top) * 2,
    cal = `<div id="timeline" data-top="${top}"><div class="timeGrid" style="grid-template-columns:74px repeat(${cols.length},minmax(155px,1fr))"><div class="calHead muted">${svg('clock-3', 15)}</div>
 ${cols.map((c) => `<button class="calHead ${!isTeam && c.date === viewDay ? 'selected' : ''}" onclick="${isTeam ? 'who=' + c.rep + ";mode='week';draw()" : "goDay('" + c.date + "')"}">${isTeam ? avatar(c.rep) : dayOf(c.date, { weekday: 'short' }) + ' <b>' + Number(c.date.slice(-2)) + '</b>'}</button>`).join('')}
 <div class="hours">${seq(bottom - top, (i) => '<small>' + clock(hhmm((top + i) * 60)).replace(':00', '') + '</small>')}</div>
 ${cols
   .map(
     (c) => `<div class="calCol ${c.date === today() ? 'current' : ''}">
 ${seq(slots, (n) => {
   let t = hhmm(top * 60 + n * 30)
   return role === 2
     ? '<div class="slot"></div>'
     : `<button class="slot" aria-label="Book ${people[c.rep]} on ${c.date} at ${t}" onclick="eventForm(0,-1,-1,'${c.date}','${t}',${c.rep})">${svg('plus', 14)}</button>`
 })}
 ${ev
   .filter((e) => e.date === c.date && e.rep === c.rep)
   .map((e) => {
     let duration = minutes(e.end) - minutes(e.start)
     return `<div class="event ${duration < 30 ? 'brief' : ''} ${e.type === 2 ? 'block' : ''}" style="--tone:${eventColor[e.type]};top:${(minutes(e.start) - top * 60) * 2.2}px;height:${duration * 2.2 - 2}px"><button class="evBody" title="${esc(e.title)} · ${dateLine(e)}" onclick="eventInfo(${e.id})"><b>${esc(e.title)}</b>${duration >= 30 ? '<small>' + e.start + ' – ' + e.end + '</small>' : ''}</button>${duration >= 45 && e.type !== 2 && !ended(e) ? join(e) : ''}</div>`
   })
   .join('')}
 ${c.date === today() && minutes(now().slice(11)) >= top * 60 && minutes(now().slice(11)) < bottom * 60 ? '<div class="nowLine" style="top:' + (minutes(now().slice(11)) - top * 60) * 2.2 + 'px"></div>' : ''}</div>`,
   )
   .join('')}</div></div>`
  return (
    heading(
      'Meetings',
      'Calendar · ' + zone(),
      scope() +
        (role === 2
          ? ''
          : action(
              'calendar-days',
              googleCalendar.current()
                ? 'Connected calendar'
                : 'Google Calendar',
              'calendarAccount()',
            ) +
            action('lock', 'Block time', 'eventForm(2)') +
            action('video', 'New demo', 'eventForm(1)') +
            action('plus', 'New meeting', 'eventForm()', 'primary')),
    ) +
    `${nextCard()}<section class="box calendar wideCalendar">${toolbar}${mode === 'agenda' ? '<div class="agendaList">' + (dayList.map(agendaEntry).join('') || empty('Nothing scheduled for this day.')) + '</div>' : cal}<div class="row legend">${eventTypes.map((s, i) => '<span class="badge" style="--tone:' + eventColor[i] + '"><i></i>' + s + '</span>').join('')}<small>${mode === 'agenda' || role === 2 ? '' : 'Select a free slot to book.'}</small></div></section>${mode === 'agenda' ? '' : panel(dayOf(viewDay, { weekday: 'long', day: 'numeric', month: 'short' }), dayList.map(agendaEntry).join('') || empty('No bookings'), '<small>' + dayList.length + ' events</small>')}`
  )
}
function focusCalendar() {
  const timeline = $('timeline')
  if (!timeline) return
  const first = events().find((e) => e.date === viewDay && !ended(e))
  timeline.scrollTop = Math.max(
    0,
    ((first ? minutes(first.start) : 540) - +timeline.dataset.top * 60 - 95) *
      2.2,
  )
  const head = timeline.querySelector('.selected')
  if (head)
    timeline.scrollLeft = Math.max(
      0,
      head.offsetLeft - timeline.offsetLeft - timeline.clientWidth / 2,
    )
}
function offerMeeting(id) {
  const existing = events().find(
    (e) => e.lead === id && e.type === 1 && !ended(e),
  )
  if (existing) return eventInfo(existing.id)
  openForm(
    'Schedule the demo',
    `<p>Call saved. Reserve a slot for ${esc(db.list[id].name)} on the employee calendar.</p><br>${action('calendar-plus', 'Choose a time', 'eventForm(1,-1,' + id + ')', 'primary')}`,
  )
}
function calendarAccount() {
  const email = googleCalendar.current()
  openForm(
    'Google Calendar',
    `<p>Keep your CRM sign-in. Choose a personal Google account now and switch to Google Workspace later. Guests can see the organizer’s email. Previously created meetings stay with their original organizer.</p>
    ${
      googleCalendar.enabled()
        ? `<p class="line">${email ? 'Connected for this session · ' + esc(email) : 'Google will ask which account to use for your calendar.'}</p>
    <div class="row line">${btn(email ? 'Switch Google account' : 'Connect Google Calendar', 'connectCalendar()', 'primary')}
    ${email ? btn('Disconnect', 'googleCalendar.disconnect(true);modal.close();draw()') : ''}</div>`
        : `<p class="line">This demo uses Google Calendar drafts. Save a booking, select Open Google Calendar and check the account in Google. Add Google Meet, then save and send to guests. Paste the joining link back into the CRM.</p>
    <p>Automatic updates require Google authorization on a configured CRM.</p>
    <a class="button primary" target="_blank" rel="noopener noreferrer" href="https://calendar.google.com/">Open Google Calendar</a>`
    }`,
  )
}
async function connectCalendar() {
  const workspace = db
  try {
    const account = await googleCalendar.connect()
    if (workspace !== db) return
    $('modal').close()
    draw()
    toast('Connected · ' + account)
  } catch (err) {
    if ($('modal').open && $('err')) error(err.message)
    else toast(err.message)
  }
}

const syncingMeetings = new WeakSet()
async function sendBooking(e) {
  if (syncingMeetings.has(e)) return
  const workspace = db
  syncingMeetings.add(e)
  toast('Updating Google Calendar…')
  try {
    const url = await googleCalendar.sync(e)
    if (workspace !== db) return
    e.url = url
    e.synced = e.revision
    if (!save())
      throw Error(
        'Google event saved. Browser storage failed. Save the Meet link before leaving.',
      )
    draw()
    if (!$('modal').open) eventInfo(e.id)
    toast('Google Calendar updated')
  } catch (err) {
    if (workspace !== db) return
    if (!$('modal').open) eventInfo(e.id)
    if ($('editor')?.querySelector('.invitePreview')) error(err.message)
    else toast(err.message)
  } finally {
    syncingMeetings.delete(e)
  }
}
function eventForm(
  type = 0,
  id = -1,
  lead = -1,
  date = page === 3 ? viewDay : today(),
  start = '',
  rep = names()[0],
) {
  if (role === 2) return
  if (syncingMeetings.has(eventById(id)))
    return toast('Google Calendar is updating.')
  let old = eventById(id),
    account = db.list[lead]
  if (account?.owner >= 0) rep = account.owner
  if (!start) {
    let at =
      date === today()
        ? Math.max(540, Math.ceil((minutes(now().slice(11)) + 1) / 15) * 15)
        : 540
    while (
      at < 1380 &&
      db.events.some(
        (e) =>
          e.rep === rep &&
          e.date === date &&
          minutes(e.start) < at + 60 &&
          minutes(e.end) > at,
      )
    )
      at += 15
    if (at >= 1380) {
      date = shift(date, 1)
      at = 540
    }
    start = hhmm(at)
  }
  let e = old || {
    type,
    rep,
    lead,
    date,
    start,
    end: hhmm(Math.min(1439, minutes(start) + 60)),
    title:
      type === 2
        ? 'Focus time'
        : account
          ? account.name + (type === 1 ? ' demo' : ' meeting')
          : '',
    notes: '',
    url: '',
  }
  openForm(
    old
      ? 'Edit booking'
      : type === 2
        ? 'Block time'
        : type === 1
          ? 'New demo'
          : 'New meeting',
    `
 <div class="grid">${pick('type', 'Booking type', eventTypes, e.type)}${role ? pick('rep', 'Employee', people, e.rep) : '<label>Employee<input disabled value="' + people[profileId] + '"></label>'}</div>
 ${field('title', 'Title', e.title, 'text', 'required maxlength="95" placeholder="e.g. Placement team review"')}
 ${field('date', 'Date · ' + zone(), e.date, 'date', 'required min="2000-01-01" max="2099-12-31"')}
 <div class="grid">${field('start', 'Start', e.start, 'time', 'required')}${field('end', 'End', e.end, 'time', 'required')}</div>
 <div id="availability" aria-live="polite"></div>
 <div id="meetingOnly"><label>Linked lead<select name="lead"><option value="-1">No linked lead</option>${db.list
   .filter((l) => role === 2 || mayAssign(l.owner) || l.owner < 0)
   .map(
     (l) =>
       `<option value="${l.id}" ${l.id === e.lead ? 'selected' : ''}>${esc(l.name)}</option>`,
   )
   .join('')}</select></label>
 <section class="googleInvite">
 <div class="row"><b>${svg('calendar-plus')} Google Calendar &amp; Meet</b>${btn('Add contact', 'addMeetingContact()', 'push')}</div>
 ${field('guests', 'Add guests', (e.guests || []).join(', '), 'text', 'maxlength="3000" placeholder="tpo@example.org, guest@example.org"')}
 <label>Agenda for guests<textarea rows="2" maxlength="1200" name="agenda">${esc(e.agenda)}</textarea></label>
 ${field('url', 'Meeting link (optional)', e.url, 'url', 'placeholder="https://meet.google.com/…"')}
 <small>${old?.googleId ? 'Saving will notify guests from ' + esc(old.organizer) : googleCalendar.current() ? 'Create the event and notify guests from ' + esc(googleCalendar.current()) + ', or save locally.' : 'Save first, then open Google Calendar to add a Meet link and send invitations.'}</small>
 </section></div>
 <label>Private CRM notes<textarea rows="2" name="notes">${esc(e.notes)}</textarea></label><small>Private notes stay in this browser.</small>
 `,
    (d) => {
      let value = {
        ...d,
        title: d.title.trim(),
        rep: +(d.rep ?? profileId),
        lead: +d.lead,
        type: +d.type,
        id: old ? id : Math.max(0, ...db.events.map((x) => x.id)) + 1,
      }
      if (
        minutes(value.end) - minutes(value.start) < 15 &&
        value.end > value.start
      )
        return error('Book a minimum of 15 minutes.')
      if (!mayAssign(value.rep))
        return error('Choose an active employee on your team.')
      if (!value.title) return error('Enter a title.')
      let conflict = check()
      if (conflict) return error(conflict)
      try {
        value.guests = value.type === 2 ? [] : invitations.guests(d.guests)
        value.agenda = value.type === 2 ? '' : d.agenda.trim()
        value.startAt = invitations.time(d.date, d.start)
        value.endAt = invitations.time(d.date, d.end)
        value.zone = zone()
      } catch (err) {
        return error(err.message)
      }
      if (value.type === 2) {
        value.lead = -1
        value.url = ''
      }
      if (value.url) {
        try {
          let u = new URL(value.url)
          if (u.protocol !== 'https:' || u.username || u.password) throw Error()
        } catch {
          return error(
            'Use an HTTPS invitation link without login credentials.',
          )
        }
      }
      if (value.type === 1 && value.lead < 0)
        return error('Choose a lead for this demo.')
      if (value.lead >= 0 && db.list[value.lead].owner !== value.rep)
        return error(
          'Choose a lead assigned to this employee. Assign open leads in the pipeline first.',
        )
      let l = db.list[value.lead]
      if (value.type === 1 && l && beforeDemo(l.stage) && !l.verified)
        return error('Verify the lead’s contact before moving it to a demo.')
      if (
        shareAfterSave &&
        connectedAtOpen &&
        connectedAtOpen !== googleCalendar.current()
      )
        return error(
          'Google connection changed or expired. Reconnect and try again.',
        )
      const sync = old?.googleId || (shareAfterSave && googleCalendar.current())
      if (sync) {
        if (
          old?.googleId &&
          (old.rep !== value.rep || (old.type === 2) !== (value.type === 2))
        )
          return error(
            'A synced booking must keep its host and meeting type. Cancel it before blocking time.',
          )
        if (old?.googleId && old.organizer !== googleCalendar.current())
          return error(
            'Connect ' +
              old.organizer +
              ' in Meetings → Google Calendar first.',
          )
        if (!old?.googleId && value.url)
          return error('Clear the existing link to create a new Google Meet.')
        if (
          !confirm(
            value.type === 2
              ? 'Mark this time as busy on ' + googleCalendar.current() + '?'
              : 'Save on ' +
                  googleCalendar.current() +
                  ' and send Calendar updates to guests?',
          )
        )
          return
        value.googleId = old?.googleId || googleCalendar.key()
        value.organizer = googleCalendar.current()
        value.revision = (old?.revision || 0) + 1
      }
      if (value.type === 1 && l && beforeDemo(l.stage)) move(l, 3)
      if (l && value.type === 1) l.lastTouch = now()
      if (old) Object.assign(old, value)
      else db.events.push(value)
      chooseDate(value.date)
      if (role) {
        who = value.rep
        if (dept !== teamOf(who)) dept = -1
      }
      if (page !== 3) mode = 'week'
      page = 3
      const saved = commit(
        old
          ? 'Booking updated'
          : value.type === 2
            ? 'Time blocked'
            : 'Meeting scheduled',
      )
      if (sync) {
        if (!saved) return toast('Storage unavailable. Google was not updated.')
        sendBooking(old || value)
      } else if (value.type !== 2 && (shareAfterSave || value.guests.length))
        eventInfo(value.id)
    },
    old ? 'Save changes' : type === 2 ? 'Block time' : 'Save booking',
  )
  let form = $('editor'),
    f = form.elements
  let shareAfterSave = false
  const connectedAtOpen = googleCalendar.current()
  const share = document.createElement('button')
  share.type = 'submit'
  if (old?.googleId) f.url.readOnly = true
  share.className = 'meetSetup'
  form.append(share)
  form.addEventListener(
    'submit',
    (event) => {
      shareAfterSave = event.submitter === share
    },
    true,
  )
  function check() {
    let d = Object.fromEntries(new FormData(form)),
      r = +(d.rep ?? profileId)
    $('meetingOnly').hidden = d.type === '2'
    f.url.disabled = d.type === '2'
    share.hidden =
      !!old?.googleId || (f.url.disabled && !googleCalendar.current())
    share.textContent = f.url.disabled
      ? 'Block on Google'
      : googleCalendar.current()
        ? 'Create Meet & invite'
        : 'Save & set up Meet'
    form.querySelector('button.primary').textContent = old?.googleId
      ? old.type === 2
        ? 'Update Google block'
        : 'Save & notify guests'
      : old
        ? 'Save changes'
        : d.type === '2'
          ? 'Block time'
          : 'Save booking'
    let conflict = db.events.find(
      (x) =>
        x.id !== id &&
        x.rep === r &&
        x.date === d.date &&
        x.start < d.end &&
        x.end > d.start,
    )
    let issue =
      d.start >= d.end
        ? 'End time must be later on the same day.'
        : conflict
          ? people[r] +
            ' is busy from ' +
            clock(conflict.start) +
            ' to ' +
            clock(conflict.end) +
            ' (' +
            conflict.title +
            ').'
          : ''
    $('availability').textContent =
      issue || people[r] + ' has no conflicting CRM booking.'
    $('availability').className = issue ? 'danger' : 'good'
    $('err').textContent = ''
    return issue
  }
  f.start.onchange = () => {
    if (f.start.value) {
      f.end.value = hhmm(Math.min(1439, minutes(f.start.value) + 60))
      check()
    }
  }
  f.lead.onchange = () => {
    let l = db.list[+f.lead.value]
    if (l) {
      if (role && l.owner >= 0) f.rep.value = l.owner
      if (!f.title.value)
        f.title.value = l.name + (f.type.value === '1' ? ' demo' : ' meeting')
    }
    check()
  }
  f.type.onchange = check
  form.oninput = check
  check()
}
function eventInfo(id) {
  let e = eventById(id),
    l = db.list[e.lead]
  openForm(
    e.title,
    `<div class="line"><b>${dateLine(e)}</b> · ${zone()}<p>${people[e.rep]} · ${eventTypes[e.type]} ${l ? ' · ' + esc(l.name) : ''}</p></div><p class="line">${esc(e.notes) || 'No notes yet.'}</p>
 ${e.type !== 2 ? invitationPanel(e) : e.googleId ? `<small>Google Calendar · ${esc(e.organizer)} · ${e.synced === e.revision ? 'Synced' : 'Update pending'}</small>${role !== 2 && e.synced !== e.revision ? btn('Retry Google sync', 'modal.close();sendBooking(eventById(' + e.id + '))') : ''}` : role === 2 ? '' : `<a class="button" target="_blank" rel="noopener noreferrer" href="${esc(invitations.calendarUrl(inviteData(e)))}">Open Google Calendar draft</a>`}
 <div class="row line">${e.type === 1 && l?.owner === e.rep && e.date + 'T' + e.start <= now() ? completeDemoAction(l) : ''}${e.url || e.type === 2 ? join(e) : btn('Practice room', 'practice(' + id + ')')}${action('download', 'Calendar file (.ics)', 'exportBooking(' + id + ')')}${e.url ? action('copy', 'Copy link', 'copyText(eventById(' + id + ').url)') : ''}${role === 2 ? '' : action('pencil', 'Edit', 'eventForm(0,' + id + ')')}${l && role !== 2 && l.owner === e.rep ? action('phone', 'Log call', 'callForm(' + e.lead + ')') : ''}</div>
 ${role !== 2 ? action('trash-2', 'Remove booking', 'removeMeeting(' + id + ')', 'ghost danger') : ''}`,
  )
}
function addMeetingContact() {
  const f = $('editor').elements
  const email = db.list[+f.lead.value]?.email
  if (!email)
    return error(
      'Select a lead with a contact email or enter the guest address.',
    )
  try {
    f.guests.value = invitations.guests(f.guests.value + ',' + email).join(', ')
    $('err').textContent = ''
  } catch (err) {
    error(err.message)
  }
}
function inviteData(e) {
  return {
    ...e,
    guests: e.guests || [],
    zone: e.zone || zone(),
    startAt: e.startAt || invitations.time(e.date, e.start),
    endAt: e.endAt || invitations.time(e.date, e.end),
  }
}
function invitationPanel(e) {
  const invite = inviteData(e)
  return `<section class="googleInvite"><b>Invitation details</b>
    <p class="invitePreview">${esc(invitations.text(invite))}</p>
    <small>Guests · ${esc(invite.guests.join(', ') || 'None added')}</small>
    <div class="row">${action('copy', 'Copy invitation', 'copyText(invitations.text(inviteData(eventById(' + e.id + '))))')}
    ${role === 2 || e.googleId ? '' : `<a class="button primary" target="_blank" rel="noopener noreferrer" href="${esc(invitations.calendarUrl(invite))}">Open Google Calendar ${svg('arrow-up-right', 15)}</a>`}</div>
    ${
      e.googleId
        ? `<small>Organizer · ${esc(e.organizer)} · ${e.synced === e.revision ? 'Synced' : 'Update pending'}</small>
    ${role !== 2 && e.synced !== e.revision ? btn('Retry Google sync', 'modal.close();sendBooking(eventById(' + e.id + '))') : ''}`
        : role === 2
          ? ''
          : `<small>Opens a new draft. Confirm the host account and guests, ${e.url ? '' : 'choose Add Google Meet video conferencing, '}then save and send in Google. For changes, edit the existing event in Google Calendar.</small>
    ${!e.url ? action('link', 'Paste Meet link', 'attachMeet(' + e.id + ')') : ''}`
    }
    </section>`
}
function attachMeet(id) {
  const e = eventById(id)
  if (role === 2 || !e || !mayAssign(e.rep) || e.type === 2) return
  openForm(
    'Add Google Meet link',
    field(
      'url',
      'Link from Google Calendar',
      '',
      'url',
      'required placeholder="https://meet.google.com/abc-defg-hij"',
    ),
    (d) => {
      const url = new URL(d.url)
      if (
        url.origin !== 'https://meet.google.com' ||
        url.username ||
        url.password ||
        !/^\/[a-z]+-[a-z]+-[a-z]+\/?$/i.test(url.pathname)
      )
        return error('Paste the Google Meet joining link from your event.')
      e.url = url.origin + url.pathname
      commit('Meet link saved')
      eventInfo(id)
    },
    'Save link',
  )
}
async function removeMeeting(id) {
  const booking = eventById(id)
  if (
    role === 2 ||
    !booking ||
    !mayAssign(booking.rep) ||
    syncingMeetings.has(booking)
  )
    return
  if (booking.googleId) {
    if (!confirm('Cancel this Google Calendar meeting and notify guests?'))
      return
    const workspace = db
    syncingMeetings.add(booking)
    try {
      await googleCalendar.sync(booking, true)
      if (workspace !== db) return
      db.events = db.events.filter((e) => e.id !== id)
      commit('Meeting cancelled')
    } catch (err) {
      toast(err.message)
    } finally {
      syncingMeetings.delete(booking)
    }
    return
  }
  if (
    role !== 2 &&
    confirm(
      'Remove this CRM booking? The lead stays in its current stage. Cancel any Google Calendar event separately.',
    )
  ) {
    db.events = db.events.filter((e) => e.id !== id)
    commit('Booking removed')
  }
}
function practice(id) {
  let e = eventById(id)
  openForm(
    e.title,
    `<div class="practice"><div class="avatar">${people[e.rep]
      .split(' ')
      .map((n) => n[0])
      .join(
        '',
      )}</div><strong>${people[e.rep]}</strong><small>Practice room · No audio or video connection</small></div><label>Meeting notes<textarea rows="4" name="notes" ${role === 2 ? 'readonly' : ''}>${esc(e.notes)}</textarea></label>${role === 2 ? '' : action('link', 'Add a live link', 'eventForm(0,' + id + ')', 'ghost')}`,
    (d) => {
      if (role === 2) return $('modal').close()
      e.notes = d.notes
      commit('Meeting notes saved')
    },
    role === 2 ? 'Leave' : 'Save notes & leave',
  )
}
async function copyText(t) {
  try {
    await navigator.clipboard.writeText(t)
    if ($('modal').open) $('err').textContent = 'Copied'
    else toast('Copied')
  } catch {
    openForm('Copy manually', '<textarea readonly>' + esc(t) + '</textarea>')
    $('editor').querySelector('textarea').select()
  }
}
function demos() {
  const upcoming = events().filter((e) => e.type === 1 && !ended(e)),
    ids = new Set(upcoming.map((e) => e.lead))
  const accounts = visible()
  const scheduled = h ? [] : accounts.filter((l) => l.stage === 3)
  const need = accounts.filter(
    (l) =>
      ((h && l.stage === 3) || (l.stage !== 0 && beforeDemo(l.stage))) &&
      !ids.has(l.id),
  )
  return (
    heading(
      'Demos',
      'Walkthroughs',
      scope() +
        (role === 2
          ? ''
          : action(
              'calendar-plus',
              'Schedule demo',
              'eventForm(1)',
              'primary',
            )),
    ) +
    `<div class="grid metrics">${metric('Scheduled demos', upcoming.length, 'Upcoming or in progress')}${metric('To be scheduled', need.length, h ? 'Follow-up through demo stage' : 'Before a demo is booked')}</div>` +
    (scheduled.length
      ? panel(
          'Demo follow-up',
          '<p>After the demo, confirm the student count to calculate the annual price.</p>' +
            scheduled
              .map(
                (l) =>
                  `<div class="row line demoRow"><div class="grow">${linkTo(esc(l.name), 'detail(' + l.id + ')')}<small>${repName(l.owner)} · ${ids.has(l.id) ? 'On the calendar' : 'No upcoming slot'}</small></div>${!ids.has(l.id) && role !== 2 ? action('calendar-plus', 'Schedule', 'eventForm(1,-1,' + l.id + ')') : ''}${completeDemoAction(l)}</div>`,
              )
              .join(''),
        )
      : '') +
    panel(
      'Scheduled demos',
      upcoming.map(agendaEntry).join('') || empty('No upcoming demos'),
      action('calendar-days', 'Meetings', 'navigate(3)'),
    ) +
    panel(
      'To be scheduled',
      need
        .map(
          (l) => `<div class="row line demoRow">
        <div class="grow">${linkTo(esc(l.name), 'detail(' + l.id + ')')}<small>${repName(l.owner)}</small></div>
        ${badge(l.stage)}${role === 2 ? '' : action('calendar-plus', 'Schedule', 'eventForm(1,-1,' + l.id + ')')}
      </div>`,
        )
        .join('') || empty('No pending demos'),
    )
  )
}
function exportBooking(id) {
  const e = eventById(id)
  const text = (value) =>
    String(value)
      .replace(/\\/g, '\\\\')
      .replace(/\r?\n/g, '\\n')
      .replace(/[,;]/g, (s) => '\\' + s)
  const stamp = (d) => d.toISOString().replace(/[:-]/g, '').split('.')[0] + 'Z'
  const asUtc = (t) => stamp(new Date(e.date + 'T' + t + ':00'))
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AIVI//Revenue OS//EN',
    'BEGIN:VEVENT',
    'UID:' + product + '-' + e.id + '-' + e.date + '@revenue-os.local',
    'DTSTAMP:' + stamp(new Date()),
    'DTSTART:' + asUtc(e.start),
    'DTEND:' + asUtc(e.end),
    'SUMMARY:' + text(e.title),
    'TRANSP:OPAQUE',
    'DESCRIPTION:' +
      text(
        people[e.rep] + ' · ' + titleProduct() + (e.url ? '\n' + e.url : ''),
      ),
  ]
  if (e.url) lines.push('URL:' + new URL(e.url).href)
  lines.push('END:VEVENT', 'END:VCALENDAR')
  const bytes = new TextEncoder()
  const fold = (line) => {
    let part = '',
      output = ''
    for (let char of line) {
      if (bytes.encode(part + char).length > 74) {
        output += part + '\r\n'
        part = ' '
      }
      part += char
    }
    return output + part
  }
  const url = URL.createObjectURL(
    new Blob([lines.map(fold).join('\r\n') + '\r\n'], {
      type: 'text/calendar;charset=utf-8',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = product + '-' + e.date + '-' + id + '.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

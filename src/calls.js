// Call reports follow the employee credited at the time of the call.
// Current ownership controls who can edit the lead.
// Calls are append-only. Rebuild on workspace replacement and index only
// the new rows on a normal save, including calls logged for a previous day.
let callIndex
function indexCalls() {
  const logs = db.logs
  if (callIndex?.logs !== logs || callIndex.length > logs.length) {
    callIndex = {
      logs,
      length: 0,
      byDay: new Map(),
      newest: new Map(),
      byLead: new Map(),
      samples: {},
      entries: [],
    }
    lastCalls = new Map()
  }
  if (callIndex.length === logs.length) return
  const { byDay, byLead, samples, entries } = callIndex
  callIndex.weeks = null
  for (let i = callIndex.length; i < logs.length; i++) {
    const c = logs[i],
      date = c.time.slice(0, 10)
    if (!byDay.has(date)) byDay.set(date, [])
    if (!byLead.has(c.id)) byLead.set(c.id, [])
    byDay.get(date).push(c)
    callIndex.newest.delete(date)
    byLead.get(c.id).push(c)
    if (c.note === 'Sample outreach' && !('person' in c)) {
      const rows = (samples[date] ??= [])
      rows.push(c.id, c.rep, minutes(c.time.slice(11)), c.out)
    } else entries.push(c)
    const last = lastCalls.get(c.id)
    if (
      !last ||
      last.time < c.time ||
      (last.time === c.time && c.note !== 'Sample outreach')
    )
      lastCalls.set(c.id, c)
  }
  callIndex.length = logs.length
}
// Apply current role and geography on every read, never cache scoped results.
function callsBetween(start, end) {
  const calls = []
  for (const [date, rows] of callIndex.byDay) {
    if (date < start || date > end) continue
    for (const c of rows)
      if (inScope(c.rep) && matchesLocation(c)) calls.push(c)
  }
  return calls
}
function weeklyCalls() {
  const date = today()
  if (callIndex.weeks && callIndex.weekDate === date) return callIndex.weeks
  const weeks = new Map(),
    base = Date.parse(date)
  for (const [d, rows] of callIndex.byDay) {
    const index = 11 - Math.floor((base - Date.parse(d)) / 604800000)
    if (index < 0 || index > 11) continue
    for (const log of rows) {
      if (!weeks.has(log.id)) weeks.set(log.id, Array(12).fill(0))
      weeks.get(log.id)[index]++
    }
  }
  callIndex.weekDate = date
  callIndex.weeks = weeks
  return weeks
}
let callFilter = 0
function viewCalls(filter) {
  navigate(2)
  callFilter = filter
  $('callFilter').value = filter
  refreshLogs()
}
function matchingCalls(c) {
  if (callFilter === 1) return c.filter((x) => connectedOut(x.out))
  if (callFilter === 2) return c.filter((x) => x.out === 4)
  if (callFilter === 3) return c.filter((x) => x.out < 2)
  return c
}
const logButton = () =>
  role === 2 ? '' : action('phone-call', 'Log call', 'pickCall()', 'primary')
const matchesLocation = (c) => {
  const l = db.list[c.id]
  return (
    l && (!region || region === area(l)) && (!channel || channel === l.partner)
  )
}
// Only the log and Recent calls require reverse chronological order.
function rangeCalls() {
  const [start, end] = dateRange()
  const { byDay, newest } = callIndex
  const calls = []
  for (const d of [...byDay.keys()].sort().reverse()) {
    if (d < start || d > end) continue
    if (!newest.has(d))
      newest.set(
        d,
        byDay
          .get(d)
          .slice()
          .reverse()
          .sort((a, b) => b.time.localeCompare(a.time)),
      )
    for (const c of newest.get(d))
      if (inScope(c.rep) && matchesLocation(c)) calls.push(c)
  }
  return calls
}
function callPreview(l, full = false) {
  const c = lastCalls.get(l.id)
  if (!c) return full ? '<p>No calls recorded yet.</p>' : ''
  return `<button type="button" class="plain callPreview" onclick="thread(${l.id})"><small>${svg('phone', 12)} ${outcomes()[c.out]} · ${dayOf(c.time)} ${svg('chevron-right', 13)}</small><span>${esc(noteText(c))}</span>${full ? '<small>View call history</small>' : ''}</button>`
}
function thread(id) {
  const l = db.list[id]
  const accessible = visible().includes(l)
  const calls = (callIndex.byLead.get(id) || [])
    .filter((c) => accessible || inScope(c.rep))
    .reverse()
    .sort((a, b) => b.time.localeCompare(a.time))
  openForm(
    'Call history · ' + l.name,
    `<div class="row line">${badge(l.stage)} ${esc(l.contact)} ${repName(l.owner)}</div><div class="row">${visible().includes(l) ? btn('Lead details', 'detail(' + id + ')') + (role === 2 ? '' : logAction(id)) : ''}</div><div id="callThread"></div>`,
  )
  let offset = 0
  function more() {
    const rows = calls.slice(offset, offset + 20)
    offset += rows.length
    $('callThread').querySelector('button')?.remove()
    $('callThread').insertAdjacentHTML(
      'beforeend',
      rows
        .map(
          (c) =>
            `<article class="line callEntry"><small>${niceDate(c.time)} · ${c.time.slice(0, 4)} · ${esc(c.by || repName(c.rep))}</small><h3>${outcomes()[c.out]} ${c.stage != null ? badge(+c.stage) : ''}</h3><small>${esc(c.person || l.contact)}</small><p>${esc(noteText(c))}</p>${c.next ? 'Next · ' + esc(c.next) : ''}${c.due ? '<small>Callback set for ' + niceDate(c.due) + '</small>' : ''}</article>`,
        )
        .join('') || empty('No calls yet'),
    )
    if (offset < calls.length) {
      const button = document.createElement('button')
      button.type = 'button'
      button.onclick = more
      button.textContent = 'Older calls'
      $('callThread').append(button)
    }
  }
  more()
}
function pickCall() {
  openForm(
    'Log call',
    `<input id="callLookup" aria-label="Find a lead" type="search" placeholder="Search by ${h ? 'company' : 'college'}, name or phone"><div id="callChoices" class="stack"></div>`,
  )
  const input = $('callLookup')
  const list = snapshot().sort(
    (a, b) =>
      Number(active(b)) - Number(active(a)) ||
      Number(b.owner >= 0) - Number(a.owner >= 0) ||
      (a.due || 'z').localeCompare(b.due || 'z'),
  )
  input.oninput = () => {
    $('callChoices').innerHTML =
      list
        .filter((l) =>
          [l.name, l.contact, displayPhone(l)]
            .join(' ')
            .toLowerCase()
            .includes(input.value.trim().toLowerCase()),
        )
        .slice(0, 25)
        .map(
          (l) =>
            `<button type="button" onclick="callForm(${l.id})"><span class="grow">${esc(l.name)}<small>${esc(l.contact) || 'No contact'} · ${repName(l.owner)}</small></span>${badge(l.stage)}</button>`,
        )
        .join('') || empty('No matching leads in this view')
  }
  input.oninput()
  input.focus()
}
function quickOutcome(value) {
  const f = $('editor').elements
  f.out.value = value
  f.out.onchange()
}
function callForm(id) {
  const l = db.list[id],
    last = lastCalls.get(id)
  if (role === 2 || !visible().includes(l)) return thread(id)
  const buttons = [
    [7, 'Call back', 'phone-call', '#ffba82'],
    [4, h ? 'Walkthrough booked' : 'Demo booked', 'calendar-check', '#84dfbf'],
    [2, h ? 'Scan complete' : 'Pitch given', 'check', '#a8c6ff'],
    [0, 'No answer', 'phone', '#d3c9ed'],
    [1, 'Busy', 'clock', '#f1d586'],
    [5, 'Not interested', 'x', '#ff9f98'],
  ]
  const future = l.due && l.due > now() ? l.due : ''
  const details = `<details class="callMeta" ${l.verified ? '' : 'open'}><summary>${esc(l.contact) || 'Add contact'} · ${esc(displayPhone(l)) || 'No phone'} <span>Contact & time</span></summary>
  <div class="grid">${field('person', h ? 'Spoken with' : 'TPO or contact', l.contact, 'text', 'maxlength="120"')}${field('time', 'Call happened at', now(), 'datetime-local', 'required max="' + now() + '"')}</div>
  ${l.verified ? '' : field('phone', 'Contact phone', l.phone, 'tel') + '<label class="row"><input type="checkbox" name="verify">I verified this contact and phone number</label>'}
  ${last ? '<div class="lastNote"><small>Last call · ' + niceDate(last.time) + '</small>' + esc(noteText(last)) + '</div>' : ''}</details>`
  openForm(
    'Log call · ' + l.name,
    `${details}
   ${role && l.owner < 0 ? pick('owner', 'Assign employee', people, -1, 'Choose employee') : ''}
   <h3>How did the call go?</h3>
   <div class="outcomeGrid">${buttons.map(([code, title, glyph, tone]) => `<button type="button" style="--tone:${tone}" data-outcome="${code}" aria-pressed="false" onclick="quickOutcome(${code})">${svg(glyph, 16)}${title}</button>`).join('')}</div>
   <div class="grid callSelectors">${pick('out', 'Call result', outcomes(), -1, 'All outcomes')}<label>Stage after call${stageMenu('stage', l.stage)}</label></div>
   ${quoteFields()}<label>Discussion <textarea name="note" maxlength="2000" rows="2" placeholder="What did they say? (optional)"></textarea></label>
   <div id="callbackFields"><div class="row"><strong>Next callback</strong><small id="reminderHint" class="push"></small></div>
   <div class="row snoozeOptions">${[1, 24, 72].map((n, i) => btn(['In 1 hour', 'Tomorrow', 'In 3 days'][i], 'setReminder(' + n + ')')).join('')}${btn('Clear', 'setReminder(0)')}</div>
   ${monthButtons()}
   <input aria-label="Next callback" name="due" type="datetime-local" value="${esc(future)}"></div>
   <details class="moreCall"><summary>Add next step</summary>${field('next', 'Next step', '', 'text', 'maxlength="240" placeholder="e.g. Share pricing by Friday"')}</details>
   <div id="callSummary" class="line" aria-live="polite"></div>`,
    (d) => {
      const out = +d.out,
        s = +d.stage
      if (out < 0) return error('Choose an outcome.')
      const owner = +(d.owner ?? (l.owner < 0 ? profileId : l.owner))
      if (!mayAssign(owner)) return error('Choose an active employee to receive this lead.')
      const verify = !!d.verify
      if (!l.verified) $('editor').querySelector('.callMeta').open = true
      if (
        verify &&
        (!d.person.trim() || d.phone.replace(/\D/g, '').length < 10)
      )
        return error(
          'Add the contact name and a phone number with at least 10 digits.',
        )
      if (
        ((s && s !== 7) || (connectedOut(out) && out !== 5)) &&
        !l.verified &&
        !verify
      )
        return error(
          'Verify the contact above before advancing. You can also use a LinkedIn profile in Edit contact.',
        )
      if (d.time > now()) return error('Choose a time that has already passed.')
      const backdated = last && last.time > d.time
      if (
        !backdated &&
        isOpenStage(s) &&
        d.due &&
        d.due <= d.time &&
        d.due !== l.due
      )
        return error('Set the callback after the call took place.')
      if (
        !backdated &&
        s !== l.stage &&
        isWonStage(l.stage) &&
        !isWonStage(s) &&
        !confirm('Reopen this booked deal? It will leave booked revenue.')
      )
        return
      if (!backdated) {
        if (missingCallback(s, d.due)) return error('Choose a future callback time for Follow up later.')
        if (!h && out === 4 && s !== 3 && !(s === l.stage && quoteStage(s)))
          return error(
            'Choose Demo scheduled for a booking. Confirm pricing after the demo.',
          )
        if (!h && out === 15 && !quoteStage(s))
          return error('Choose Demo completed or a later stage.')
        showQuote(l, quoteDestination(s, out))
        if (!applyQuote(l)) return
        if (verify)
          Object.assign(l, {
            contact: d.person.trim(),
            phone: d.phone.trim(),
            verified: true,
          })
        l.owner = owner
        if (s === deferredStage) l.callbackNote = d.next.trim() || d.note.trim().slice(0, 240) || l.callbackNote || ''
        l.due = d.due
        move(l, s)
        l.lastTouch = d.time
      }
      db.logs.push({
        id,
        rep: owner,
        by: profileName(),
        person: d.person.trim(),
        out,
        stage: s,
        note: d.note.trim(),
        time: d.time,
        next: d.next.trim(),
        due: backdated ? '' : l.due,
      })
      commit(
        backdated
          ? 'Earlier call added to history'
          : l.due
            ? 'Callback set for ' + niceDate(l.due)
            : 'Call saved · ' + stages[s],
      )
      if (!backdated && out === 4 && (s === 3 || quoteStage(s)))
        offerMeeting(id)
      else if (page === 4 && focusSet) focusCurrentCallback()
    },
    'Save call',
  )
  const f = $('editor').elements
  $('modal').classList.add('quickCall')
  const summary = $('callSummary'),
    footer = document.createElement('div')
  footer.className = 'postCallFooter'
  summary.before(footer)
  footer.append(
    summary,
    $('err'),
    $('editor').querySelector(':scope > button.primary'),
  )
  let manual = false
  f.due.oninput = () => {
    manual = true
  }
  f.out.onchange = () => {
    const result = +f.out.value
    if (!manual) {
      const n = { 0: 1, 1: 1, 7: 24 }[result]
      f.due.value = future || (n ? day(new Date(Date.now() + n * 3600000)) : '')
    }
    for (const el of $('editor').querySelectorAll('[data-outcome]'))
      el.setAttribute('aria-pressed', String(+el.dataset.outcome === result))
    let stage =
      [
        l.stage,
        l.stage,
        1,
        2,
        3,
        7,
        l.stage,
        l.stage === 0 ? 1 : l.stage,
        8,
        5,
        9,
        4,
        10,
        11,
        6,
        demoCompleteStage,
      ][+f.out.value] ?? l.stage
    if (
      ([2, 3].includes(result) || (!h && [4, 15].includes(result))) &&
      stageOrder().indexOf(l.stage) > stageOrder().indexOf(stage)
    )
      stage = l.stage
    if (h && +f.out.value === 7 && beforeDemo(l.stage)) stage = 3
    f.stage.value = stage
    summarize()
    if (result === 15 && !h && !$('quote').hidden)
      $('quote').scrollIntoView({
        block: 'nearest',
        behavior: reduced() ? 'instant' : 'smooth',
      })
  }
  // A historical note never modifies today's quote. Routine calls on
  // legacy accounts may still be logged without repricing the account.
  function quoteDestination(s, out) {
    return out !== 4 && (out === 15 || s !== l.stage) ? s : null
  }
  function summarize() {
    const s = +f.stage.value,
      older = last && last.time > f.time.value
    showQuote(l, older ? null : quoteDestination(s, +f.out.value))
    $('reminderHint').textContent = manual
      ? ''
      : future
        ? 'Existing reminder'
        : f.due.value
          ? 'Suggested time'
          : l.due
            ? 'Previous reminder due'
            : ''
    $('callbackFields').hidden = older || !isOpenStage(s)
    $('callSummary').innerHTML =
      `<div class="row">${outcomes()[+f.out.value] || 'Current stage'} ${svg('arrow-right', 14)} ${badge(s)}</div><small>${older ? 'Earlier call · this entry will only update call history.' : !isOpenStage(s) ? 'The callback reminder will be cleared.' : f.due.value ? 'Callback · ' + niceDate(f.due.value) : 'No callback scheduled'}</small>`
  }
  $('editor').oninput = summarize
  summarize()
}
function setReminder(n) {
  $('editor').elements.due.value = n
    ? day(new Date(Date.now() + n * 3600000))
    : ''
  $('editor').elements.due.dispatchEvent(new Event('input', { bubbles: true }))
}
let callRows = [],
  callQuery = ''
// Search text belongs to the current result set. Sample records with the
// same lead, rep and outcome share the same text across hundreds of days.
const sampleSearch = new Map()
function filterCallRows() {
  const text = callQuery.trim().toLowerCase()
  const rows = matchingCalls(callRows)
  if (!text) return rows
  const labels = outcomes()
  return rows.filter((c) => {
    const sample = c.note === 'Sample outreach' && !c.person && !c.by && !c.next
    const key = sample && c.id + '/' + c.rep + '/' + c.out
    let value = sample && sampleSearch.get(key)
    if (!value) {
      const lead = db.list[c.id]
      value = [
        lead.name,
        c.person || lead.contact,
        repName(c.rep),
        c.by,
        noteText(c),
        c.next,
        labels[c.out],
      ]
        .join(' ')
        .toLowerCase()
      if (sample) sampleSearch.set(key, value)
    }
    return value.includes(text)
  })
}
function callSearch(c) {
  sampleSearch.clear()
  callRows = c
  return `<div class="row logSearch"><input id="logQuery" value="${esc(callQuery)}" type="search" aria-label="Search calls" placeholder="Find a lead, contact or discussion" oninput="logPage=0;refreshLogs()"><select id="callFilter" aria-label="Call result" onchange="callFilter=+this.value;logPage=0;refreshLogs()">${opts(['All calls', 'Connected', h ? 'Walkthroughs booked' : 'Demos booked', 'No answer or busy'], callFilter)}</select>${region || channel ? btn('Clear location and partner filters', "region=channel='';draw()") : ''}</div><div id="logResults">${logRows(filterCallRows())}</div>`
}
function refreshLogs() {
  callQuery = $('logQuery').value
  $('logResults').innerHTML = logRows(filterCallRows())
}

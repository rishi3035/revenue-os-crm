// Stage and outcome IDs are stored in browser data. Append new IDs without
// renumbering any previous meetings, pipeline stages or call outcomes.
const demoCompleteStage = 12
const studentRatePaise = 20000
const studentPriceLabel = () => money(studentRatePaise / 100) + ' + GST'
const quoteStage = (s) =>
  !h && [demoCompleteStage, 5, 9, 4, 10, 11, 6].includes(s)
function validCount(students, rate = studentRatePaise) {
  return (
    Number.isSafeInteger(students) &&
    students > 0 &&
    Number.isSafeInteger(rate) &&
    rate > 0 &&
    Number.isSafeInteger(students * rate)
  )
}
function priced(l) {
  return (
    quoteStage(l.stage) &&
    Number.isSafeInteger(l.ratePaise) &&
    (isWonStage(l.stage) || l.ratePaise === studentRatePaise) &&
    validCount(l.students, l.ratePaise)
  )
}
function dealPaise(l) {
  if (priced(l)) return l.students * l.ratePaise
  // Preserve historical sales that were booked using plan values. Open
  // colleges without a confirmed count do not contribute a plan estimate.
  return h || isWonStage(l.stage) ? plans[l.plan] * 100 : 0
}
const dealValue = (l) => dealPaise(l) / 100
function dealLabel(l) {
  const value = dealValue(l)
  if (!value) return 'Pending'
  return (
    money(value) +
    (priced(l) && l.ratePaise === studentRatePaise ? ' + GST' : '')
  )
}
const studentTotal = (rows) => rows.reduce((n, l) => n + l.students, 0)
function quoteFields() {
  if (h) return ''
  return `<label class="row" id="demoCheck" hidden><input id="demoDone" type="checkbox" disabled>I confirm the demo is complete</label>
  <fieldset id="quote" hidden disabled>
    <legend>Annual student pricing</legend>
    <p class="rate">${studentPriceLabel()} per student per year</p>
    ${field('students', 'Students to onboard', '', 'number', 'required step="1" min="1" inputmode="numeric" placeholder="e.g. 500"')}
    <div class="row"><span>Annual amount before GST</span><output class="push" id="annualValue" aria-live="polite"></output></div>
    <small>GST pending · Tax is excluded from the annual amount.</small>
  </fieldset>`
}
function showQuote(l, stage) {
  const group = $('quote')
  if (!group) return
  // Saving other details or moving Paid → Closed must not reprice an old sale.
  const historical =
    isWonStage(l.stage) && isWonStage(stage) && l.ratePaise !== studentRatePaise
  const needed = quoteStage(stage) && !historical
  const skip = needed && stage !== demoCompleteStage && !quoteStage(l.stage)
  const done = $('demoDone')
  $('demoCheck').hidden = done.disabled = !skip
  done.required = skip
  if (!skip) done.checked = false
  group.hidden = group.disabled = !needed || (skip && !done.checked)
  if (group.disabled) return
  const input = $('editor').elements.students
  if (group.dataset.lead !== String(l.id)) {
    input.value = l.students ?? ''
    group.dataset.lead = l.id
  }
  const count = input.valueAsNumber
  $('annualValue').textContent = validCount(count)
    ? money((count * studentRatePaise) / 100)
    : '—'
}
function applyQuote(l) {
  if (h) return true
  if ($('demoDone').required && !$('demoDone').checked) {
    error('Confirm that the demo is complete before advancing.')
    return false
  }
  if ($('quote').disabled) return true
  const count = $('editor').elements.students.valueAsNumber
  if (!validCount(count)) {
    error('Enter a positive whole number of students.')
    return false
  }
  l.students = count
  l.ratePaise = studentRatePaise
  return true
}
const canCompleteDemo = (l) =>
  !h && l?.stage === 3 && l.verified && l.owner >= 0 && inScope(l.owner)
function completeDemoAction(l) {
  if (!canCompleteDemo(l)) return ''
  return action(
    'circle-check',
    'Complete demo',
    'completeDemo(' + l.id + ')',
    'primary',
  )
}
function completeDemo(id) {
  const l = db.list[id]
  if (!canCompleteDemo(l)) return
  openForm(
    'Complete demo',
    `<h3>${esc(l.name)}</h3><p>Confirm the number of students after the demo to save this college’s annual price.</p>` +
      quoteFields(),
    () => {
      if (!applyQuote(l)) return
      move(l, demoCompleteStage)
      l.lastTouch = now()
      commit('Demo completed · ' + dealLabel(l) + ' per year')
    },
    'Confirm pricing',
  )
  const form = $('editor')
  form.oninput = () => showQuote(l, demoCompleteStage)
  form.oninput()
  form.elements.students.focus({ preventScroll: true })
}
function studentBreakdown(l) {
  if (h) return ''
  if (priced(l))
    return `<p class="quoteLine">${currencyFormat.format(l.students)} ${l.students === 1 ? 'student' : 'students'} × ${money(l.ratePaise / 100)} per year = <b>${money(dealValue(l))}</b>${l.ratePaise === studentRatePaise ? ' · GST pending' : ' · Historical booking'}</p>`
  if (isWonStage(l.stage))
    return '<p>Historical booking at the original plan price.</p>'
  return `<p class="quoteLine">${studentPriceLabel()} per student per year · ${quoteStage(l.stage) ? 'Edit details to confirm the student count.' : 'Confirm the student count after the demo.'}</p>`
}
function projections(ls) {
  return ls.filter((l) => priced(l) && active(l))
}
function showPricing(won) {
  const rows = won ? trend.accounts.filter(priced) : projections(snapshot())
  openForm(
    won ? 'Booked students · ' + rangeLabels[trendRange] : 'Open annual quotes',
    `<p>${currencyFormat.format(studentTotal(rows))} students · ${money(sum(rows))} a year</p>
    <p>Only confirmed student prices are included. GST is pending and excluded from totals. ${won ? 'Paid and closed sales count once.' : 'Open quotes stay in the pipeline until Paid or Closed.'}</p>` +
      (rows.length
        ? table(
            'College|Employee|Students|Fee / student|Annual value',
            rows
              .map((l) =>
                tr(
                  linkTo(esc(l.name), 'detail(' + l.id + ')'),
                  repName(l.owner),
                  currencyFormat.format(l.students),
                  money(l.ratePaise / 100),
                  money(dealValue(l)),
                ),
              )
              .join(''),
          )
        : empty('No matching colleges with student pricing yet.')),
  )
}

// Visits are separate from call outcomes and stay with the employee who
// logged them, even if a linked account changes hands.
const visitKinds = ['Field visit', 'Client visit']
function visitsOn(date = today()) {
  return (db.visits || [])
    .filter(
      (v) =>
        v.date === date &&
        inScope(v.rep) &&
        ((!region && !channel) ||
          (v.lead >= 0 && matchesLocation({ id: v.lead }))),
    )
    .sort((a, b) => a.time.localeCompare(b.time))
}
function visitForm(id = -1, lead = -1) {
  if (role) return
  const old = db.visits?.find((v) => v.id === id && v.rep === profileId)
  if (id >= 0 && !old) return
  const v = old || {
    date: today(),
    time: now().slice(11, 16),
    kind: 1,
    lead,
    done: false,
  }
  const leads = db.list
    .filter((l) => l.owner === profileId || l.id === old?.lead)
    .sort((a, b) => a.name.localeCompare(b.name))
  openForm(
    old ? 'Edit visit' : 'Log field or client visit',
    `<p>${esc(profileName())} · ${dayOf(v.date)}</p>
    <div class="grid">${pick('kind', 'Visit type', visitKinds, v.kind)}${pick('status', 'Status', ['Planned', 'Completed'], v.done ? 1 : 0)}</div>
    <label>${h ? 'Company' : 'College'} or client<select name="lead"><option value="-1">Other client or prospect</option>${leads.map((l) => `<option value="${l.id}" ${l.id === v.lead ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
    ${field('client', 'Client or prospect name', v.client, 'text', 'required maxlength="120"')}
    <div class="grid">${field('time', 'Visit time', v.time, 'time', 'required')}${field('location', 'Location', v.location, 'text', 'required maxlength="150"')}</div>
    <label>Purpose or outcome<textarea rows="3" name="note" maxlength="1000" placeholder="Who are you meeting? What is the next step?">${esc(v.note)}</textarea></label>`,
    (d) => {
      const linked = leads.find((l) => l.id === +d.lead)
      const client = linked?.name || d.client?.trim()
      if (!client || !d.location.trim())
        return error('Enter a client and location.')
      if (d.status === '1' && v.date + 'T' + d.time > now())
        return error('Choose Planned for a future visit.')
      const visit = {
        date: v.date,
        rep: profileId,
        kind: +d.kind,
        done: d.status === '1',
        lead: linked?.id ?? -1,
        client,
        location: d.location.trim(),
        time: d.time,
        note: d.note.trim(),
      }
      const list = (db.visits ??= [])
      if (old) Object.assign(old, visit)
      else list.push({ ...visit, id: list.length })
      commit(old ? 'Visit updated' : 'Visit saved')
    },
    old ? 'Update visit' : 'Save visit',
  )
  const f = $('editor').elements
  $('modal').classList.add('visitDialog')
  f.lead.onchange = () => {
    f.client.disabled = f.client.closest('label').hidden = +f.lead.value >= 0
  }
  f.lead.onchange()
}
function visitList(rows) {
  return rows
    .map(
      (v) => `<div class="row visitRow">
    <span class="${v.done ? 'good' : 'muted'}">${clock(v.time)} · ${v.done ? 'Completed' : 'Planned'}</span>
    <div class="grow"><b>${esc(v.client)}</b><small>${visitKinds[v.kind]} · ${esc(v.location)}${role ? ' · ' + repName(v.rep) : ''}</small>
    ${v.note ? '<p>' + esc(v.note) + '</p>' : ''}</div>
    ${role ? '' : action('pencil', 'Edit visit', 'visitForm(' + v.id + ')')}</div>`,
    )
    .join('')
}
const addVisit = () =>
  role ? '' : action('plus', 'Log visit', 'visitForm()', 'primary')
function visitPanel() {
  const rows = visitsOn()
  return `<section class="box visitPanel">
    <div class="row"><div class="grow"><h2>Field &amp; client visits</h2><small>Today · ${rows.filter((v) => v.done).length} completed · ${rows.filter((v) => !v.done).length} planned</small></div>${btn('History', 'visitHistory()')}${addVisit()}</div>
    ${visitList(rows)}</section>`
}
function visitHistory(date = today()) {
  const rows = visitsOn(date)
  openForm(
    'Field & client visits',
    `<div class="row"><label>Visit date<input type="date" name="visitDate" max="${today()}" value="${esc(date)}" onchange="if(this.value && this.validity.valid) visitHistory(this.value)"></label><span class="push">${rows.filter((v) => v.done).length} completed · ${rows.length} total</span></div>` +
      (visitList(rows) || empty('No visits for this date.')) +
      (date === today() ? addVisit() : ''),
  )
}
function fieldSummary(ls) {
  const rows = visitsOn(),
    open = projections(ls),
    won = trend.accounts.filter(priced)
  const item = (label, value, caption, fn) =>
    `<button class="plain" onclick="${fn}"><small>${label}</small><strong>${value}</strong><small>${caption}</small></button>`
  return `<section aria-label="Field activity" class="box fieldSummary">${item('Visits today', rows.filter((v) => v.done).length + ' of ' + rows.length, 'Completed', 'visitHistory()')}${h ? '' : item('Students to onboard', currencyFormat.format(studentTotal(open)), open.length + (open.length === 1 ? ' open quote' : ' open quotes'), 'showPricing(false)') + item('Projected annual value', money(sum(open)), 'Before GST · Tax pending', 'showPricing(false)') + item('Students booked', currencyFormat.format(studentTotal(won)), rangeLabels[trendRange], 'showPricing(true)')}</section>`
}

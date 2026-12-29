// CampusOS pricing belongs to a college. Quotes use integer paise so the
// same rate is used in the pipeline, reports, trends and payroll targets.
const quoteStage = (s) => !h && (s === 3 || [5, 9, 4, 10, 11, 6].includes(s))
function priced(l) {
  return (
    !h &&
    Number.isSafeInteger(l.students) &&
    l.students > 0 &&
    Number.isSafeInteger(l.ratePaise) &&
    l.ratePaise > 0 &&
    Number.isSafeInteger(l.students * l.ratePaise)
  )
}
function dealPaise(l) {
  return priced(l) ? l.students * l.ratePaise : plans[l.plan] * 100
}
const dealValue = (l) => dealPaise(l) / 100
const studentTotal = (rows) => rows.reduce((n, l) => n + l.students, 0)
function quoteFields() {
  if (h) return ''
  return `<fieldset id="quote" hidden disabled>
    <legend>Annual student pricing</legend>
    <div class="grid">${field('students', 'Students to onboard', '', 'number', 'required step="1" min="1" inputmode="numeric" placeholder="e.g. 500"')}
    ${field('annualRate', 'Fee per student per year (₹)', '', 'number', 'required step="0.01" min="0.01" inputmode="decimal" placeholder="e.g. 1200"')}</div>
    <div class="row"><span>Annual deal value</span><output class="push" id="annualValue" aria-live="polite"></output></div>
  </fieldset>`
}
function quoteInput() {
  const f = $('editor').elements
  const students = f.students.valueAsNumber
  const rate = f.annualRate.valueAsNumber
  const ratePaise = Math.round(rate * 100)
  return { students, ratePaise: rate === ratePaise / 100 ? ratePaise : 0 }
}
function showQuote(l, required) {
  const group = $('quote')
  if (!group) return
  const enabled = !!l && !!required
  group.hidden = group.disabled = !enabled
  if (!enabled) return
  const f = $('editor').elements
  if (group.dataset.lead !== String(l.id)) {
    f.students.value = l.students ?? ''
    f.annualRate.value = l.ratePaise ? l.ratePaise / 100 : ''
    group.dataset.lead = l.id
  }
  const quote = quoteInput()
  $('annualValue').textContent = priced(quote) ? money(dealValue(quote)) : '—'
}
function applyQuote(l) {
  if (h || $('quote').disabled) return true
  const quote = quoteInput()
  if (!priced(quote)) {
    error(
      'Enter a positive whole student count and a valid annual fee in rupees with up to two decimal places.',
    )
    return false
  }
  Object.assign(l, quote)
  return true
}
function studentBreakdown(l) {
  if (h) return ''
  return priced(l)
    ? `<p class="quoteLine">${currencyFormat.format(l.students)} students × ${money(l.ratePaise / 100)} per student per year = <b>${money(dealValue(l))}</b></p>`
    : '<p>Using the plan price until student pricing is entered.</p>'
}
function projections(ls) {
  return ls.filter((l) => priced(l) && active(l) && quoteStage(l.stage))
}
function showPricing(won) {
  const rows = won ? trend.accounts.filter(priced) : projections(snapshot())
  openForm(
    won ? 'Booked students · ' + rangeLabels[trendRange] : 'Open annual quotes',
    `<p>${currencyFormat.format(studentTotal(rows))} students · ${money(sum(rows))} a year</p>
    <p>Only colleges with student pricing are included. ${won ? 'Paid and closed sales count once.' : 'Open quotes stay in the pipeline until Paid or Closed.'}</p>` +
      (rows.length
        ? table(
            'College|Employee|Students|Fee / year|Annual value',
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
  return `<section aria-label="Field activity" class="box fieldSummary">${item('Visits today', rows.filter((v) => v.done).length + ' of ' + rows.length, 'Completed', 'visitHistory()')}${h ? '' : item('Students to onboard', currencyFormat.format(studentTotal(open)), open.length + (open.length === 1 ? ' open quote' : ' open quotes'), 'showPricing(false)') + item('Projected annual value', money(sum(open)), 'Open student quotes', 'showPricing(false)') + item('Students booked', currencyFormat.format(studentTotal(won)), rangeLabels[trendRange], 'showPricing(true)')}</section>`
}

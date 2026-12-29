// A focus set is a snapshot of existing reminders, local to this session.
// Only the existing call and lead forms change reminders. Opening or leaving
// a set does not write to the CRM.
let focusSet = null
const focusScope = () =>
  JSON.stringify([h, role, profileId, today(), region, channel])
const dueFirst = (a, b) => a.due.localeCompare(b.due) || a.id - b.id
function startFocus() {
  if (role || page !== 4) return
  const items = snapshot()
    .filter(late)
    .sort(dueFirst)
    .slice(0, 3)
    .map(({ id, due }) => ({ id, due }))
  if (!items.length) return draw()
  focusSet = { key: focusScope(), items }
  draw()
  focusCurrentCallback()
}
function focusCurrentCallback() {
  document.querySelector('.dailyActions .primary, .focusDone .primary')?.focus()
}
function leaveFocus() {
  focusSet = null
  navigate(4)
  $('dailyAction')?.focus({ preventScroll: true })
}
function callbackCard(lead, later, count, inSet = false) {
  const l = lead || later
  const title = !l
    ? 'No callbacks left today'
    : !lead
      ? 'Next scheduled call'
      : inSet
        ? 'Current callback'
        : 'Next callback'
  const last = l && lastCalls.get(l.id)
  const context = last?.next || noteText(last)
  const prompt = !l
    ? 'You’re caught up. Future reminders are in Upcoming.'
    : (last?.next ? 'Next step · ' : 'Last call · ') + context
  const button =
    lead && role !== 2
      ? action(
          'phone-call',
          'Log callback',
          'callForm(' + lead.id + ')',
          'primary',
        )
      : ''
  return `<section id="dailyAction" tabindex="-1" class="box nextCallback" aria-label="${title}">
    <div class="row dailyLabel">${svg(lead ? 'phone-call' : l ? 'clock' : 'circle-check', 17)} ${title}
      ${l ? '<small class="push">' + niceDate(l.due) + '</small>' : ''}</div>
    ${
      l
        ? `<div class="row dailyName"><h2>${linkTo(esc(l.name), 'detail(' + l.id + ')')}</h2>${badge(l.stage)}</div>
    <p>${[l.contact, displayPhone(l), role ? repName(l.owner) : ''].filter(Boolean).map(esc).join(' · ')}</p>`
        : ''
    }
    <p class="dailyNote">${esc(l?.callbackNote || prompt)}</p>
    <div class="row dailyActions">${button}
    ${l ? btn('View details', 'detail(' + l.id + ')', button ? 'ghost' : 'primary') : btn('View upcoming', 'showQueue(2)')}
    ${!role && count && !inSet ? action('target', 'Focus on ' + Math.min(count, 3) + (count === 1 ? ' call' : ' calls'), 'startFocus()', 'push') : ''}</div>
  </section>`
}
function focusPanel() {
  const rows = focusSet.items.map(({ id, due }) => {
    const l = db.list[id]
    return { l, pending: active(l) && (l.due === due || late(l)) }
  })
  const pending = rows.filter((x) => x.pending)
  const done = rows.length - pending.length
  const next = pending[0]?.l
  return (
    `<section class="box focusHead"><div class="row"><h2>Callback focus</h2>${btn('Exit focus', 'leaveFocus()', 'push')}</div>
    <p role="status">${done} of ${rows.length} reminders cleared or rescheduled</p>
    <div class="focusSteps">${rows
      .map(
        (
          { l, pending },
          i,
        ) => `<button class="plain ${!pending ? 'finished' : l === next ? 'currentStep' : ''}" onclick="detail(${l.id})">
    ${!pending ? svg('circle-check', 16) : '<b>' + (i + 1) + '</b>'}<span>${esc(l.name)}</span></button>`,
      )
      .join('')}</div>
    </section>` +
    (next
      ? callbackCard(next, null, 0, true)
      : `<section class="box focusDone" role="status">${svg('circle-check', 38)}<h2>Focus set complete</h2>
      <p>You’ve cleared or rescheduled every callback in this set.</p>
      <div class="row">${recapButton()}${btn('Back to Today', 'leaveFocus()', 'primary')}</div></section>`)
  )
}
const recapButton = () =>
  action('chart-column', 'Today’s recap', 'dailyRecap()', 'recapButton')
function todayProgress(calls, goal, overdue, later) {
  const ratio = Math.min(1, calls.length / Math.max(1, goal))
  return `<section class="box todayProgress">
    <div class="row"><h2>${role ? 'Team progress' : 'My progress'}</h2>${recapButton()}</div>
    <div class="progressStats">
      <div class="dailyRing ${ratio === 1 ? 'good' : ''}">
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="${100 * ratio} 100"/></svg>
        <strong>${pct(calls.length, goal)}</strong>
      </div>
      <div><b>${calls.length} of ${goal} calls</b>
      <p>${connected(calls)} connected · ${booked(calls)} ${h ? 'walkthroughs' : 'demos'} booked</p></div>
    </div>
    <div class="row queueShortcuts">${btn(overdue + ' overdue', 'showQueue(0)')}${btn(later + ' later today', 'showQueue(1)')}</div>
    </section>`
}
function showQueue(tab) {
  queueTab = tab
  selectedLead = -1
  automaticTab = false
  draw()
  const active = document.querySelector('.queueTabs .on')
  active?.focus({ preventScroll: true })
  active?.scrollIntoView({
    block: 'start',
    behavior: reduced() ? 'instant' : 'smooth',
  })
}
function openRepQueue(i) {
  if (!role || !inScope(i)) return
  $('modal').close()
  who = i
  navigate(4)
}
const todayWins = (ls) =>
  ls.filter((l) => isWonStage(l.stage) && l.won === today())
function recapCalls(filter) {
  $('modal').close()
  trendRange = rangeLabels.indexOf('Today')
  viewCalls(filter)
}
function dailyRecap() {
  const calls = dayCalls(0),
    ls = snapshot(),
    visits = visitsOn()
  const wins = todayWins(ls)
  const due = ls.filter(dueNow),
    overdue = due.filter(late)
  const scopeText = [
    role ? people[who] || depts[dept] || 'All employees' : profileName(),
    region,
    channel,
  ]
    .filter(Boolean)
    .map(esc)
    .join(' · ')
  const stat = (label, value, fn) =>
    btn(
      `<small>${label} ${svg('arrow-up-right', 13)}</small><b>${value}</b>`,
      fn,
      'plain',
    )
  const summary = `<p>${dayOf(today())} · ${scopeText}</p>
    <div class="recapStats">
      ${stat('Connected calls', connected(calls) + ' of ' + calls.length, 'recapCalls(1)')}
      ${stat(h ? 'Walkthroughs booked' : 'Demos booked', booked(calls), 'recapCalls(2)')}
      ${stat('Visits completed', visits.filter((v) => v.done).length + ' of ' + visits.length, 'visitHistory()')}
      ${stat('Revenue booked', money(sum(wins)), "openWon(todayWins(snapshot()),'Revenue booked today')")}
    </div>
    <small>${h ? 'Walkthrough' : 'Demo'} totals count calls marked as booked.</small>
    <h3>Callbacks</h3><p>${due.length ? overdue.length + ' overdue · ' + (due.length - overdue.length) + ' later today' : 'No callbacks left today.'}</p>`
  const team = role
    ? '<h3>Team follow-up</h3><small>Choose an employee to open their queue.</small>' +
      names()
        .map((i) => {
          const mine = calls.filter((c) => c.rep === i)
          return `<button type="button" class="plain row recapRow" onclick="openRepQueue(${i})"><span>${repName(i)}<small>${connected(mine)} connected · ${booked(mine)} booked</small></span><b class="push">${overdue.filter((l) => l.owner === i).length} overdue</b>${svg('chevron-right')}</button>`
        })
        .join('')
    : ''
  const activity = !role
    ? '<h3>Recent calls today</h3>' +
      (calls
        .slice()
        .reverse()
        .sort((a, b) => b.time.localeCompare(a.time))
        .slice(0, 4)
        .map(
          (c) =>
            `<button type="button" class="plain row recapRow" onclick="thread(${c.id})"><span>${esc(db.list[c.id].name)}<small>${outcomes()[c.out]}</small></span><small class="push">${clock(c.time.slice(11))}</small>${svg('chevron-right')}</button>`,
        )
        .join('') || empty('No calls logged today'))
    : ''
  openForm('Today’s recap', summary + team + activity)
  $('modal').classList.add('recapDialog')
}

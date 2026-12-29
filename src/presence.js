// No telemetry is sent in the public prototype. A trusted host can provide a
// same-origin, session-authenticated transport. See server/README.md.
let transport = window.revenueAttendance
const clockTab = crypto.randomUUID?.() || Math.random().toString(36).slice(2)
let sessionDay = '',
  lastInput = 0,
  lastPulse = 0,
  lastMode = '',
  syncError = false,
  clockConnection = 0
const localHour = (stamp) => day(new Date(stamp)).slice(11)
const timerText = (ms) => {
  const s = Math.floor(Math.max(0, ms) / 1000)
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map(pad)
    .join(':')
}
function clockResult(r, date = today()) {
  return activityClock.totals(r?.sessions || [], Date.now(), date === today())
}
function personalClock() {
  return clockResult(ledger.days[today()]?.[staffKey()])
}
function requestEntry(r, i) {
  if (r === 2) return enter(r, i)
  const record = readLedger()?.days[today()]?.[r ? 10 + i : i]
  const resume = record?.start && !record.end
  openForm(
    resume ? 'Resume your shift' : 'Check in for today',
    `<div class="welcomeClock">${svg('clock', 24)}<div><h3>${roster()[r][i]}</h3><p>${product} · ${roles[r]} · ${dayOf(today())}</p></div><b class="push">${clock(now().slice(11))}</b></div>
  <p>Your CRM timer runs while this tab is visible and focused. Joining a linked Meet during its scheduled time starts a work timer. For travel or research, start one in Attendance before switching tabs. Otherwise background time and inactivity after five minutes are excluded.</p>
  <p>${r ? 'Executives' : 'Your lead and executives'} can see CRM time and gaps of 30 minutes or more. Add context for calls, research or breaks in Attendance. No other sites or typed content are recorded.</p>
  <small>${transport ? 'Attendance sync is enabled.' : 'Demo · Stored only in this browser.'} Check out in Attendance when you finish.</small>`,
    () => {
      $('modal').close()
      enter(r, i, true)
    },
    resume ? 'Resume shift' : 'Check in',
  )
}
function stopSession() {
  if (db && sessionDay && role !== 2) pulse('away')
  sessionDay = ''
  clockConnection++
}
function openSession(explicit) {
  clockConnection++
  syncError = false
  if (transport?.bindDemo) transport.bindDemo(h, role, profileId)
  sessionDay = role === 2 ? '' : today()
  lastInput = Date.now()
  lastMode = ''
  if (role !== 2) {
    const old = ledger.days[today()]?.[staffKey()]
    if ((!old?.by || old.start) && (!old?.end || explicit)) {
      pulse('in')
      pulse()
      toast(
        'Checked in · ' +
          profileName() +
          ' · ' +
          clock(ledger.days[today()][staffKey()].start),
      )
    }
  }
  if (transport) fetchMonth(key(0))
}
function updateRemote(data, epoch) {
  if (epoch !== clockConnection || !db) return
  if (
    data.workspace !== h ||
    data.role !== role ||
    data.profileId !== profileId
  )
    throw new Error('Attendance session mismatch')
  for (const [date, peopleRows] of Object.entries(data.days)) {
    const row = (ledger.days[date] ??= {})
    for (const [i, sessions] of Object.entries(peopleRows)) {
      const first = sessions[0],
        last = sessions.at(-1)
      if (!first) continue
      row[i] = {
        ...row[i],
        status: 'Present',
        start: localHour(first.start),
        end: last.out ? localHour(last.out) : '',
        sessions,
      }
    }
  }
  syncError = false
  if (
    page === 8 &&
    !$('modal').open &&
    data.month === key(staffMonth) &&
    !$('content').contains(document.activeElement)
  )
    draw()
  refreshFlags()
}
function fetchMonth(monthKey) {
  if (!transport || !db) return
  const epoch = clockConnection
  transport
    .read(monthKey)
    .then((data) => updateRemote(data, epoch))
    .catch(() => {
      if (epoch === clockConnection) syncError = true
    })
}
function sendClock(event) {
  if (!transport) return
  const epoch = clockConnection
  transport
    .send(event)
    .then((data) => updateRemote(data, epoch))
    .catch(() => {
      if (epoch === clockConnection) syncError = true
    })
}
function pulse(force, note) {
  if (!db || role === 2 || !sessionDay) return
  const ts = Date.now()
  if (sessionDay !== today()) {
    lastMode = ''
    sessionDay = ''
    staffDate = today()
    staffMonth = 0
    toast('A new day has started. Check in again from Attendance.')
    if (page === 8 && !$('modal').open) draw()
    return
  }
  const mine = staffKey(),
    visible = !document.hidden && document.hasFocus()
  const inactive = ts - lastInput >= activityClock.idle
  const type = force || (!visible ? 'away' : inactive ? 'idle' : 'active')
  if (
    !force &&
    type === lastMode &&
    (type !== 'active' || ts - lastPulse < 10000)
  )
    return
  ledger = readLedger() || ledger
  const row = (ledger.days[sessionDay] ??= {})
  let r = row[mine]
  if (type === 'in') {
    if (!r || !r.start)
      r = row[mine] = { status: 'Present', start: localHour(ts) }
    r.sessions ??= []
    r.end = ''
  }
  if (!r?.sessions || (r.end && type !== 'in')) return
  const evt = {
    type,
    tab: clockTab,
    ...(type === 'note' ? { note } : type === 'work' ? note : {}),
  }
  const cutoff =
    type === 'idle' ? Math.min(ts, lastInput + activityClock.idle) : ts
  activityClock.record(
    r.sessions,
    { ...evt, dayEnd: new Date().setHours(24, 0, 0, 0) },
    cutoff,
  )
  if (type === 'out') r.end = localHour(ts)
  if (type !== 'note') {
    lastMode = type
    lastPulse = ts
  }
  saveLedger()
  sendClock(evt)
}
function onInput() {
  if (!db || role === 2 || document.hidden || !document.hasFocus()) return
  const nowMs = Date.now()
  if (nowMs - lastInput < 500 && lastMode === 'active') return
  if (nowMs - lastInput >= activityClock.idle && lastMode === 'active')
    pulse('idle')
  lastInput = nowMs
  pulse()
}
for (const event of [
  'pointerdown',
  'pointermove',
  'keydown',
  'wheel',
  'touchstart',
  'scroll',
])
  document.addEventListener(event, onInput, { passive: true, capture: true })
for (const event of ['blur', 'pagehide'])
  window.addEventListener(event, () => pulse('away'))
for (const event of ['focus', 'pageshow'])
  window.addEventListener(event, () => {
    pulse()
    paintClocks()
  })
document.addEventListener('visibilitychange', () => {
  pulse(document.hidden ? 'away' : undefined)
  paintClocks()
})
document.addEventListener('freeze', () => pulse('away'))
window.addEventListener('storage', (e) => {
  if (!db || e.key !== ledgerKey() || !e.newValue) return
  ledger = readLedger() || ledger
  paintClocks()
  if (page === 8 && !$('modal').open) refreshRegister()
})
function clockAction() {
  const r = ledger.days[today()]?.[staffKey()]
  if (r?.by && !r.start)
    return toast('Ask your manager to correct today’s attendance.')
  if (r?.start && !r.end) {
    pulse('out')
    if (!r.sessions) {
      r.end = now().slice(11)
      saveLedger()
    }
    sessionDay = ''
    toast('Checked out · ' + timerText(personalClock().active) + ' in CRM')
  } else {
    sessionDay = today()
    lastInput = Date.now()
    pulse('in')
    pulse()
  }
  staffDate = today()
  staffMonth = 0
  draw()
}
function workTimer() {
  const current = personalClock().external
  openForm(
    'Work away from the CRM',
    `<p>Count time while you travel, present a demo or research a lead. The timer runs even when this tab is closed. It stops at your limit, check-out or midnight.</p>
    ${current ? '<p>Tracking ' + current.kind + ' until ' + localHour(current.end) + '. Starting a new timer ends the current one.</p>' + btn('End timer', "pulse('resume');modal.close();draw()") : ''}
    <label>Activity<select name="kind">${activityClock.kinds.map((k) => '<option>' + k + '</option>').join('')}</select></label>
    <label>Time limit<select name="minutes">${[15, 30, 45, 60, 90, 120, 180].map((n) => '<option value="' + n + '" ' + (n === 30 ? 'selected' : '') + '>' + n + ' minutes</option>').join('')}</select></label>
    <small>Self-reported work appears in your day details. No location or browsing history is collected.</small>`,
    (d) => {
      pulse('work', { kind: d.kind, minutes: Number(d.minutes) })
      $('modal').close()
      draw()
    },
    'Start timer',
  )
}
function trackMeeting(id) {
  if (role === 2 || !sessionDay || personalClock().external) return
  const e = eventById(id)
  if (!e || !live(e) || !e.googleId) return
  const minutes = Math.min(
    180,
    Math.floor((inviteData(e).endAt - Date.now()) / 60000),
  )
  if (minutes > 0)
    pulse('work', { kind: e.type === 1 ? 'Demo' : 'Meeting', minutes })
}
function contextNote() {
  const shifts = ledger.days[today()]?.[staffKey()]?.sessions
  if (!shifts?.length) return
  openForm(
    'Add context for today',
    `<p>Tell your manager about work outside the CRM, such as a phone call, meeting or research. This note does not change your timer.</p><label>Shift note<textarea rows="4" maxlength="240" name="note">${esc(shifts.at(-1).note)}</textarea></label>`,
    (d) => {
      pulse('note', d.note)
      $('modal').close()
      draw()
    },
    'Save note',
  )
}
function refreshRegister() {
  const region = $('dailyRoster')
  if (region && !$('modal').open && !region.contains(document.activeElement)) {
    const left = region.querySelector('.scroll')?.scrollLeft || 0
    region.innerHTML = dailyRegister()
    if (region.querySelector('.scroll'))
      region.querySelector('.scroll').scrollLeft = left
    labelStaffTables(region)
  }
}
function paintClocks() {
  if (!db || document.hidden) return
  if (role !== 2) {
    const c = personalClock()
    for (const el of document.querySelectorAll('[data-clock]')) {
      const name = el.dataset.clock
      const text =
        name === 'state'
          ? c.state
          : name === 'chip'
            ? c.state === 'No tracking'
              ? 'Check in'
              : c.state === 'Checked out'
                ? 'Checked out'
                : c.state + ' · ' + timerText(c.active)
            : timerText(c[name])
      if (el.textContent !== text) el.textContent = text
    }
  }
  if (role && $('attendanceCount'))
    $('attendanceCount').textContent =
      staffNames().filter((_, i) => attended(staffRecord(i, today()))).length +
      ' of ' +
      staffNames().length +
      ' checked in today'
  for (const el of document.querySelectorAll('.syncIssue'))
    el.hidden = !syncError
}
let timerStep = 0
setInterval(() => {
  if (!db) return
  if (role !== 2) pulse()
  if (document.hidden) return
  paintClocks()
  if (++timerStep % 15 === 0) {
    if (role && transport) fetchMonth(page === 8 ? key(staffMonth) : key(0))
    if (page === 8 && staffDate === today()) refreshRegister()
    refreshFlags()
  }
}, 1000)

function shiftCard() {
  const r = staffRecord(staffKey(), today()),
    c = clockResult(r)
  const running = r.start && !r.end
  return `<section class="box shiftCard"><div class="row">
 <div class="grow"><div class="row"><h2>My shift</h2><span class="stateDot" data-clock="state">${c.state}</span></div><p>${r.start ? 'Started ' + clock(r.start) : 'Start your shift to track CRM time'}${r.end ? ' · Finished ' + clock(r.end) : ''} · ${zone()}</p></div>
 ${running ? btn('Work timer', 'workTimer()') + btn('Add context', 'contextNote()') : ''}${action('clock', running ? 'Check out' : 'Check in', 'clockAction()', 'primary')}</div>
 <div class="clockValues">${[
   ['active', 'Time in CRM'],
   ['away', 'Time away'],
   ['elapsed', 'Shift duration'],
 ]
   .map(
     ([k, text]) =>
       `<div><small>${text}</small><b data-clock="${k}">${timerText(c[k])}</b></div>`,
   )
   .join('')}</div>
 <p>Use Work timer for travel, demos or research. This time counts toward CRM time even with the tab closed. Other background time and inactivity after five minutes are excluded.</p>
 ${r.sessions?.length ? btn('View my day', 'viewDayReport(' + staffKey() + ",'" + today() + "')", 'plain textLink') : ''}</section>`
}
function staffScope() {
  return staffNames()
    .map((_, i) => i)
    .filter((i) =>
      role === 2
        ? staffDepartment < 0 || staffTeam(i) === staffDepartment
        : role === 1
          ? staffTeam(i) === profileId
          : i === staffKey(),
    )
}
function dayRow(i, d) {
  const r = staffRecord(i, d)
  const calc = clockResult(r, d)
  const tracked = r.sessions?.length
  const status = tracked
    ? `<span class="stateDot ${calc.live ? 'live' : ''}">${calc.state}</span>`
    : attendanceBadge(r)
  return tr(
    staffLabel(i),
    status,
    r.start ? clock(r.start) + (r.end ? ' – ' + clock(r.end) : '') : '—',
    tracked ? timerText(calc.active) : '—',
    tracked ? timerText(calc.away) : '—',
    calc.flag
      ? `<span class="attention">${calc.missing ? 'Missing check-out' : timerText(calc.longest) + ' gap'}</span>`
      : '—',
    btn('Day details', 'viewDayReport(' + i + ",'" + d + "')") +
      (mayCorrect(i) ? btn('Edit', 'correctTime(' + i + ",'" + d + "')") : ''),
  )
}
const registerIds = () =>
  staffScope().filter((i) => staffFilter < 0 || staffFilter === i)
function dailyRegister() {
  const ids = registerIds()
  const rows = ids.map((i) => staffRecord(i, staffDate)),
    stats = rows.map((r) => clockResult(r, staffDate))
  const dateControl = `<input aria-label="Attendance date" type="date" value="${staffDate}" min="${key(11)}-01" max="${today()}" onchange="if(this.value&&this.checkValidity()){staffDate=this.value;staffMonth=Array.from({length:12},(_,i)=>key(i)).indexOf(staffDate.slice(0,7));fetchMonth(key(staffMonth));draw()}">`
  return (
    (role
      ? kpis(
          metric(
            'Checked in',
            rows.filter(attended).length,
            'Of ' + ids.length + ' people',
          ),
          staffDate === today()
            ? metric(
                'In CRM now',
                stats.filter((x) => x.live).length,
                'Focused, recently active',
              )
            : metric(
                'On leave',
                rows.filter((r) => r.status === 'Leave').length,
                'Recorded leave',
              ),
          metric(
            'Time in CRM',
            timerText(stats.reduce((a, x) => a + x.active, 0)),
            'Tracked shifts only',
          ),
          stat(
            'Needs review',
            stats.filter((x) => x.flag).length,
            '30+ min gap or missed check-out',
            'reviewPanel(true)',
          ),
        )
      : '') +
    panel(
      'Daily register · ' + dayOf(staffDate),
      table(
        'Staff member|Status|In – out|In CRM|Away|Review|',
        ids.map((i) => dayRow(i, staffDate)).join(''),
      ) +
        '<p class="muted">Select Day details for calls, meetings and time away. A gap is a reason to ask for context. It does not establish that work stopped.</p>',
      dateControl,
    )
  )
}
function viewDayReport(i, d) {
  if (
    (role === 0 && i !== staffKey()) ||
    (role === 1 && staffTeam(i) !== profileId)
  )
    return
  const r = staffRecord(i, d),
    result = clockResult(r, d)
  const ids = teamReps(i),
    rows = (callIndex.byDay.get(d) || []).filter((c) => ids.includes(c.rep))
  const leads = db.list.filter((l) => ids.includes(l.owner))
  const bookedDeals = leads.filter((l) => isWonStage(l.stage) && l.won === d)
  const meetings = db.events.filter(
    (e) => e.date === d && ids.includes(e.rep) && e.type !== 2,
  )
  const note = r.sessions
    ?.filter((s) => s.note)
    .map((s) => '<p>' + esc(s.note) + '</p>')
    .join('')
  const gaps = result.gaps.filter(([a, b]) => b - a >= 1000).reverse()
  const stamp = (t) => new Date(t).toLocaleTimeString('en-GB')
  openForm(
    staffNames()[i] + ' · ' + dayOf(d),
    `<p>${staffTitle(i)} · ${result.state}</p>
 <div class="clockValues"><div><small>In CRM</small><b>${timerText(result.active)}</b></div><div><small>Away</small><b>${timerText(result.away)}</b></div></div>
 <h3>${isManager(i) ? 'Team outcomes' : 'Sales activity'}</h3>
 <p>${rows.length} calls · ${connected(rows)} connected · ${booked(rows)} demos booked · ${meetings.length} scheduled meetings</p>
 <p>${bookedDeals.length} deals won · ${money(sum(bookedDeals))} booked ${d === today() ? ' · ' + leads.filter(late).length + ' callbacks overdue' : ''}</p>
 <h3>Work timers</h3>${result.work.map((w) => '<p>' + w.kind + ' · ' + stamp(w.start) + ' – ' + stamp(w.end) + ' · ' + timerText(w.end - w.start) + '</p>').join('') || '<p>No work timers recorded.</p>'}
 <h3>Shift notes</h3>${note || '<p>No context added.</p>'}
 <h3>Time away from CRM</h3>
 <p>Includes time in other apps and inactivity. Gaps of at least 30 minutes are highlighted for review.</p>
 ${gaps.length ? table('From|To|Duration', gaps.map(([a, b]) => tr(stamp(a), stamp(b), `<span class="${b - a >= activityClock.review ? 'attention' : ''}">${timerText(b - a)}</span>`)).join('')) : empty(r.sessions?.length ? 'No gaps recorded' : 'No tracked shift for this day')}
 ${btn('Monthly history', 'staffHistory(' + i + ')')}`,
  )
}
function reviewIds() {
  if (!role) return []
  return staffNames()
    .map((_, i) => i)
    .filter(
      (i) =>
        (role === 2 || staffTeam(i) === profileId) &&
        i !== staffKey() &&
        (dept < 0 || staffTeam(i) === dept) &&
        (who < 0 || who === i),
    )
}
function reviewFlags(ids = reviewIds(), date = today()) {
  return ids.filter((i) => clockResult(staffRecord(i, date), date).flag)
}
function refreshFlags() {
  const count = $('briefFlags')
  if (count) count.textContent = reviewFlags().length
}
function reviewPanel(fromRegister = false) {
  if (!role) return
  // The dashboard looks at today's sales team. The daily register has
  // its own department, staff member and date filters.
  const date = fromRegister ? staffDate : today()
  const ids = reviewFlags(fromRegister ? registerIds() : reviewIds(), date)
  const openAttendance = fromRegister
    ? ''
    : btn(
        'Open attendance',
        'modal.close();staffDepartment=dept;staffFilter=who;attendanceTab=staffMonth=0;staffDate=today();navigate(8)',
      )
  openForm(
    'Attendance review · ' + (date === today() ? 'Today' : dayOf(date)),
    `<p>Check long gaps against sales activity and notes. A call, demo or research can take someone outside the CRM.</p>${
      ids
        .map((i) => {
          const c = clockResult(staffRecord(i, date), date)
          return `<div class="line row"><b>${staffNames()[i]}</b><span class="attention">${c.missing ? 'Missing check-out' : timerText(c.longest) + ' away'}</span>${btn('Day details', 'viewDayReport(' + i + ",'" + date + "')", 'push')}</div>`
        })
        .join('') || empty('No attendance issues for this selection')
    }${openAttendance}`,
  )
}

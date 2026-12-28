// Attendance belongs to the workspace, independent of sales filters.
// Employee keys 0–9 and lead keys 10–11 are stable across profile changes.
let ledger,
  staffDepartment = -1,
  staffMonth = 0,
  staffFilter = -1,
  attendanceTab = 0,
  staffDate = ''
const staffKey = () =>
  role === 2 ? -1 : profileId + (role === 1 ? people.length : 0)
const staffNames = () => [...people, ...roster()[1]]
const isManager = (i) => i >= people.length
const staffTeam = (i) => (isManager(i) ? i - people.length : teamOf(i))
const staffTitle = (i) => (isManager(i) ? 'Team lead' : 'Employee')
const teamReps = (i) =>
  isManager(i)
    ? people.map((_, j) => j).filter((j) => teamOf(j) === staffTeam(i))
    : [i]
const ledgerKey = () => 'revenueStaffV1-' + h
const workday = (date) => ![0, 6].includes(new Date(date + 'T12:00').getDay())
function readLedger() {
  try {
    return JSON.parse(localStorage.getItem(ledgerKey()))
  } catch {
    return null
  }
}
function saveLedger() {
  ledgerCache[h] = ledger
  try {
    localStorage.setItem(ledgerKey(), JSON.stringify(ledger))
    return true
  } catch {
    toast('Storage unavailable. Attendance changes only last in this session.')
    return false
  }
}
const ledgerCache = {}
function enterAttendance() {
  staffDepartment = -1
  staffMonth = 0
  staffDate = today()
  staffFilter = -1
  attendanceTab = 0
  ledger = readLedger() ||
    ledgerCache[h] || { days: {}, pay: {}, start: today() }
  ledgerCache[h] = ledger
  if (!ledger.migrated) {
    if (db.attendance?.day) {
      const old = (ledger.days[db.attendance.day] ??= {})
      db.attendance.data.forEach(
        (v, i) =>
          (old[i] = {
            status: ['Present', 'Late', 'Absent', 'Checked out'][v],
            note: 'Imported status',
          }),
      )
    }
    ledger.migrated = true
  }
  if (role !== 2) {
    const id = staffKey(),
      row = (ledger.days[today()] ??= {})
    if (!row[id]?.start && row[id]?.status !== 'Checked out' && !row[id]?.by) {
      row[id] = {
        start: now().slice(11),
        status: 'Present',
        note: 'Automatic check-in',
      }
      toast('Checked in · ' + profileName() + ' · ' + clock(row[id].start))
    }
  }
  saveLedger()
}
function checkOut() {
  if (role === 2) return
  const date = today(),
    id = staffKey()
  ledger = readLedger() || ledger
  const row = (ledger.days[date] ??= {})
  if (row[id]?.end) return toast('Already checked out today.')
  if (!row[id]?.start && row[id]?.by)
    return toast('Ask your manager to correct today’s attendance.')
  if (!row[id]?.start)
    row[id] = {
      start: now().slice(11),
      status: 'Present',
      note: 'Manual check-in',
    }
  else row[id].end = now().slice(11)
  saveLedger()
  draw()
}
function staffRecord(i, date) {
  const saved = ledger.days[date]?.[i]
  if (saved) return saved
  if (date >= ledger.start || !workday(date))
    return { status: workday(date) ? 'Not checked in' : 'Day off' }
  const n = +date.slice(-2) + i * 11 + Number(date.slice(5, 7))
  if (n % 29 === 0) return { status: 'Leave', sample: true }
  if (n % 37 === 0) return { status: 'Absent', sample: true }
  return {
    start: hhmm(535 + (n % 38)),
    end: hhmm(1080 + (n % 52)),
    status: n % 38 > 30 ? 'Late' : 'Present',
    sample: true,
  }
}
const attended = (r) => ['Present', 'Late', 'Checked out'].includes(r.status)
function attendanceBadge(r) {
  const text = r.end && r.status === 'Present' ? 'Checked out' : r.status
  return `<span class="badge" style="--tone:${text === 'Absent' ? '#ffa38a' : text === 'Late' ? '#f5bd65' : attended(r) ? '#7edaae' : '#c7c1b7'}"><i></i>${text}</span>`
}
const staffHours = (r) =>
  r.start && r.end ? Math.max(0, minutes(r.end) - minutes(r.start)) : 0
const durationText = (n) => Math.floor(n / 60) + 'h ' + (n % 60) + 'm'
function staffDates(m) {
  const first = key(m) + '-01',
    end = m ? shift(key(m - 1) + '-01', -1) : today()
  let dates = []
  for (let d = first; d <= end; d = shift(d, 1)) dates.push(d)
  return dates
}
function staffStats(i, m, ls = monthWins(m, db.list)) {
  const ids = teamReps(i)
  const rows = staffDates(m).map((d) => staffRecord(i, d))
  const pay = ledger.pay[key(m)]?.[i] || {}
  const base =
    pay.base ??
    (isManager(i) ? 65000 + 2500 * (i - 10) : 30000 + 1500 * (i % 6))
  const bonus = pay.bonus || 0,
    deduction = pay.deduction || 0
  return {
    i,
    present: rows.filter(attended).length,
    leave: rows.filter((r) => r.status === 'Leave').length,
    absent: rows.filter((r) => r.status === 'Absent').length,
    hours: rows.reduce((a, r) => a + staffHours(r), 0),
    v: sum(ls.filter((l) => ids.includes(l.owner))),
    goal: goalPerRep() * ids.length,
    base,
    bonus,
    deduction,
    net: base + bonus - deduction,
  }
}
function staffLabel(i) {
  const n = staffNames()[i]
  return `<button type="button" class="plain staffLabel" onclick="staffHistory(${i})"><span class="avatar">${initials(n)}</span><span>${n}<small>${staffTitle(i)} · ${depts[staffTeam(i)]}</small></span></button>`
}
function staffHistory(i) {
  const rows = staffDates(staffMonth)
    .reverse()
    .map((d) => {
      const r = staffRecord(i, d)
      return tr(
        dayOf(d),
        attendanceBadge(r),
        r.start ? clock(r.start) : '—',
        r.end ? clock(r.end) : '—',
        r.end ? durationText(staffHours(r)) : '—',
        r.sample ? 'Sample' : esc(r.note) || '—',
        mayCorrect(i) ? btn('Edit', 'correctTime(' + i + ",'" + d + "')") : '',
      )
    })
    .join('')
  openForm(
    staffNames()[i] + ' · ' + mon(staffMonth),
    table('Day|Status|In|Out|Hours|Note|', rows),
  )
  $('modal').classList.add('wideModal')
  labelStaffTables($('modal'))
}
const mayCorrect = (i) =>
  role === 2 || (role === 1 && !isManager(i) && teamOf(i) === profileId)
function correctTime(i, date) {
  if (!mayCorrect(i)) return
  const r = staffRecord(i, date),
    choices = [
      'Present',
      'Late',
      'Leave',
      'Absent',
      'Day off',
      'Not checked in',
    ]
  openForm(
    staffNames()[i] + ' · ' + dayOf(date),
    pick('status', 'Status', choices, Math.max(0, choices.indexOf(r.status))) +
      '<div class="grid">' +
      field('start', 'Check-in', r.start, 'time') +
      field('end', 'Check-out', r.end, 'time') +
      '</div>' +
      field('note', 'Correction note', r.note || '', 'text', 'maxlength="160"'),
    (d) => {
      const status = choices[+d.status]
      if (attended({ status })) {
        if (!d.start) return error('Enter a check-in time.')
        if (d.end && d.end < d.start)
          return error('Check-out must follow check-in.')
        if (
          date === today() &&
          [d.start, d.end].some((t) => t > now().slice(11))
        )
          return error('Choose a time that has already passed.')
      } else d.start = d.end = ''
      ledger = readLedger() || ledger
      ;(ledger.days[date] ??= {})[i] = { ...d, status, by: profileName() }
      saveLedger()
      $('modal').close()
      draw()
    },
    'Save attendance',
  )
}
function payslip(i) {
  if (role !== 2) return
  const s = staffStats(i, staffMonth),
    n = staffNames()[i]
  openForm(
    'Draft payslip',
    `<div class="slipHead"><p>${product} · ${mon(staffMonth)} · Sample data</p><h2>${n}</h2>${staffTitle(i)} · ${depts[staffTeam(i)]}</div>
 <div class="line">${s.present} days attended · ${s.leave} leave · ${s.absent} absent · ${durationText(s.hours)} logged</div>
 <div class="line">${isManager(i) ? 'Team' : 'Individual'} revenue · ${money(s.v)} of ${money(s.goal)} (${pct(s.v, s.goal)})${meter(s.v, s.goal)}</div>
 ${field('base', 'Monthly salary (₹)', s.base, 'number', 'min="0" max="99999999" required')}
 <div class="grid">${field('bonus', 'Incentive (₹)', s.bonus, 'number', 'min="0" max="99999999" required') + field('deduction', 'Deductions (₹)', s.deduction, 'number', 'min="0" max="99999999" required')}</div>
 <div class="row line"><b>Estimated net pay</b><h2 id="netPay" class="push">${money(s.net)}</h2></div>
 <p>Full monthly salary. Attendance and targets are shown for review. Enter any adjustments manually. No tax calculations or payments.</p>
 <div class="line">${action('printer', 'Print / Save PDF', 'printSlip(' + i + ')')}</div>`,
    (d) => {
      if (+d.deduction > +d.base + +d.bonus)
        return error('Deductions exceed earnings.')
      ledger = readLedger() || ledger
      ;(ledger.pay[key(staffMonth)] ??= {})[i] = {
        base: +d.base,
        bonus: +d.bonus,
        deduction: +d.deduction,
      }
      const persisted = saveLedger()
      $('modal').close()
      draw()
      if (persisted) toast('Payslip draft saved')
    },
    'Save draft',
  )
  const f = $('editor').elements
  $('editor').oninput = () => {
    $('netPay').textContent = money(
      +f.base.value + +f.bonus.value - +f.deduction.value,
    )
  }
}
function printSlip(i) {
  if (role !== 2 || !$('editor').reportValidity()) return
  const d = Object.fromEntries(new FormData($('editor')))
  if (+d.deduction > +d.base + +d.bonus)
    return error('Deductions exceed earnings.')
  const paper = document.createElement('section')
  paper.id = 'payPrint'
  paper.innerHTML = '<h1>Draft payslip</h1>' + $('editor').innerHTML
  for (const input of paper.querySelectorAll('input')) {
    const amount = document.createElement('strong')
    amount.textContent = money(+d[input.name])
    input.replaceWith(amount)
  }
  paper.querySelector('button')?.remove()
  document.body.append(paper)
  try {
    window.print()
  } finally {
    paper.remove()
  }
}
function attendance() {
  ledger = readLedger() || ledger
  const ids = staffNames()
    .map((n, i) => i)
    .filter((i) =>
      role === 2
        ? staffDepartment < 0 || staffTeam(i) === staffDepartment
        : role === 1
          ? staffTeam(i) === profileId
          : i === staffKey(),
    )
  const payroll = role === 2 && attendanceTab === 1
  const chosen = ids.filter((i) => staffFilter === -1 || i === staffFilter)
  const filters = role
    ? `<select aria-label="Staff member" onchange="staffFilter=+this.value;draw()"><option value="-1">All staff</option>${ids.map((i) => `<option value="${i}" ${staffFilter === i ? 'selected' : ''}>${staffNames()[i]}</option>`).join('')}</select>`
    : ''
  const months = select(
    'Attendance month',
    Array.from({ length: 12 }, (_, i) => mon(i)),
    staffMonth,
    'staffMonth=+this.value;staffDate=staffMonth?shift(key(staffMonth-1)+"-01",-1):today();draw()'.replaceAll(
      '"',
      "'",
    ),
  )
  const teamControl =
    role === 2
      ? select(
          'Staff department',
          depts,
          staffDepartment,
          'staffDepartment=+this.value;staffFilter=-1;draw()',
          'All departments',
        )
      : ''
  let header = heading(
    'Attendance',
    role === 2
      ? staffDepartment < 0
        ? '10 employees and 2 team leads'
        : '5 employees and 1 team lead'
      : role
        ? 'My team · ' + depts[profileId]
        : 'My working hours',
    teamControl + filters + months,
  )
  if (role === 2)
    header += segment(
      ['Attendance', 'Payroll & targets'],
      attendanceTab,
      (i) => 'attendanceTab=' + i + ';draw()',
    )
  else {
    const mine = staffRecord(staffKey(), today())
    header += `<section class="box row checkStrip"><div class="marker">${svg('clock')}</div><div class="grow"><h3>${profileName()} · Today</h3><p>${mine.start ? 'Checked in at ' + clock(mine.start) : 'No check-in recorded'}${mine.end ? ' · Checked out at ' + clock(mine.end) : ''} · ${zone()}</p></div>${mine.end || (!mine.start && mine.by) ? attendanceBadge(mine) : action('clock', mine.start ? 'Check out' : 'Check in', 'checkOut()', 'primary')}</section>`
  }
  const won = monthWins(staffMonth, db.list)
  const stats = chosen.map((i) => staffStats(i, staffMonth, won))
  const tally = (k) => stats.reduce((a, s) => a + s[k], 0)
  if (payroll) {
    const selected = new Set(chosen.flatMap(teamReps))
    const total = sum(won.filter((l) => selected.has(l.owner))),
      goal = goalPerRep() * selected.size
    return (
      header +
      kpis(
        metric(
          'Monthly salaries',
          short(tally('base')),
          chosen.length + ' people',
        ),
        metric(
          'Estimated net pay',
          short(tally('net')),
          'Includes manual adjustments',
        ),
        metric('Revenue booked', short(total), short(goal) + ' target'),
        metric('Target reached', pct(total, goal), 'Team sales counted once'),
      ) +
      panel(
        'Payroll review · ' + mon(staffMonth),
        `<p>Sample salaries in INR. Each team lead’s target covers their five employees. Select a name for attendance or Payslip to review pay.</p>` +
          table(
            'Staff member|Present|Leave|Absent|Booked / target|Reached|Monthly salary|Net pay|',
            stats
              .map((s) =>
                tr(
                  staffLabel(s.i),
                  s.present,
                  s.leave,
                  s.absent,
                  short(s.v) + ' / ' + short(s.goal),
                  pct(s.v, s.goal) + meter(s.v, s.goal),
                  money(s.base),
                  money(s.net),
                  btn('Payslip', 'payslip(' + s.i + ')'),
                ),
              )
              .join(''),
          ),
      )
    )
  }
  const rows = chosen.map((i) => staffRecord(i, staffDate))
  const dateControl = `<input aria-label="Attendance date" type="date" value="${staffDate}" min="${key(11)}-01" max="${today()}" onchange="if(this.value&&this.checkValidity()){staffDate=this.value;staffMonth=Array.from({length:12},(_,i)=>key(i)).indexOf(staffDate.slice(0,7));draw()}">`
  const present = rows.filter(attended).length
  return (
    header +
    (role
      ? kpis(
          metric('Attended', present, 'Of ' + rows.length + ' people'),
          metric(
            staffDate === today() ? 'Still working' : 'Missing check-out',
            rows.filter((r) => r.start && !r.end).length,
            'Checked in without check-out',
          ),
          metric(
            'On leave',
            rows.filter((r) => r.status === 'Leave').length,
            'Approved leave',
          ),
          metric(
            'Absent',
            rows.filter((r) => r.status === 'Absent').length,
            'Recorded absences',
          ),
        )
      : '') +
    panel(
      'Daily register · ' + dayOf(staffDate),
      table(
        'Staff member|Status|Check-in|Check-out|Hours|',
        rows
          .map((r, n) =>
            tr(
              staffLabel(chosen[n]),
              attendanceBadge(r),
              r.start ? clock(r.start) : '—',
              r.end ? clock(r.end) : '—',
              r.end ? durationText(staffHours(r)) : '—',
              mayCorrect(chosen[n])
                ? btn(
                    'Edit',
                    'correctTime(' + chosen[n] + ",'" + staffDate + "')",
                  )
                : btn('History', 'staffHistory(' + chosen[n] + ')'),
            ),
          )
          .join(''),
      ),
      dateControl,
    ) +
    panel(
      'Monthly attendance · ' + mon(staffMonth),
      table(
        'Staff member|Days attended|Hours logged|Leave|Absent|Revenue target reached|',
        stats
          .map((s) =>
            tr(
              staffLabel(s.i),
              s.present,
              durationText(s.hours),
              s.leave,
              s.absent,
              pct(s.v, s.goal) + meter(s.v, s.goal),
              btn('History', 'staffHistory(' + s.i + ')'),
            ),
          )
          .join(''),
      ),
    ) +
    '<p>Check-in is automatic on first entry each day. Check out here when finished. Hours include completed shifts only. Earlier sample weekdays are for practice.</p>'
  )
}

function openPayroll() {
  if (role !== 2) return
  staffFilter = who
  staffDepartment = dept
  staffMonth = month
  staffDate = monthEnd()
  attendanceTab = 1
  navigate(8)
}
function presenceSummary() {
  if (role !== 2) return checkShortcut()
  ledger = readLedger() || ledger
  const present = staffNames().filter((_, i) =>
    attended(staffRecord(i, today())),
  ).length
  return action(
    'calendar-check',
    present + ' of 12 checked in today',
    'attendanceTab=0;staffMonth=0;staffDate=today();staffDepartment=staffFilter=-1;navigate(8)',
  )
}
function checkShortcut() {
  if (role === 2) return ''
  const r = staffRecord(staffKey(), today())
  return action(
    'calendar-check',
    r.end
      ? 'Checked out · ' + clock(r.end)
      : r.start
        ? 'Checked in · ' + clock(r.start)
        : 'Attendance',
    'navigate(8)',
  )
}

// The same register reads as labelled cards on a phone and a comparison table on desktop.
function labelStaffTables(root) {
  for (const t of root.querySelectorAll('table')) {
    t.classList.add('staffTable')
    const headers = Array.from(t.tHead.rows[0].cells, (th) => th.textContent)
    for (const row of t.tBodies[0].rows) {
      Array.from(row.cells).forEach(
        (cell, i) => (cell.dataset.label = headers[i]),
      )
    }
  }
}

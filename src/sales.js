const pct = (v, t) => (t ? Math.round((v / t) * 100) + '%' : '—')
const kpis = (...a) => '<div class="grid metrics">' + a.join('') + '</div>'
const stat = (label, value, caption, fn, extra = '') =>
  `<button class="box kpi ${extra}" onclick="${fn}"><p>${label} ${svg('arrow-up-right', 15)}</p><div class="num">${value}</div><small>${caption}</small></button>`
const repName = (i) => people[i] || 'Open pool'
const monthWins = (m, ls = snapshot()) =>
  ls.filter((l) => l.stage === 6 && l.won?.startsWith(key(m)))
const dayCalls = (d = activeDay) => {
  const start = shift(today(), d === 2 ? -6 : -d),
    end = d === 2 ? today() : start
  return db.logs.filter(
    (c) =>
      inScope(c.rep) &&
      c.time.slice(0, 10) >= start &&
      c.time.slice(0, 10) <= end,
  )
}
const monthCalls = () => {
  const m = key(month)
  return db.logs.filter((c) => inScope(c.rep) && c.time.startsWith(m))
}
const connected = (c) => c.filter((x) => connectedOut(x.out)).length
const booked = (c) => c.filter((x) => x.out === 4).length
const goalPerRep = () => db.goal || (h ? 100000 : 750000)
const repFilter = (i, p = 0) => {
  who = i
  region = channel = ''
  navigate(p)
}
const periodControl = () =>
  segment(
    ['Today', 'Yesterday', 'Last 7 days'],
    activeDay,
    (i) => 'activeDay=' + i + ';logPage=0;draw()',
  )
function showList(kind, s = -1) {
  const ls = snapshot().filter((l) => matchesGroup(l, kind, s))
  openForm(
    (kind === 'stage' ? stages[s] : kind === 'plan' ? planNames()[s] : kind) +
      ' · ' +
      ls.length,
    `<p>${money(sum(ls))} in plan value</p>` +
      ls
        .map(
          (l) =>
            `<div class="row line"><button type="button" class="plain grow" onclick="detail(${l.id})">${esc(l.name)}<small>${repName(l.owner)} · ${stages[l.stage]} ${l.stage === 6 ? dayOf(l.won) : l.due ? ' · ' + niceDate(l.due) : ''}</small></button><strong>${money(plans[l.plan])}</strong></div>`,
        )
        .join(''),
  )
}
function matchesGroup(l, kind, s) {
  switch (kind) {
    case 'stage':
      return l.stage === s
    case 'plan':
      return l.plan === s && active(l)
    case 'Stalled leads':
      return stale(l)
    case 'Open pipeline':
      return active(l)
    case 'This month':
      return l.stage === 6 && l.won?.startsWith(key(0))
    case 'Overdue':
      return late(l)
    case 'Callbacks due':
      return dueNow(l)
    case 'Wins':
      return l.stage === 6 && l.won?.startsWith(key(month))
    case 'Previous wins':
      return l.stage === 6 && l.won?.startsWith(key(month + 1))
    case 'Closing opportunities':
      return [4, 5].includes(l.stage)
    default:
      return true
  }
}
function liveMetrics(ls) {
  let open = ls.filter(active),
    due = ls.filter(dueNow),
    near = open.filter((l) => l.stage >= 4)
  return kpis(
    stat(
      'Open pipeline',
      money(sum(open)),
      open.length + ' active leads · Stages 1–6',
      "showList('Open pipeline')",
    ),
    role === 2
      ? stat(
          'Closing opportunities',
          money(sum(near)),
          near.length + ' leads in stages 5–6',
          "showList('Closing opportunities')",
        )
      : stat(
          'Signed this month',
          money(sum(monthWins(0, ls))),
          monthWins(0, ls).length + ' wins · ' + mon(0),
          "showList('This month')",
        ),
    stat(
      'Callbacks due',
      due.length,
      due.filter(late).length +
        ' overdue · ' +
        due.filter((l) => !late(l)).length +
        ' later today',
      "showList('Callbacks due')",
    ),
    stat(
      'Stalled leads',
      open.filter(stale).length,
      '7+ days without activity',
      "showList('Stalled leads')",
    ),
  )
}
function byStage(ls) {
  let count = stages
      .slice(0, 6)
      .map((_, i) => ls.filter((l) => l.stage === i).length),
    peak = Math.max(...count, 1)
  return panel(
    'Open leads by stage',
    stages
      .slice(0, 6)
      .map(
        (x, i) =>
          `<button class="stageRow" onclick="showList('stage',${i})"><span>${x}</span><span class="track"><i style="width:${(100 * count[i]) / peak}%;background:${colors[i]}"></i></span><b>${count[i]}</b></button>`,
      )
      .join(''),
    '<small>' + ls.filter(active).length + ' active</small>',
  )
}
function byPlan(ls) {
  let values = plans.map((_, i) =>
      sum(ls.filter((l) => l.plan === i && active(l))),
    ),
    peak = Math.max(...values, 1)
  return panel(
    'Pipeline by plan',
    `<div class="chart plan">${values.map((v, i) => `<button class="col" title="${money(v)}" onclick="showList('plan',${i})"><b>${short(v)}</b><i class="bar" style="height:${Math.max(2, (138 * v) / peak)}px;--index:${i};background:${colors[i]}"></i><small>${planNames()[i]}</small></button>`).join('')}</div>`,
    '<small>Open deals only</small>',
  )
}
function byArea(ls) {
  let groups = Array.from(new Set(ls.map((l) => area(l) || 'Other')))
    .map((a) => [a, ls.filter((l) => (area(l) || 'Other') === a).length])
    .sort((a, b) => b[1] - a[1])
  let start = 0,
    stops = groups
      .map(([a, n], i) => {
        let from = start
        start += (n / ls.length) * 100
        return colors[i % 8] + ' ' + from + '% ' + start + '%'
      })
      .join(',')
  return panel(
    h ? 'Open leads by segment' : 'Open leads by state',
    `<div class="areaGrid"><div class="ring" style="background:conic-gradient(${stops || '#eee 100%'})"><div><b>${ls.length}</b><small>leads</small></div></div><div>${groups.map(([a, n], i) => `<div class="row key"><i style="background:${colors[i % 8]}"></i>${esc(a)}<b class="push">${n}</b></div>`).join('')}</div></div>`,
    region ? linkTo('Clear', 'region="";draw()') : '',
  )
}
function dailyRows(c = dayCalls(), ls = visible()) {
  let rows = names()
    .map((i) => {
      let x = c.filter((r) => r.rep === i),
        o = ls.filter((l) => l.owner === i && late(l)).length
      return tr(
        linkTo(avatar(i), 'repFilter(' + i + ',2)'),
        x.length +
          ' / ' +
          target() * (activeDay === 2 ? 7 : 1) +
          meter(x.length, target() * (activeDay === 2 ? 7 : 1)),
        connected(x),
        pct(connected(x), x.length),
        booked(x),
        '<span class="' + (o ? 'danger' : 'good') + '">' + o + '</span>',
        btn(
          'Calendar',
          'who=' + i + ';mode="week";chooseDate(today());navigate(3)',
        ),
      )
    })
    .join('')
  return panel(
    'Daily team performance',
    table(
      'Employee|Calls / target|Connected|Connect %|Demos booked|Overdue now|Meetings',
      rows,
    ),
    periodControl(),
  )
}
function monthlyTable(ls, c) {
  let rows = names()
    .map((i) => {
      const x = c.filter((r) => r.rep === i),
        w = monthWins(
          month,
          ls.filter((l) => l.owner === i),
        ),
        v = sum(w),
        p = sum(
          monthWins(
            month + 1,
            ls.filter((l) => l.owner === i),
          ),
        )
      return tr(
        linkTo(avatar(i), 'repFilter(' + i + ')'),
        depts[teamOf(i)],
        x.length,
        pct(connected(x), x.length),
        booked(x),
        w.length,
        money(v),
        '<span class="' +
          (v >= p ? 'good' : 'danger') +
          '">' +
          (v >= p ? '+' : '−') +
          money(Math.abs(v - p)) +
          '</span>',
        pct(v, goalPerRep()) + meter(v, goalPerRep()),
      )
    })
    .join('')
  return panel(
    'Employee performance',
    table(
      'Employee|Department|Calls|Connect %|Demos|Wins|Booked|vs prior month|To goal',
      rows,
    ),
    who >= 0
      ? linkTo('All employees', 'repFilter(-1)')
      : '<small>Choose a name to drill down</small>',
  )
}
function urgent(ls) {
  let l = ls.filter(dueNow).sort((a, b) => a.due.localeCompare(b.due))
  return panel(
    'Urgent callbacks',
    table(
      'Account|Stage|Employee|Due|Value|',
      l
        .slice(0, 6)
        .map((x) =>
          tr(
            linkTo(esc(x.name), 'detail(' + x.id + ')'),
            badge(x.stage),
            repName(x.owner),
            '<span class="' +
              (late(x) ? 'danger' : '') +
              '">' +
              niceDate(x.due) +
              '</span>',
            money(plans[x.plan]),
            logAction(x.id),
          ),
        )
        .join(''),
    ),
    linkTo('All ' + l.length + ' due →', "showList('Callbacks due')"),
  )
}
function health(ls) {
  let open = ls.filter(active),
    won = ls.filter((l) => l.stage === 6),
    lost = ls.filter((l) => l.stage === 7)
  return [
    ['Verified contact', open.filter((l) => l.verified).length, open.length],
    ['Next callback set', open.filter((l) => l.due).length, open.length],
    ['In closing stages', open.filter((l) => l.stage >= 4).length, open.length],
    ['Win rate · won vs won + parked', won.length, won.length + lost.length],
  ]
    .map(
      ([label, v, t]) =>
        `<div class="health"><div class="row">${label}<small class="push">${v} / ${t} · ${pct(v, t)}</small></div>${meter(v, t)}</div>`,
    )
    .join('')
}
function activity() {
  const c = (role === 2 ? monthCalls() : dayCalls()).sort((a, b) =>
    b.time.localeCompare(a.time),
  )
  return (
    heading(
      'Activity',
      'Call history',
      scope() + (role === 2 ? monthSelector() : periodControl()),
    ) +
    kpis(
      metric('Calls logged', c.length, 'Selected period'),
      metric(
        'Connected',
        connected(c),
        pct(connected(c), c.length) + ' connection rate',
      ),
      metric(
        'No answer or busy',
        c.filter((x) => x.out < 2).length,
        'Call attempts',
      ),
      metric('Demos booked', booked(c), 'Call outcomes'),
    ) +
    logRows(c)
  )
}
const logAction = (id) =>
  role === 2
    ? btn('Details', 'detail(' + id + ')')
    : action('phone-call', 'Log call', 'callForm(' + id + ')', 'primary')
function todayPage() {
  const ls = visible(),
    sorted = ls
      .filter(active)
      .sort((a, b) => (a.due || 'z').localeCompare(b.due || 'z')),
    c = dayCalls(0),
    goal = target() * names().length
  let lists = [
    sorted.filter(late),
    sorted.filter((l) => dueNow(l) && !late(l)),
    sorted.filter((l) => l.due && l.due.slice(0, 10) > today()),
    sorted.filter(stale),
  ]
  if (
    !lists[queueTab].length &&
    queueTab === 0 &&
    selectedLead === -1 &&
    lists[1].length &&
    automaticTab
  )
    queueTab = 1
  automaticTab = false
  let list = lists[queueTab],
    l = list.find((x) => x.id === selectedLead) || list[0]
  const tabs = segment(
    ['Overdue', 'Due today', 'Upcoming', 'Stalled 7+ days'].map(
      (x, i) => x + ' <em>' + lists[i].length + '</em>',
    ),
    queueTab,
    (i) => 'queueTab=' + i + ';draw()',
  )
  const name = role
    ? 'Team queue'
    : 'Good ' +
      (new Date().getHours() < 12
        ? 'morning'
        : new Date().getHours() < 17
          ? 'afternoon'
          : 'evening') +
      ', ' +
      people[profileId].split(' ')[0]
  let content =
    list
      .map(
        (x) =>
          `<div class="row queueRow ${x === l ? 'selected' : ''}"><button class="plain grow" onclick="selectedLead=${x.id};draw()"><b>${esc(x.name)}</b> ${badge(x.stage)}<p class="${late(x) ? 'danger' : ''}">${esc(x.contact) || 'No contact'} · ${niceDate(x.due)}</p><small>Last call · ${esc(noteText(lastCalls.get(x.id)))}</small></button>${logAction(x.id)}${icon('chevron-right', 'Lead details', 'detail(' + x.id + ')')}</div>`,
      )
      .join('') || empty('No callbacks in this view')
  let focus = l
    ? panel(
        esc(l.name),
        `<p>${esc(l.area)} · ${repName(l.owner)}</p><div class="inset grid"><div><small>Primary contact</small><h3>${esc(l.contact) || '—'}</h3><p>${esc(displayPhone(l))}</p></div><div><small>${planNames()[l.plan]}</small><h3>${money(plans[l.plan])}</h3></div></div><small>Last call</small><p>${esc(noteText(lastCalls.get(l.id)))}</p><div class="row line">${role === 2 ? '' : meetLink(l.id)}${btn('View account', 'detail(' + l.id + ')')}</div>`,
        badge(l.stage),
      )
    : ''
  return (
    heading(name, 'Daily call queue', scope()) +
    kpis(
      metric(
        'Daily call target',
        c.length + ' of ' + goal + ' calls',
        meter(c.length, goal),
      ),
      metric('Overdue', lists[0].length, 'Need immediate attention'),
      metric('Due today', lists[1].length, 'Scheduled callbacks'),
    ) +
    nextCard() +
    tabs +
    `<div class="grid queue"><div class="box queueList">${content}</div><div>${focus}</div></div>`
  )
}
const searchField = (fn) =>
  `<input aria-label="Search accounts" type="search" class="grow" value="${esc(query)}" placeholder="Search accounts, contacts, cities…" oninput="query=this.value;${fn}">`
const results = () =>
  snapshot().filter(
    (l) =>
      (l.name + ' ' + l.contact + ' ' + l.area + ' ' + repName(l.owner))
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (!subset || (l.owner < 0 ? 'Open pool' : 'Assigned') === subset) &&
      (page !== 5 ||
        ((filter < 0 || l.stage === filter) &&
          (planFilter < 0 || l.plan === planFilter))) &&
      (page !== 1 || boardMode !== 2 || l.stage >= 6),
  )
function dropCard(e, i) {
  e.preventDefault()
  e.currentTarget.classList.remove('over')
  let id = e.dataTransfer.getData('text/aivi')
  if (
    id &&
    role !== 2 &&
    visible().some((l) => String(l.id) === id) &&
    db.list[id].stage !== i
  )
    detail(+id, i)
}
function directoryTable() {
  let ls = sortAccounts()
  return panel(
    ls.length + ' accounts',
    table(
      (role === 1 ? 'Select|' : '') +
        'Account|Contact|Stage|Plan|Employee|Callback|Action',
      ls
        .map((l) =>
          tr(
            ...(role === 1
              ? [
                  '<input type="checkbox" aria-label="Select ' +
                    esc(l.name) +
                    '" value="' +
                    l.id +
                    '">',
                ]
              : []),
            linkTo(esc(l.name), 'detail(' + l.id + ')') +
              '<small>' +
              esc(l.area) +
              '</small>',
            esc(l.contact) || '—',
            badge(l.stage),
            money(plans[l.plan]),
            repName(l.owner),
            niceDate(l.due),
            logAction(l.id),
          ),
        )
        .join(''),
    ),
    role === 1 ? action('users', 'Assign selected', 'assignSelected()') : '',
  )
}
function assignSelected() {
  let ids = Array.from(
    document.querySelectorAll('#content input:checked'),
    (x) => +x.value,
  )
  if (!ids.length) return toast('Select at least one account first.')
  if (ids.some((id) => db.list[id].stage === 6))
    return toast('Exclude won accounts to keep revenue attribution.')
  openForm(
    'Assign ' + ids.length + ' accounts',
    pick('rep', 'New owner', people, -1, 'Choose an employee') +
      '<small>Existing calendar events stay with the original host.</small>',
    (d) => {
      if (+d.rep < 0) return error('Choose an employee.')
      ids.forEach((id) => (db.list[id].owner = +d.rep))
      commit('Assignments saved')
    },
    'Assign',
  )
}
function deals() {
  let ls = visible().filter((l) => l.stage === 5 || l.stage === 6)
  return (
    heading(h ? 'Deals & proposals' : 'Deals & MOU', 'Stages 6–7', scope()) +
    kpis(
      metric('Combined value', money(sum(ls)), ls.length + ' opportunities'),
      metric(stages[5], ls.filter((l) => l.stage === 5).length, 'Pending'),
      metric(stages[6], ls.filter((l) => l.stage === 6).length, 'All wins'),
    ) +
    segment(
      ['All deals', stages[5], stages[6]],
      dealTab,
      (i) => 'dealTab=' + i + ';draw()',
    ) +
    panel(
      'Agreements',
      table(
        'Account|Stage|Plan|Employee|Close date|Value',
        ls
          .filter((l) => !dealTab || l.stage === dealTab + 4)
          .map((l) =>
            tr(
              linkTo(esc(l.name), 'detail(' + l.id + ')'),
              badge(l.stage),
              planNames()[l.plan],
              repName(l.owner),
              niceDate(l.won),
              money(plans[l.plan]),
            ),
          )
          .join(''),
      ),
    )
  )
}
function teamDirectory() {
  let c = dayCalls(0)
  return (
    '<div class="grid team">' +
    names()
      .map((i) => {
        let ls = db.list.filter((l) => l.owner === i),
          calls = c.filter((x) => x.rep === i).length
        return panel(
          avatar(i),
          `<p>${depts[teamOf(i)]} · ${roster()[1][teamOf(i)]} · ${ls.length} accounts</p><div class="line">Calls today · ${calls} / ${target()}${meter(calls, target())}</div><h3>${money(sum(ls.filter(active)))} open</h3><div class="row line">${btn('Performance', 'repFilter(' + i + ')')}${action('calendar-days', 'Calendar', 'who=' + i + ';mode="week";navigate(3)')}</div>`,
        )
      })
      .join('') +
    '</div>'
  )
}
function attendance() {
  let status = ['Present', 'Late', 'Absent', 'Signed out'],
    signins = [
      '09:10',
      '09:45',
      '10:48',
      '—',
      '09:55',
      '09:30',
      '09:18',
      '10:22',
      '09:34',
      '09:42',
    ],
    a =
      db.attendance?.day === today() ? db.attendance.data : [...baseAttendance]
  return (
    heading('Attendance', 'Sample roster · ' + dayOf(today()), scope()) +
    kpis(
      ...status.map((s, i) =>
        metric(s, names().filter((n) => a[n] === i).length, 'Today'),
      ),
    ) +
    panel(
      'Today’s roster',
      table(
        'Employee|Department|Sample sign-in|Status',
        names()
          .map((i) =>
            tr(
              avatar(i),
              depts[teamOf(i)],
              signins[i],
              role === 1
                ? select(
                    'Status for ' + people[i],
                    status,
                    a[i],
                    'updateStatus(' + i + ',+this.value)',
                  )
                : status[a[i]],
            ),
          )
          .join(''),
      ),
    )
  )
}
function updateStatus(i, v) {
  if (db.attendance?.day !== today())
    db.attendance = { day: today(), data: [...baseAttendance] }
  db.attendance.data[i] = v
  commit('Attendance updated')
}
function playbook() {
  return (
    heading('Playbook', 'Plans & scripts') +
    kpis(
      ...plans.map((v, i) => metric(planNames()[i], money(v), 'Plan value')),
    ) +
    [
      h
        ? 'Hi [Name], would you like a walkthrough of the launch readiness report for your app?'
        : 'Hi [Name], how does your placement team prepare final-year students for interviews? I’d love to show you our readiness dashboard.',
      h
        ? 'Can we schedule a short technical review with your team this week?'
        : 'Can we book a 30-minute walkthrough with your placement team to agree on a diagnostic pilot?',
    ]
      .map((t, i) =>
        panel(
          i ? 'Book a demo' : 'First conversation',
          '<p id="script' + i + '">' + t + '</p>',
          action(
            'copy',
            'Copy script',
            'copyText(document.getElementById("script' + i + '").textContent)',
          ),
        ),
      )
      .join('') +
    panel(
      'Working a lead',
      '<p>Add a verified phone or personal LinkedIn profile before moving a lead out of Start. Use Log call to set a callback, or schedule a demo in Meetings. Time blocks reserve availability without a meeting link.</p>',
    )
  )
}
function settings() {
  return (
    heading('Settings', 'Workspace preferences') +
    panel(
      'Appearance',
      segment(
        ['Light', 'Dark'],
        db.dark ? 1 : 0,
        (i) => 'db.dark=' + !!i + ';commit("Theme saved")',
      ),
    ) +
    panel(
      'Workspace targets',
      `<div class="grid">${field('calls', 'Daily calls per person', target(), 'number', 'id="dailyTarget" min="1" max="999" required' + (role ? '' : ' disabled'))}${field('revenue', 'Monthly bookings per person (₹)', goalPerRep(), 'number', 'id="monthlyTarget" min="1" max="999999999" required' + (role ? '' : ' disabled'))}</div>${role ? action('check', 'Save targets', 'setGoals()', 'primary') : '<small>Team leads and executives manage targets.</small>'}`,
    ) +
    panel(
      'Demo data',
      '<p>Only this browser stores changes. Resetting replaces the sample records and calendar for ' +
        product +
        '.</p>',
      btn('Reset demo', 'resetDemo()', 'danger'),
    )
  )
}
function setGoals() {
  let a = $('dailyTarget'),
    b = $('monthlyTarget')
  if (a.reportValidity() && b.reportValidity()) {
    db.target = +a.value
    db.goal = +b.value
    commit('Targets updated')
  }
}

function departments(ls, c) {
  if (!role || who >= 0) return ''
  const rows = depts
    .map((name, i) => {
      const reps = names().filter((n) => teamOf(n) === i)
      if (!reps.length) return ''
      const leads = ls.filter((l) => reps.includes(l.owner)),
        calls = c.filter((x) => reps.includes(x.rep))
      const wins = monthWins(month, leads),
        v = sum(wins),
        goal = goalPerRep() * reps.length
      const before = sum(monthWins(month + 1, leads)),
        delta = v - before
      return tr(
        linkTo(name, 'dept=' + i + ';who=-1;draw()'),
        reps.length,
        calls.length,
        booked(calls),
        wins.length,
        money(v),
        money(goal),
        pct(v, goal) + meter(v, goal),
        '<span class="' +
          (delta >= 0 ? 'good' : 'danger') +
          '">' +
          (delta >= 0 ? '+' : '−') +
          money(Math.abs(delta)) +
          '</span>',
      )
    })
    .join('')
  return panel(
    'Department comparison',
    table(
      'Department|Employees|Calls|Demos|Wins|Booked|Goal|To goal|vs prior month',
      rows,
    ),
    dept >= 0
      ? linkTo('All departments', 'dept=-1;draw()')
      : '<small>' + mon(month) + '</small>',
  )
}
let logPage = 0
function logRows(c) {
  const pages = Math.max(1, Math.ceil(c.length / 40))
  logPage = Math.min(logPage, pages - 1)
  let pager =
    '<div class="row">' +
    icon(
      'chevron-left',
      'Earlier page',
      'logPage=Math.max(0,logPage-1);draw()',
    ) +
    '<small>Page ' +
    (logPage + 1) +
    ' of ' +
    pages +
    '</small>' +
    icon('chevron-right', 'Next page', 'logPage++;draw()') +
    '</div>'
  return panel(
    'Timestamped call log',
    table(
      'Date and time|Employee|Account|Outcome|Notes',
      c
        .slice(logPage * 40, logPage * 40 + 40)
        .map((x) =>
          tr(
            niceDate(x.time),
            repName(x.rep),
            linkTo(esc(db.list[x.id].name), 'detail(' + x.id + ')'),
            outcomes()[x.out],
            '<div class="notes">' + esc(noteText(x)) + '</div>',
          ),
        )
        .join(''),
    ),
    pages > 1 ? pager : '',
  )
}

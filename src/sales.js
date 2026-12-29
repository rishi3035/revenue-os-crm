const pct = (v, t) => (t ? Math.round((v / t) * 100) + '%' : '—')
const kpis = (...a) => '<div class="grid metrics">' + a.join('') + '</div>'
const stat = (label, value, caption, fn, extra = '') =>
  `<button class="box kpi ${extra}" onclick="${fn}"><p>${label} ${svg('arrow-up-right', 15)}</p><div class="num">${value}</div><small>${caption}</small></button>`
const repName = (i) => people[i] || 'Open pool'
const monthWins = (m, ls = snapshot()) =>
  ls.filter((l) => isWonStage(l.stage) && l.won?.startsWith(key(m)))
const dayCalls = (d = activeDay) => {
  const start = shift(today(), d === 2 ? -6 : -d),
    end = d === 2 ? today() : start
  return callsBetween(start, end)
}
const monthCalls = () => {
  const m = key(month)
  return callsBetween(m + '-01', m + '-31')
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
    `<p>${money(sum(ls))} in deal value</p>` +
      ls
        .map(
          (l) =>
            `<div class="row line"><button type="button" class="plain grow" onclick="detail(${l.id})">${esc(l.name)}<small>${repName(l.owner)} · ${stages[l.stage]} ${isWonStage(l.stage) ? dayOf(l.won) : l.due ? ' · ' + niceDate(l.due) : ''}</small></button><strong>${dealLabel(l)}</strong></div>`,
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
      return isWonStage(l.stage) && l.won?.startsWith(key(0))
    case 'Overdue':
      return late(l)
    case 'Callbacks due':
      return dueNow(l)
    case 'Wins':
      return isWonStage(l.stage) && l.won?.startsWith(key(month))
    case 'Previous wins':
      return isWonStage(l.stage) && l.won?.startsWith(key(month + 1))
    case 'Closing opportunities':
      return closing(l)
    default:
      return true
  }
}
function liveMetrics(ls) {
  let open = ls.filter(active),
    due = ls.filter(dueNow),
    near = open.filter(closing)
  return kpis(
    stat(
      'Open pipeline',
      money(sum(open)),
      open.length + ' active leads',
      "showList('Open pipeline')",
    ),
    role === 2
      ? stat(
          'Closing opportunities',
          money(sum(near)),
          near.length + ' leads close to a decision',
          "showList('Closing opportunities')",
        )
      : stat(
          'Booked this month',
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
  const ids = stageOrder().filter(isOpenStage)
  const count = stages.map((_, i) => ls.filter((l) => l.stage === i).length)
  const peak = Math.max(1, ...ids.map((i) => count[i]))
  return panel(
    'Open leads by stage',
    ids
      .map(
        (i) =>
          `<button class="stageRow" onclick="showList('stage',${i})"><span>${stages[i]}</span><span class="track"><i style="width:${(100 * count[i]) / peak}%;background:${colors[i]}"></i></span><b>${count[i]}</b></button>`,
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
        linkTo(
          avatar(i),
          'trendRange=' + [3, 4, 5][activeDay] + ';repFilter(' + i + ',2)',
        ),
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
      (h ? 'Company' : 'College') + '|Stage|Employee|Due|Value|',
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
            dealLabel(x),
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
    won = ls.filter((l) => isWonStage(l.stage)),
    lost = ls.filter((l) => l.stage === 7)
  return [
    ['Verified contact', open.filter((l) => l.verified).length, open.length],
    ['Next callback set', open.filter((l) => l.due).length, open.length],
    ['In closing stages', open.filter(closing).length, open.length],
    [
      'Win rate · won vs won + not interested',
      won.length,
      won.length + lost.length,
    ],
  ]
    .map(
      ([label, v, t]) =>
        `<div class="health"><div class="row">${label}<small class="push">${v} / ${t} · ${pct(v, t)}</small></div>${meter(v, t)}</div>`,
    )
    .join('')
}
function activity() {
  const c = rangeCalls()
  return (
    heading('Call log', 'Call history', scope() + rangeSelect() + logButton()) +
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
      metric(
        h ? 'Walkthroughs booked' : 'Demos booked',
        booked(c),
        'Call outcomes',
      ),
    ) +
    callSearch(c)
  )
}
const logAction = (id) =>
  role === 2
    ? btn('Details', 'detail(' + id + ')')
    : action('phone-call', 'Log call', 'callForm(' + id + ')', 'primary')
function todayPage() {
  if (focusSet && focusSet.key !== focusScope()) focusSet = null
  if (focusSet) return focusPanel()
  const ls = snapshot(),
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
    ['Overdue', 'Later today', 'Upcoming', 'Stalled 7+ days'].map(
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
        `<p>${esc(l.area)} · ${repName(l.owner)}</p><div class="inset grid"><div><small>Primary contact</small><h3>${esc(l.contact) || '—'}</h3><p>${esc(displayPhone(l))}</p></div><div><small>${planNames()[l.plan]}</small><h3>${dealLabel(l)}</h3></div></div><small>Last call</small><p>${esc(noteText(lastCalls.get(l.id)))}</p><div class="row line">${role === 2 ? '' : meetLink(l.id)}${btn('View details', 'detail(' + l.id + ')')}</div>`,
        badge(l.stage),
      )
    : ''
  return (
    heading(name, 'Daily call queue', scope() + logButton()) +
    (region || channel
      ? `<div class="row filters">${esc([region, channel].filter(Boolean).join(' · '))}${btn('Clear location and partner', "region=channel='';automaticTab=true;queueTab=0;draw()")}</div>`
      : '') +
    `<div class="dailyHub">${callbackCard(lists[0][0], lists[1][0], lists[0].length)}${todayProgress(c, goal, lists[0].length, lists[1].length)}</div>` +
    visitPanel() +
    nextCard() +
    `<div class="queueTabs">${tabs}</div><div class="grid queue"><div class="box queueList">${content}</div><div>${focus}</div></div>`
  )
}
const searchField = (fn) =>
  `<input aria-label="Search leads" type="search" class="grow" value="${esc(query)}" placeholder="Search leads, contacts, cities…" oninput="query=this.value;${fn}">`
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
      (page !== 1 || boardMode !== 2 || !active(l)),
  )
function dropCard(e, i) {
  e.preventDefault()
  e.currentTarget.classList.remove('over')
  let id = e.dataTransfer.getData('text/aivi')
  if (
    id &&
    visible().some((l) => String(l.id) === id) &&
    db.list[id].stage !== i
  )
    detail(+id, i)
}
// Large account tables render in batches. Append in place so checked
// leads and horizontal scroll are preserved. Print always includes every row.
let pendingRows
const batchSize = 40
function batchedTable(heads, items, row) {
  const first = items.slice(0, batchSize).map(row).join('')
  const left = items.length - batchSize
  pendingRows = left > 0 ? { items, row, offset: batchSize } : null
  return (
    table(heads, first) +
    (left > 0
      ? btn(
          'Show more · ' + left + ' left',
          'appendRows()',
          'moreRows tableMore',
        )
      : '')
  )
}
function appendRows(count = batchSize) {
  const button = document.querySelector('#content .tableMore')
  if (!pendingRows || !button) return
  const { items, row, offset } = pendingRows
  const next = Math.min(items.length, offset + count)
  const body = button.previousElementSibling.querySelector('tbody')
  body.insertAdjacentHTML(
    'beforeend',
    items.slice(offset, next).map(row).join(''),
  )
  if (next === items.length) {
    button.remove()
    pendingRows = null
  } else {
    pendingRows.offset = next
    button.textContent = 'Show more · ' + (items.length - next) + ' left'
  }
}
window.addEventListener('beforeprint', () => appendRows(Infinity))

function directoryTable() {
  let ls = sortAccounts()
  return panel(
    ls.length + ' leads',
    batchedTable(
      (role ? 'Select|' : '') +
        (h ? 'Company' : 'College') +
        '|Contact|Stage|Value|Employee|Callback|Action',
      ls,
      (l) =>
        tr(
          ...(role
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
          dealLabel(l),
          repName(l.owner),
          niceDate(l.due),
          logAction(l.id),
        ),
    ),
    role ? action('users', 'Assign selected', 'assignSelected()') : '',
  )
}
function assignSelected() {
  let ids = Array.from(
    document.querySelectorAll('#content input:checked'),
    (x) => +x.value,
  )
  if (!ids.length) return toast('Select at least one lead first.')
  if (ids.some((id) => isWonStage(db.list[id].stage)))
    return toast('Exclude won leads to keep revenue attribution.')
  openForm(
    'Assign ' + ids.length + ' leads',
    pick('rep', 'New owner', people, -1, 'Choose an employee') +
      '<small>Existing calendar events stay with the original host.</small>',
    (d) => {
      if (!mayAssign(+d.rep)) return error('Choose an active employee on your team.')
      ids.forEach((id) => (db.list[id].owner = +d.rep))
      commit('Assignments saved')
    },
    'Assign',
  )
}
function deals() {
  let ls = visible().filter(
    (l) =>
      isWonStage(l.stage) ||
      l.stage === 5 ||
      (!h && [9, 4, 10].includes(l.stage)),
  )
  const pending = ls.filter(active),
    signed = ls.filter((l) => isWonStage(l.stage))
  return (
    heading(
      h ? 'Deals & proposals' : 'Deals & MOU',
      'Agreements and closed sales',
      scope(),
    ) +
    kpis(
      metric('Combined value', short(sum(ls)), ls.length + ' opportunities'),
      metric('In progress', pending.length, short(sum(pending)) + ' potential'),
      metric('Won', signed.length, short(sum(signed)) + ' booked'),
    ) +
    segment(
      ['All deals', 'In progress', 'Won'],
      dealTab,
      (i) => 'dealTab=' + i + ';draw()',
    ) +
    panel(
      'Agreements',
      batchedTable(
        (h ? 'Company' : 'College') + '|Stage|Plan|Employee|Close date|Value',
        ls.filter(
          (l) => !dealTab || (dealTab === 1 ? active(l) : isWonStage(l.stage)),
        ),
        (l) =>
          tr(
            linkTo(esc(l.name), 'detail(' + l.id + ')'),
            badge(l.stage),
            planNames()[l.plan],
            repName(l.owner),
            niceDate(l.won),
            dealLabel(l),
          ),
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
          `<p>${depts[teamOf(i)]} · ${roster()[1][teamOf(i)]} · ${ls.length} leads</p><div class="line">Calls today · ${calls} / ${target()}${meter(calls, target())}</div><h3>${money(sum(ls.filter(active)))} open</h3><div class="row line">${btn('Performance', 'repFilter(' + i + ')')}${action('calendar-days', 'Calendar', 'who=' + i + ';mode="week";navigate(3)')}</div>`,
        )
      })
      .join('') +
    '</div>'
  )
}
function playbook() {
  if (!h)
    return heading('Playbook', 'Daily practice') + '<div id="campusBook"></div>'
  return heading('Playbook', 'Plans & scripts') + planScripts()
}
function planScripts() {
  return (
    (h
      ? kpis(
          ...plans.map((v, i) =>
            metric(planNames()[i], money(v), 'Plan value'),
          ),
        )
      : metric(
          'Annual campus pricing',
          studentPriceLabel(),
          'Per student per year · Confirm the student count after the demo.',
        )) +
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
      '<p>Add a verified phone or personal LinkedIn profile before advancing a lead. Choose Follow up later for a scheduled callback. Use Not interested for a firm decline. Use Log call to set a callback, or schedule a demo in Meetings. Time blocks reserve availability without a meeting link.</p>',
    )
  )
}
function settings() {
  return (
    heading('Settings', 'Workspace preferences', createAccountButton()) +
    (role ? panel('Account management', '<p>Review accounts and manage access for your team.</p>', action('users','Manage accounts','showAccounts()')) : '') +
    panel(
      'Workspace targets',
      `<div class="grid">${field('calls', 'Daily calls per person', target(), 'number', 'id="dailyTarget" min="1" max="999" required' + (role ? '' : ' disabled'))}${field('revenue', 'Monthly bookings per person (₹)', goalPerRep(), 'number', 'id="monthlyTarget" min="1" max="999999999" required' + (role ? '' : ' disabled'))}</div>${role ? action('check', 'Save targets', 'setGoals()', 'primary') : '<small>Team leads and executives manage targets.</small>'}`,
    ) +
    panel(
      'Demo data',
      '<p>Only this browser stores changes. Resetting replaces the records, calendar, attendance and draft payslips for ' +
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
      'logPage=Math.max(0,logPage-1);refreshLogs()',
    ) +
    '<small>Page ' +
    (logPage + 1) +
    ' of ' +
    pages +
    '</small>' +
    icon('chevron-right', 'Next page', 'logPage++;refreshLogs()') +
    '</div>'
  return panel(
    'Call history · ' + c.length,
    table(
      'Date and time|Employee|' +
        (h ? 'Company' : 'College') +
        ' / contact|Outcome|Discussion|Stage after call|Next step|',
      c
        .slice(logPage * 40, logPage * 40 + 40)
        .map((x) =>
          tr(
            niceDate(x.time),
            esc(x.by || repName(x.rep)),
            linkTo(esc(db.list[x.id].name), 'detail(' + x.id + ')') +
              '<small>' +
              esc(x.person || db.list[x.id].contact) +
              '</small>',
            outcomes()[x.out],
            '<div class="notes">' + esc(noteText(x)) + '</div>',
            x.stage != null ? badge(+x.stage) : '—',
            esc(x.next || '') +
              (x.due ? '<small>' + niceDate(x.due) + '</small>' : ''),
            btn('History', 'thread(' + x.id + ')') +
              (role !== 2 && inScope(db.list[x.id].owner)
                ? btn('Log call', 'callForm(' + x.id + ')')
                : ''),
          ),
        )
        .join(''),
    ),
    pages > 1 ? pager : '',
  )
}

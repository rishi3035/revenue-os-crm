let trendRange = 1,
  trend,
  teamMode = 0,
  directoryMode = 0,
  boardMode = 0,
  accountSort = 0,
  planFilter = -1,
  rankOrder = 0
const rangeLabels = [
  'Last 30 days',
  'Last 13 weeks',
  'Last 12 months',
  'Today',
  'Yesterday',
  'Last 7 days',
  'Last 6 months',
]
const rangeSelect = () =>
  select(
    'Date range',
    rangeLabels,
    trendRange,
    'trendRange=+this.value;logPage=0;draw()',
  )
const rangeMonths = () => trendRange === 2 || trendRange === 6
const reportEnd = () => (trendRange === 4 ? shift(today(), -1) : today())
const rangeSize = () => [30, 13, 12, 1, 1, 7, 6][trendRange]
const rangeSpan = () => (trendRange === 1 ? 7 : 1)
const dateRange = () => [
  rangeMonths()
    ? key(rangeSize() - 1) + '-01'
    : shift(reportEnd(), 1 - rangeSpan() * rangeSize()),
  reportEnd(),
]
const monthEnd = () => (month ? shift(key(month - 1) + '-01', -1) : today())
const summaryMoney = (n) =>
  n >= 100000
    ? short(n)
    : n >= 1000
      ? '₹' + +(n / 1000).toFixed(1) + 'k'
      : money(n)
const monthShort = (date) => dayOf(date, { month: 'short' })
const planLabels = () =>
  h
    ? ['Builder Pro', 'Agency', 'Enterprise']
    : ['Starter', 'Growth', 'Pro', 'University']
const trendData = (ls) => {
  const end = reportEnd(),
    qty = rangeSize(),
    span = rangeSpan()
  const won = ls.filter((l) => isWonStage(l.stage) && l.won)
  function collection(offset) {
    return Array.from({ length: qty }, (_, i) => {
      const back = qty - 1 - i + offset
      let first = rangeMonths()
        ? key(back) + '-01'
        : shift(end, 1 - (back + 1) * span)
      let last = rangeMonths()
        ? back === 0
          ? end
          : shift(key(back - 1) + '-01', -1)
        : shift(end, -back * span)
      let accounts = won.filter((l) => l.won >= first && l.won <= last)
      return {
        first,
        last,
        accounts,
        v: sum(accounts),
        label: rangeMonths() ? monthShort(first) : dayOf(first),
      }
    })
  }
  const data = collection(0),
    prior = collection(qty)
  const total = (arr) => sum(arr.flatMap((bucket) => bucket.accounts))
  const current = total(data),
    previous = total(prior)
  const high = Math.max(...[...data, ...prior].map((x) => x.v), 10000)
  const unit = 10 ** Math.floor(Math.log10(high / 4))
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
    .map((x) => x * unit)
    .find((x) => x * 4 >= high)
  return {
    data,
    prior,
    current,
    previous,
    high: step * 4,
    accounts: data.flatMap((x) => x.accounts),
  }
}
function openWon(accounts, title) {
  const sorted = [...accounts].sort((a, b) => b.won.localeCompare(a.won))
  openForm(
    title,
    `<p>${money(sum(accounts))} booked · ${accounts.length} deal${accounts.length === 1 ? '' : 's'}</p>` +
      (sorted
        .map(
          (l) =>
            `<div class="row line"><button type="button" class="plain grow" onclick="detail(${l.id})">${esc(l.name)}<small>${repName(l.owner)} · ${dayOf(l.won, { day: 'numeric', month: 'short', year: 'numeric' })}</small></button><strong>${money(dealValue(l))}</strong></div>`,
        )
        .join('') || empty('No won deals in this period')),
  )
}
// Shape-preserving cubic interpolation keeps local highs and lows at observed values.
function curve(points) {
  const dy = points.slice(1).map((p, i) => p[1] - points[i][1])
  const tangent = points.map((_, i) =>
    i === 0
      ? dy[0]
      : i === dy.length
        ? dy.at(-1)
        : dy[i - 1] * dy[i] <= 0
          ? 0
          : (2 * dy[i - 1] * dy[i]) / (dy[i - 1] + dy[i]),
  )
  return points.reduce((path, [x, y], i) => {
    if (!i) return 'M' + x + ',' + y
    const [a, b] = points[i - 1],
      d = (x - a) / 3
    return (
      path +
      ' C' +
      [a + d, b + tangent[i - 1] / 3, x - d, y - tangent[i] / 3, x, y].join(' ')
    )
  }, '')
}
function mixBar(accounts) {
  const total = sum(accounts)
  const values = plans.map((_, i) => sum(accounts.filter((l) => l.plan === i)))
  if (!total)
    return '<div class="mix empty">No revenue to break down by plan.</div>'
  // Apportion rounding so the displayed shares add up to 100%.
  const raw = values.map((v) => (100 * v) / total),
    shares = raw.map(Math.floor)
  raw
    .map((v, i) => ({ i, remainder: v - shares[i] }))
    .sort((a, b) => b.remainder - a.remainder)
    .slice(0, 100 - shares.reduce((a, b) => a + b, 0))
    .forEach((x) => shares[x.i]++)
  return `<div class="mix"><div class="mixHead">Revenue by plan</div><div class="strip">${values.map((v, i) => (v ? `<i style="flex:${v};background:${colors[i]}"></i>` : '')).join('')}</div><div class="mixLabels" style="--columns:${plans.length}">${values.map((v, i) => `<button onclick="openWon(trend.accounts.filter(l=>l.plan===${i}),planNames()[${i}])" title="${planNames()[i]} · ${money(v)}"><i style="background:${colors[i]}"></i>${planLabels()[i]}<b>${shares[i]}%</b></button>`).join('')}</div></div>`
}
const bucketLabel = (p) =>
  rangeMonths()
    ? dayOf(p.first, { month: 'long', year: 'numeric' })
    : dayOf(p.first) +
      (p.first === p.last ? '' : ' – ' + dayOf(p.last)) +
      ' ' +
      p.last.slice(0, 4)
function bookedChart() {
  const { data, prior, current, previous, high, accounts } = trend
  const diff = current - previous
  const display =
    diff === 0
      ? 'Unchanged'
      : !previous
        ? 'New revenue'
        : pct(Math.abs(diff), previous)
  if (data.length === 1) {
    return `<section class="box booked"><div class="row bookedTop"><h2>Booked revenue</h2><small class="push">${rangeLabels[trendRange]}</small></div>
    <div class="row chartTotal"><button class="plain countUp" onclick="openWon(trend.accounts,'Booked revenue')">${money(current)}</button></div>
    <p>${accounts.length} deals · ${display} ${diff > 0 ? 'higher' : diff < 0 ? 'lower' : ''} vs the day before</p>
    <div class="oneDay">${[data[0], prior[0]].map((p, i) => `<button class="plain" onclick="openWon(trend.${i ? 'prior' : 'data'}[0].accounts,'${dayOf(p.first)}')"><span class="row">${dayOf(p.first)} · ${p.accounts.length} deals<b class="push">${money(p.v)}</b></span>${meter(p.v, Math.max(current, previous))}</button>`).join('')}</div>${mixBar(accounts)}</section>`
  }
  const coords = (items) =>
    items.map((p, i) => [
      (1000 * i) / (items.length - 1),
      300 * (1 - p.v / high),
    ])
  const path = curve(coords(data))
  const n = trendRange === 0 ? 5 : 2
  const rangeText = (group) =>
    dayOf(group[0].first) +
    ' – ' +
    dayOf(group.at(-1).last, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  return `<section class="box booked">
 <div class="row bookedTop"><h2>Booked revenue</h2><div class="chartLegend push"><span><i></i>Selected period</span><span title="${rangeText(prior)}"><i></i>Previous period</span></div></div>
 <div class="row chartTotal"><button class="plain countUp" onclick="openWon(trend.accounts,'Booked revenue')">${money(current)}</button>
 <button class="delta ${diff < 0 ? 'behind' : ''}" onclick="openWon(trend.prior.flatMap(x=>x.accounts),'Previous period')" title="${rangeText(prior)} · ${money(previous)}">${diff ? svg(diff > 0 ? 'trending-up' : 'trending-down', 14) : ''}${display} <span>vs previous period</span></button></div>
 <p>${rangeText(data)} · ${rangeMonths() ? 'Monthly' : trendRange === 1 ? 'Weekly' : 'Daily'} bookings</p>
 <div class="plot"><div class="yLabels">${seq(5, (i) => `<span style="top:${25 * i}%">${summaryMoney(((4 - i) * high) / 4)}</span>`)}</div>
 <div id="curveArea">
 <svg class="curve" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="fillRevenue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--line)" stop-opacity=".29"/><stop offset="1" stop-color="var(--line)" stop-opacity=".015"/></linearGradient></defs>
 <path d="${path} L1000 300 L0 300 Z" fill="url(#fillRevenue)"/>
 <path class="priorLine" d="${curve(coords(prior))}" />
 <path class="salesLine" d="${path}" /></svg>
 <div class="xLabels">${data.map((p, i) => (i === data.length - 1 || (i % n === 0 && i < data.length - 1.5) ? `<span style="left:${(i * 100) / (data.length - 1)}%">${p.label}</span>` : '')).join('')}</div>
 <div id="cursor" hidden><i></i></div><div id="pointTip" hidden></div>
 <div class="points">${data.map((p, i) => `<button aria-label="${bucketLabel(p)}, ${money(p.v)} booked, previous ${money(prior[i].v)}" data-index="${i}" tabindex="${i === data.length - 1 ? 0 : -1}" onclick="selectPoint(event,${i})"></button>`).join('')}</div>
 </div></div>${mixBar(accounts)}</section>`
}
function selectPoint(e, i) {
  if (e.pointerType === 'touch' && $('pointTip').dataset.pin !== String(i)) {
    $('pointTip').dataset.pin = i
    pointAt(i)
    return
  }
  openWon(trend.data[i].accounts, bucketLabel(trend.data[i]))
}
function pointAt(i) {
  const tip = $('pointTip'),
    line = $('cursor'),
    zone = $('curveArea')
  const p = trend.data[i],
    b = trend.prior[i]
  const left = (i / (trend.data.length - 1)) * zone.clientWidth
  line.hidden = tip.hidden = false
  line.style.transform = `translateX(${left}px)`
  line.firstChild.style.top = (1 - p.v / trend.high) * 100 + '%'
  tip.innerHTML = `<b>${money(p.v)}</b><span>${bucketLabel(p)}</span><small>Prior · ${money(b.v)}<br>${bucketLabel(b)}</small>`
  const width = tip.offsetWidth
  tip.style.left =
    Math.max(
      -22,
      Math.min(
        zone.clientWidth - width + 6,
        left + (left > zone.clientWidth / 2 ? -width - 14 : 14),
      ),
    ) + 'px'
  tip.style.top =
    Math.max(
      -15,
      Math.min(
        zone.clientHeight - tip.offsetHeight + 8,
        zone.clientHeight * (1 - p.v / trend.high) - tip.offsetHeight / 2,
      ),
    ) + 'px'
}
function initTrend() {
  const area = $('curveArea')
  if (!area) return
  const points = Array.from(area.querySelectorAll('button'))
  function hide() {
    $('pointTip').hidden = $('cursor').hidden = true
    delete $('pointTip').dataset.pin
  }
  area.onpointerleave = (e) => {
    if (e.pointerType === 'mouse') hide()
  }
  points.forEach((el, i) => {
    el.onpointerenter = () => pointAt(i)
    el.onfocus = () => pointAt(i)
    el.onblur = hide
    el.onkeydown = (e) => {
      if (e.key === 'Escape') hide()
      let step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
      if (!step || !points[i + step]) return
      e.preventDefault()
      el.tabIndex = -1
      points[i + step].tabIndex = 0
      points[i + step].focus()
    }
  })
}
function monthPace(wins, goal) {
  const revenue = sum(wins),
    label = monthShort(monthEnd()),
    days = Number(shift(key(month - 1) + '-01', -1).slice(-2)),
    elapsed = Number(monthEnd().slice(-2))
  const progress = revenue / goal
  const amount = Math.abs(goal - revenue)
  const count = Math.ceil(days / 2),
    scale = Math.max(goal, revenue) * 1.22
  const status =
    revenue >= goal
      ? 'Goal met'
      : month
        ? 'Below goal'
        : progress >= elapsed / days
          ? 'On pace'
          : 'Behind pace'
  return `<section class="box pace">
 <div class="row"><h2>Monthly target</h2><span class="delta push ${['Goal met', 'On pace'].includes(status) ? '' : 'behind'}"><i></i>${status}</span></div>
 <div class="row pacePeriod">${monthSelector()}<small>${amount ? summaryMoney(amount) + (progress >= 1 ? ' above goal' : ' to go') : 'Target reached'}</small></div>
 <div class="paceValue"><b class="countUp">${pct(revenue, goal)}</b> <span>${short(revenue)} of ${short(goal)}</span></div>
 <div class="paceGraph"><i style="bottom:${(100 * goal) / scale}%"><span>Goal ${short(goal)}</span></i>
 ${seq(count, (i) => {
   const d = Math.min((i + 1) * 2, days, elapsed)
   const future = 2 * i >= elapsed
   const v = sum(wins.filter((l) => +l.won.slice(-2) <= d))
   const date = label + ' ' + d
   return `<button class="${d === elapsed ? 'latest' : ''}" style="--i:${i};--v:${(v * 100) / scale}%" ${future ? 'disabled' : `aria-label="Booked by ${date} · ${money(v)}" data-tip="${date} · ${short(v)}" onclick="openWon(monthWins(month).filter(l=>+l.won.slice(-2)<=${d}),'Booked through ${date}')"`}>${future ? '' : '<span></span>'}</button>`
 })}</div>
 <div class="paceAxis"><span>1 ${label}</span><span>15 ${label}</span><span>${days} ${label}</span></div>
 </section>`
}
function nextAgenda() {
  const upcoming = events()
      .filter((e) => !ended(e) && e.type !== 2)
      .slice(0, 3),
    e = upcoming[0]
  const until = e
    ? Math.round((new Date(e.date + 'T' + e.start) - Date.now()) / 60000)
    : 0
  const countdown =
    until <= 0
      ? 'In progress'
      : until >= 1440
        ? dayOf(e.date)
        : (until >= 60 ? Math.floor(until / 60) + 'h ' : '') +
          (until % 60) +
          ' min'
  return `<section class="box upcoming"><div class="row"><div class="grow"><h2>Next up</h2><p>${!role ? 'Your' : who >= 0 ? people[who] + '’s' : 'Team'} calendar</p></div>${icon('calendar-days', 'Open calendar', e ? `chooseDate('${e.date}');navigate(3)` : 'navigate(3)')}</div>
 ${
   e
     ? `<div class="row firstEvent"><div class="marker">${svg('video', 19)}</div><div class="grow">${linkTo(esc(e.title), 'eventInfo(' + e.id + ')')}<p>${e.date === today() ? 'Today' : dayOf(e.date)} · ${clock(e.start)}${role ? ' · ' + people[e.rep] : ''}</p></div></div>
 <div class="row joinRow"><div class="grow"><b>${countdown}</b> ${until > 0 && until < 1440 ? '<small>from now</small>' : ''}</div>${join(e)}</div>
 ${upcoming
   .slice(1)
   .map(
     (item) =>
       `<button class="later" onclick="eventInfo(${item.id})"><small>${item.date !== today() ? dayOf(item.date) + ' · ' : ''}${clock(item.start)}</small><span>${esc(item.title)}</span>${svg('chevron-right', 13)}</button>`,
   )
   .join('')}`
     : empty('No upcoming meetings') +
       action('calendar-days', 'View calendar', 'navigate(3)')
 }</section>`
}

function chooseFilters() {
  openForm(
    'Filter dashboard',
    (role
      ? pick('department', 'Department', depts, dept, 'All departments') +
        pick('employee', 'Employee', people, who, 'All employees')
      : '') +
      `<label>${h ? 'Segment' : 'State'}${filterSelect('region', area, region)}</label><label>Partner${filterSelect('channel', (l) => l.partner, channel)}</label>` +
      '<p>Location and partner filters apply to leads, bookings and their calls. Calendar and targets use the selected employees.</p>' +
      btn('Reset filters', 'resetFilters();modal.close();draw()', 'ghost'),
    (d) => {
      dept = Number(d.department ?? -1)
      who = Number(d.employee ?? -1)
      if (dept >= 0 && who >= 0 && teamOf(who) !== dept)
        return error('Choose an employee in the selected department.')
      region = d.region
      channel = d.channel
      $('modal').close()
      draw()
    },
    'Apply filters',
  )
  if (role) {
    const f = $('editor').elements
    const update = () => {
      for (let o of f.employee.options)
        o.hidden =
          o.value >= 0 &&
          f.department.value >= 0 &&
          teamOf(o.value) != f.department.value
      if (f.employee.selectedOptions[0].hidden) f.employee.value = -1
    }
    f.department.onchange = update
    update()
  }
}
function filterSelect(name, get, current) {
  const list = [
    ...new Set(
      db.list
        .filter((l) => role === 2 || mayAssign(l.owner) || l.owner < 0)
        .map(get)
        .filter(Boolean),
    ),
  ].sort()
  return `<select name="${name}"><option value="">All</option>${list.map((s) => `<option ${s === current ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>`
}
function dashboard() {
  const ls = snapshot(),
    wins = monthWins(month, ls),
    revenue = sum(wins),
    prior = sum(monthWins(month + 1, ls)),
    change = revenue - prior
  const reps = names(),
    goal = goalPerRep() * reps.length,
    c = monthCalls(),
    calls = dayCalls(0),
    met = reps.filter(
      (i) => calls.filter((l) => l.rep === i).length >= target(),
    ).length
  const time = new Date().getHours(),
    greeting = time < 12 ? 'morning' : time < 17 ? 'afternoon' : 'evening'
  const activeFilters = [depts[dept], people[who], region, channel].filter(
    Boolean,
  )
  const filterText = activeFilters.length
    ? 'Filters · ' + activeFilters.length
    : 'Filters'
  const label = monthShort(monthEnd())
  trend = trendData(ls)
  const overall =
    role === 2
      ? `${money(trend.current)} booked across ${trend.accounts.length} deals · ${ls.filter(late).length} callbacks overdue.`
      : role
        ? `${met} of ${reps.length} employees reached today's call target. ${ls.filter(late).length} callbacks are overdue.`
        : `${calls.length} of ${target()} calls logged today. ${ls.filter(late).length} overdue callbacks and ${ls.filter((l) => dueNow(l) && !late(l)).length} later today.`
  const selectedCalls = rangeCalls()
  const top = `<div class="heroTitle"><div class="intro"><div class="row introLine"><div class="datePill"><i></i>${dayOf(today(), { weekday: 'long', month: 'long', day: 'numeric' })} · ${viewerRole()}</div>${role === 2 ? presenceSummary() : ''}</div>
 <h1>Good ${greeting}, ${profileName().split(' ')[0]}</h1><p>${overall}</p></div>
 <div class="heroControls">${scope()}${rangeSelect()}${action('sliders-horizontal', filterText, 'chooseFilters()')}${recapButton()}${logButton()}${createAccountButton()}</div></div>
 ${activeFilters.length ? `<div class="row filters"><b>${esc(activeFilters.join(' · '))}</b>${linkTo('Clear filters', 'resetFilters();draw()')}${region || channel ? '<small>Location and partner filters include related calls.</small>' : ''}</div>` : ''}
 ${role === 2 ? '' : dayPriorities(ls)}${periodSummary(selectedCalls)}${fieldSummary(ls)}<div class="heroPanels">${bookedChart()}${monthPace(wins, goal)}${role === 2 ? executiveBrief(ls) : nextAgenda()}</div>`
  const changeText =
    (change === 0
      ? 'No change'
      : (change < 0 ? '−' : '+') + short(Math.abs(change))) +
    ' vs ' +
    mon(month + 1) +
    (month ? '' : ' (full month)')
  const monthly = kpis(
    stat('Booked in ' + label, money(revenue), changeText, "showList('Wins')"),
    stat(
      'Deals won',
      wins.length,
      'Average value · ' + short(Math.round(revenue / (wins.length || 1))),
      "showList('Wins')",
    ),
    stat(
      'Calls in ' + label,
      c.length.toLocaleString('en-IN'),
      connected(c) + ' connected · ' + booked(c) + ' demos',
      'monthlyActivity()',
    ),
    stat(
      'Target reached',
      pct(revenue, goal),
      money(goal) + ' goal',
      "showList('Wins')",
    ),
  )
  const best = reps
    .map((i) => ({ i, v: sum(wins.filter((l) => l.owner === i)) }))
    .sort((a, b) => b.v - a.v)[0]
  const highlight =
    role && best?.v && reps.length > 1
      ? `<p class="driver">${linkTo(people[best.i], 'repFilter(' + best.i + ')')} led with ${short(best.v)} · ${pct(best.v, revenue)} of bookings</p>`
      : ''
  const report =
    `<div class="row sectionTitle"><h2>${mon(month)} results</h2><small>${month ? 'Full month' : 'Month to date'}</small>${highlight}</div>` +
    monthly +
    (role ? departments(ls, c) + monthlyTable(ls, c) : '') +
    panel(
      'Won deals · ' + mon(month),
      table(
        (h ? 'Company' : 'College') +
          '|Employee|Plan|Close date|Booked revenue',
        wins
          .sort((a, b) => b.won.localeCompare(a.won))
          .map((l) =>
            tr(
              linkTo(esc(l.name), 'detail(' + l.id + ')'),
              repName(l.owner),
              planNames()[l.plan],
              dayOf(l.won),
              money(dealValue(l)),
            ),
          )
          .join(''),
      ),
    ) +
    `<details class="explain box"><summary>How these numbers are calculated</summary><p>Booked revenue is the value of won deals${h ? '' : ' (₹200 per student per year before GST for new quotes, with earlier bookings kept at their saved value)'}, grouped by close date and current owner. The selected range ends on ${dayOf(reportEnd())} and compares consecutive periods. Six and twelve months include this month to date. Each target bar shows cumulative bookings for two more days. The monthly goal is ${money(goalPerRep())} per employee. Demos count calls marked as booked. The monthly change uses the full previous month. Payments are separate from bookings. ₹1L = ₹1,00,000. ₹1Cr = ₹1,00,00,000.</p></details>`
  const liveSection =
    `<div class="row sectionTitle"><h2>Live pipeline</h2><small>Current stages and callbacks</small></div>` +
    liveMetrics(ls) +
    `<div class="grid">${byStage(ls)}${byPlan(ls)}</div><div class="grid">${byArea(ls.filter(active))}${panel('Pipeline health', health(ls), '<small>Current leads</small>')}</div>`
  if (role === 2)
    return (
      top +
      `<div class="detailStack">
  <div class="row sectionTitle"><h2>Reports</h2>${action('printer', 'Print overview', 'window.print()', 'push printAction')}</div>
  <details open><summary>Monthly results by employee and department · ${mon(month)}</summary>${report}</details>
  <details open><summary>Pipeline breakdown and callbacks</summary>${liveSection + urgent(ls)}</details>
  <details open><summary>Recent calls and employee activity</summary>${recentPanel(selectedCalls)}</details></div>`
    )
  return (
    top +
    recentPanel(selectedCalls) +
    (role ? dailyRows(dayCalls(), ls) : '') +
    liveSection +
    report
  )
}
function monthlyActivity() {
  const calls = monthCalls()
  logPage = 0
  openForm(
    'Monthly calls · ' + mon(month),
    table(
      'Employee|Calls|Connected|Demos',
      names()
        .map((i) => {
          const c = calls.filter((l) => l.rep === i)
          return tr(people[i], c.length, connected(c), booked(c))
        })
        .join(''),
    ),
  )
}

function periodSummary(calls) {
  const reached = connected(calls)
  const items = [
    [
      'phone-call',
      'Calls logged',
      calls.length.toLocaleString('en-IN'),
      'navigate(2)',
    ],
    [
      'user-round-check',
      'Connected',
      reached.toLocaleString('en-IN'),
      'viewCalls(1)',
    ],
    [
      'presentation',
      h ? 'Walkthroughs booked' : 'Demos booked',
      booked(calls),
      'viewCalls(2)',
    ],
    [
      'file-pen-line',
      'Deals won',
      trend.accounts.length,
      "openWon(trend.accounts,'Deals won')",
    ],
  ]
  return `<section class="box periodSummary"><div><b>${rangeLabels[trendRange]}</b><small>${names().length === 1 ? people[names()[0]] : names().length + ' employees'}</small></div>${items.map(([glyph, title, value, fn]) => `<button class="plain" onclick="${fn}"><span>${svg(glyph, 17)}</span><div><small>${title}</small><strong class="countUp">${value}</strong></div></button>`).join('')}${action('chevron-right', 'Call log', 'navigate(2)', 'ghost')}</section>`
}
function recentPanel(calls) {
  const latest = new Map()
  for (const c of calls) {
    if (!latest.has(c.id)) latest.set(c.id, c)
    if (latest.size === 3) break
  }
  const cards = [...latest.values()]
    .map((c) => {
      const l = db.list[c.id]
      return `<button class="plain recentNote" onclick="thread(${l.id})"><small>${svg('phone', 13)} ${esc(c.by || repName(c.rep))} · ${niceDate(c.time)}</small><b>${esc(l.name)}</b><p>${esc(c.person || l.contact)} · ${outcomes()[c.out]}</p><span>${esc(noteText(c))}</span><small>${c.due ? 'Callback · ' + niceDate(c.due) : esc(c.next) || 'View call history'} ${svg('arrow-right', 13)}</small></button>`
    })
    .join('')
  const peopleReport =
    role && names().length > 1
      ? `<details class="periodDetails" ${role === 2 ? 'open' : ''}><summary>Compare employees · ${rangeLabels[trendRange]}</summary>${table(
          'Employee|Calls|Connected|Demos|Deals won|Booked revenue',
          names()
            .map((i) => {
              const rows = calls.filter((c) => c.rep === i),
                won = trend.accounts.filter((l) => l.owner === i)
              return tr(
                linkTo(avatar(i), 'repFilter(' + i + ')'),
                rows.length,
                connected(rows),
                booked(rows),
                won.length,
                money(sum(won)),
              )
            })
            .join(''),
        )}</details>`
      : ''
  const shortcut =
    role === 2 ? action('wallet', 'Payroll & targets', 'openPayroll()') : ''
  return panel(
    'Recent calls · ' + rangeLabels[trendRange],
    (cards
      ? '<div class="recentGrid">' + cards + '</div>'
      : empty('No calls for this period')) + peopleReport,
    `<div class="row">${shortcut}${btn('All calls', 'navigate(2)')}</div>`,
  )
}

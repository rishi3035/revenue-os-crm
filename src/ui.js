const svg = (name, size = 17) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${glyphs[name] || ''}</svg>`
const icon = (name, title, fn) =>
  `<button type="button" class="icon" aria-label="${title}" title="${title}" onclick="${esc(fn)}">${svg(name)}</button>`
const action = (name, text, fn, c = '') =>
  `<button type="button" class="${c}" onclick="${esc(fn)}">${svg(name, 16)}${text}</button>`
const brand = '<span class="brand">Revenue<span>OS</span></span>'
const planNames = () =>
  h
    ? ['Builder Pro', 'Agency White-Label', 'Enterprise DevSecOps']
    : ['Starter', 'Growth', 'Pro Flagship', 'University Enterprise']
const titleProduct = () => (h ? 'HackMyWebsite' : 'AIVI Campus OS')
const colors = [
  '#9cbafb',
  '#f5bd65',
  '#73c6b5',
  '#f9a77e',
  '#c5acf8',
  '#f2a7b6',
  '#78d69f',
  '#fa9088',
  '#b39cee',
  '#83d7de',
  '#d5d996',
  '#82d5a1',
  '#6acfc7',
  '#64c5cd',
]
const badge = (s) =>
  `<span class="badge" style="--tone:${colors[s]}"><i></i>${stages[s]}</span>`
const pages = [
  'Overview',
  'Pipeline',
  'Call log',
  'Meetings',
  'Today',
  'Leads',
  'Demos',
  'Deals & MOU',
  'Attendance',
  'Team',
  'Playbook',
  'Settings',
]
const symbols = [
  'chart-column',
  'columns-3',
  'phone-call',
  'calendar-days',
  'sun',
  'users',
  'presentation',
  'file-pen-line',
  'calendar-check',
  'users-round',
  'book-open',
  'settings',
]
let automaticTab = true,
  segmentFilter = '',
  subset = '',
  selectedLead = -1,
  region = '',
  channel = '',
  activeDay = 0,
  queueTab = 0,
  dealTab = 0,
  toastTimer
function resetFilters() {
  automaticTab = true
  logPage = 0
  region = channel = segmentFilter = subset = query = ''
  activeDay = queueTab = dealTab = 0
  who = dept = filter = selectedLead = -1
}
const target = () => db.target || 45
const names = () => people.map((n, i) => i).filter(inScope)
const snapshot = () =>
  visible().filter(
    (l) =>
      (!region || region === area(l)) && (!channel || channel === l.partner),
  )
const area = (l) => (h ? l.area : l.extra || l.area)
const dateFormats = new Map()
function dayOf(date, options = { day: 'numeric', month: 'short' }) {
  const key = JSON.stringify(options)
  if (!dateFormats.has(key))
    dateFormats.set(key, new Intl.DateTimeFormat('en-GB', options))
  const value = new Date(date.slice(0, 10) + 'T12:00')
  return Number.isNaN(value.getTime())
    ? '—'
    : dateFormats.get(key).format(value)
}
const niceDate = (s) =>
  s ? dayOf(s) + (s.length > 10 ? ' · ' + clock(s.slice(11)) : '') : '—'
const active = (l) => isOpenStage(l.stage)
const dueBy = (l, date) => active(l) && l.due && l.due.slice(0, 10) <= date
const dueNow = (l) => dueBy(l, today())
const stale = (l) =>
  !(l.stage === deferredStage && l.due > now()) &&
  active(l) &&
  (l.lastTouch || lastCalls.get(l.id)?.time || l.added || today()).slice(
    0,
    10,
  ) <= shift(today(), -7)
const linkTo = (text, fn) => btn(text, fn, 'plain')
const panel = (t, b, a = '', cl = '') =>
  `<section class="box ${cl}"><div class="row panelHead"><h2>${t}</h2><div class="push">${a}</div></div>${b}</section>`
const empty = (t) => `<div class="empty">${svg('circle-check', 21)}${t}</div>`
const segment = (list, v, fn) =>
  `<div class="segments">${list.map((x, i) => btn(x, fn(i), i === v ? 'on' : '')).join('')}</div>`
const values = (title, a, v, fn) =>
  `<select aria-label="${title}" onchange="${fn}"><option value="">${title}</option>${[
    ...new Set(a.filter(Boolean)),
  ]
    .sort()
    .map(
      (x) =>
        `<option ${x === v ? 'selected' : ''} value="${esc(x)}">${esc(x)}</option>`,
    )
    .join('')}</select>`
const scope = () =>
  !role
    ? ''
    : select(
        'Department',
        depts,
        dept,
        "dept=+this.value;who=-1;region=channel='';logPage=0;draw()",
        'All departments',
      ) +
      `<select aria-label="Employee" onchange="who=+this.value;logPage=0;region=channel='';draw()"><option value="-1">All employees</option>${people.map((x, i) => (dept < 0 || teamOf(i) === dept ? `<option value="${i}" ${i === who ? 'selected' : ''}>${x}</option>` : '')).join('')}</select>`
const geography = () =>
  values(
    h ? 'All segments' : 'All states',
    visible().map(area),
    region,
    'region=this.value;draw()',
  ) +
  values(
    'All partners',
    visible().map((l) => l.partner),
    channel,
    'channel=this.value;draw()',
  )
const heading = (t, sub, controls = '') =>
  `<div class="row pageTitle"><div><p>${titleProduct()} · ${sub}</p><h1>${t}</h1></div><div class="row push">${controls}</div></div>`
const monthSelector = () =>
  select(
    'Reporting month',
    Array.from({ length: 12 }, (_, i) => mon(i) + (i === 0 ? ' to date' : '')),
    month,
    'month=+this.value;logPage=0;draw()',
  )
const localRole = () => (role ? roles[role] : people[profileId])
const themeKey = 'revenue-os-theme'
let theme = 'dark'
try {
  if (localStorage.getItem(themeKey) === 'light') theme = 'light'
} catch {
  // Private browsing can disable storage. The toggle still works for this tab.
}
function themeButton() {
  const dark = theme === 'dark'
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  return `<button type="button" class="icon themeButton" aria-label="${label}" title="${label}" onclick="switchTheme()">${svg(dark ? 'sun' : 'moon', 18)}</button>`
}
function switchTheme() {
  const previous = theme
  theme = theme === 'dark' ? 'light' : 'dark'
  document.body.classList.replace(previous, theme)
  const button = document.querySelector('.themeButton')
  button.outerHTML = themeButton()
  document.querySelector('.themeButton').focus({ preventScroll: true })
  try {
    localStorage.setItem(themeKey, theme)
  } catch {
    toast('Theme changed for this tab only.')
  }
}
function login(p = -1) {
  reportMotion.disconnect()
  stopSession()
  focusSet = null
  pendingRows = null
  callRows = []
  sampleSearch.clear()
  window.scrollTo(0, 0)
  h = p
  db = null
  document.body.className = 'access ' + theme
  delete document.body.dataset.terrain
  campusBook.reset()
  clearTimeout(toastTimer)
  $('toast').className = ''
  $('toast').textContent = ''
  product = h ? 'HMW' : 'CampusOS'
  $('root').innerHTML =
    `<header><span class="brandMark">${mark()}</span>${brand}${demo}${themeButton()}</header><main class="entry ${p >= 0 ? 'profilePicker' : ''}"><div class="label">AIVI Sales CRM</div>${p < 0 ? `<h1>Choose your workspace</h1><p>Select the product you work with to continue.</p><div class="grid choices">${['CampusOS', 'HMW'].map((x, i) => `<button class="choice" onclick="login(${i})">${art(i)}<section><span class="arrow">${svg('arrow-up-right', 20)}</span><strong>${x}</strong><p>${i ? 'HackMyWebsite · Startups & agencies' : 'Higher education · Colleges & universities'}</p></section></button>`).join('')}</div><small>Each workspace has its own leads, team, calendar and reports.</small>` : selectProfile()}</main>`
}
function commit(message = 'Changes saved') {
  const saved = save()
  $('modal').close()
  let scroll = $('board')?.scrollLeft
  draw()
  if ($('board') && scroll) $('board').scrollLeft = scroll
  toast(
    saved
      ? message
      : 'Storage unavailable. Changes only last until you reload.',
  )
}
function toast(t) {
  $('toast').textContent = t
  $('toast').className = 'show'
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('toast').className = ''), 3200)
}
const profileMenu = () =>
  openForm(
    'Workspace',
    `<div class="profileInfo"><h3>${profileName()}</h3><p>${titleProduct()} · ${roles[role]}</p></div><div class="stack">${action('users', 'Switch demo profile', 'modal.close();login(h)')}${action('log-out', 'Sign out', 'modal.close();login()')}</div>`,
  )
let lastCalls = new Map()
function draw() {
  pendingRows = null
  pages[5] = directoryName()
  indexCalls()
  pages[7] = h ? 'Deals & proposals' : 'Deals & MOU'
  const changed = prepareWorkspace()
  const renderers = [
    dashboard,
    pipeline,
    activity,
    calendar,
    todayPage,
    directory,
    demos,
    deals,
    attendance,
    team,
    playbook,
    settings,
  ]
  // Keep the user's expanded reports while filtering this dashboard.
  const reports = '.detailStack > details, .detailStack .periodDetails'
  const content = $('content')
  const collapsed =
    !changed && page === 0 && role === 2
      ? Array.from(
          content.querySelectorAll(reports),
          (section) => !section.open,
        )
      : []
  content.innerHTML = renderers[page]()
  if (collapsed.length)
    content.querySelectorAll(reports).forEach((section, i) => {
      if (collapsed[i]) section.open = false
    })
  if (page === 10 && !h) campusBook.open()
  if (page === 1) board()
  if (page === 5) directoryRows()
  if (page === 3) focusCalendar()
  if (page === 0) initTrend()
  if (page === 8) labelStaffTables($('content'))
  revealPage($('content'), changed)
  paintClocks()
}
function searchAll() {
  openForm(
    'Search',
    `<input id="lookup" type="search" placeholder="Find a page, lead or contact" aria-label="Search" oninput="matches(this.value)"><div id="matches" class="stack"></div>`,
  )
  matches('')
  $('lookup').focus()
}
function matches(q) {
  let match = (s) => s.toLowerCase().includes(q.toLowerCase())
  $('matches').innerHTML =
    pages
      .map((s, i) =>
        (role || i !== 9) && match(s)
          ? action(symbols[i], s, 'modal.close();navigate(' + i + ')', 'ghost')
          : '',
      )
      .join('') +
      visible()
        .filter((l) => match(l.name + ' ' + l.contact))
        .slice(0, 10)
        .map((l) =>
          action('building', esc(l.name), 'detail(' + l.id + ')', 'ghost'),
        )
        .join('') || empty('Nothing found')
}
function notifications() {
  openForm(
    'Notifications',
    nextCard() +
      action(
        'phone-call',
        snapshot().filter(dueNow).length + ' callbacks due',
        'modal.close();leaveFocus()',
        'ghost',
      ),
  )
}
document.addEventListener('keydown', (e) => {
  if (!db || $('modal').open) return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    searchAll()
  }
})

function selectProfile() {
  const users = roster()
  const card = (r, i) => {
    const name = users[r][i]
    const sub =
      r === 0
        ? depts[teamOf(i)]
        : r === 1
          ? depts[i] + ' · 5 employees'
          : ['Revenue director', 'Head of sales'][i]
    return `<button type="button" data-role="${r}" data-person="${i}" onclick="requestEntry(${r},${i})"><span class="avatar" style="background:${['#f1d6c4', '#d3e2f4', '#d4e9de', '#f5e6bf', '#e6daf6'][(i + r * 2) % 5]}">${initials(name)}</span><span><strong>${name}</strong><small>${sub}</small></span>${svg('chevron-right', 15)}</button>`
  }
  const head = (r, label) =>
    `<h2>${svg(['phone-call', 'users', 'chart-no-axes-combined'][r], 18)}${label}<small>${users[r].length}</small></h2>`
  return `<h1>Sign in to ${product}</h1><p>Choose a demo profile to explore the workspace.</p>
  <div class="roles roster">
    <section class="box staff">${head(0, 'Employees')}
    <div class="rosterColumns">${depts.map((_, d) => '<div>' + users[0].map((n, i) => (teamOf(i) === d ? card(0, i) : '')).join('') + '</div>').join('')}</div></section>
    <section class="box">${head(1, 'Team leads')}${card(1, 0)}${card(1, 1)}</section>
    <section class="box">${head(2, 'Executives')}${card(2, 0)}${card(2, 1)}</section>
  </div>${action('arrow-left', 'Change workspace', 'login()', 'ghost')}`
}

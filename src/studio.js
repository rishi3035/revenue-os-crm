// Local, offline entry points. The optional dashboard shortcut opens a sample executive profile.
function boot(preview = false) {
  login(preview ? 0 : -1)
  if (preview) enter(2)
}
const mark = () =>
  '<svg viewBox="0 0 32 30" width="24" height="23" aria-hidden="true"><path fill="currentColor" d="M0 27 12 3h7L7 27zM15 17l4-8 11 18h-8l-3-6-3 6h-6z"/></svg>'
const profileName = () => roster()[role][profileId]
const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase()
function renderFrame() {
  const overdue = visible().filter(dueNow).length
  const main = [0, 1, 5, 4, 2, 3, 8]
  const extra = [...(role ? [9] : []), 6, 7, 10, 11]
  const activeExtra = extra.includes(page)
  const label = (i) => pages[i]
  const navItem = (i) =>
    `<button class="tab ${i === page ? 'active' : ''}" ${i === page ? 'aria-current="page"' : ''} aria-label="${label(i)}" title="${pages[i]}" onclick="navigate(${i})">${label(i)}</button>`
  const dropdown = (ids, cl) =>
    `<div class="popover ${cl}" hidden>${ids.map((i) => action(symbols[i], label(i), 'navigate(' + i + ')', page === i ? 'current' : '')).join('')}</div>`
  return `<div class="main"><header class="topbar">
  <div class="mobile menuBox">${icon('menu', 'Open navigation', "toggleMenu('mobileMenu',this)")}${dropdown([...main, ...extra], 'mobileMenu')}</div>
  <button class="identity" title="Change workspace" onclick="login()"><span class="brandMark">${mark()}</span><span>${brand}<small>${product} · ${roles[role]}</small></span></button>
  <nav class="pills" aria-label="Main"><i class="slider"></i>${main.map(navItem).join('')}<div class="menuBox"><button class="tab ${activeExtra ? 'active' : ''}" aria-expanded="false" onclick="toggleMenu('moreMenu',this)">${activeExtra ? label(page) : 'More'} ${svg('chevron-down', 12)}</button>${dropdown(extra, 'moreMenu')}</div></nav>
  <div class="tools"><button class="find" aria-label="Search pages and leads" onclick="searchAll()">${svg('search', 16)}<span>Search</span><kbd>⌘K</kbd></button>
  ${role === 2 ? action('printer', '<span>Print</span>', 'window.print()', 'primary printBtn') : `<button class="primary newBtn" aria-label="Add ${h ? 'Lead' : 'College'}" title="Add ${h ? 'lead' : 'college'}" onclick="detail(-1)">${svg('plus', 16)}<span>New</span></button>`}
  <button class="icon notify" title="Notifications" aria-label="Notifications" onclick="notifications()">${svg('bell', 17)}${overdue ? '<b>' + overdue + '</b>' : ''}</button>
  <button class="profileButton" title="${profileName()} · Switch profile" aria-label="Workspace and profile" onclick="profileMenu()">${initials(profileName())}<i></i></button></div>
  </header>
  <main id="content" data-page="${page}"></main><footer>${titleProduct()} · Demo workspace · Fictional data · ${linkTo('Switch profile', 'login(h)')}</footer></div>`
}
function closeMenus() {
  for (const menu of document.querySelectorAll('.popover:not([hidden])')) {
    menu.hidden = true
    menu.previousElementSibling?.setAttribute('aria-expanded', 'false')
  }
}
function toggleMenu(c, opener) {
  const b = document.querySelector('.' + c),
    open = b.hidden
  closeMenus()
  b.hidden = !open
  opener.setAttribute('aria-expanded', String(open))
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.menuBox')) closeMenus()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMenus()
})
const reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches
function motionStart() {
  const bar = document.querySelector('.pills')
  const current = bar?.querySelector('.slider')
  const prev = current?.getBoundingClientRect()
  const active = document.activeElement
  return {
    page: $('content')?.dataset.page,
    prev,
    focus: active?.classList.contains('tab'),
  }
}
function positionSlider(from) {
  const bar = document.querySelector('.pills'),
    pill = bar?.querySelector('.slider'),
    el = bar?.querySelector('.active')
  if (!el || !bar.offsetWidth) return
  const rect = bar.getBoundingClientRect(),
    dest = el.getBoundingClientRect()
  pill.style.left = dest.left - rect.left - bar.clientLeft + 'px'
  pill.style.width = dest.width + 'px'
  if (!from?.width || reduced() || Math.abs(dest.left - from.left) < 1) return
  const forward = dest.left > from.left
  const start = Math.min(dest.left, from.left),
    end = Math.max(dest.right, from.right)
  // Stretch the leading edge, then bring the tail back to the active tab.
  const frames = [from, { left: start, right: end }, dest].map(
    ({ left, right }, i) => ({
      left: left - rect.left - bar.clientLeft + 'px',
      width: right - left + 'px',
      offset: [0, 0.39, 1][i],
      easing:
        i === 0 ? 'cubic-bezier(.2,.6,.3,1)' : 'cubic-bezier(.52,0,.18,1)',
    }),
  )
  frames[1][forward ? 'left' : 'width'] = forward
    ? start - rect.left - bar.clientLeft + 1 + 'px'
    : end - start - 1 + 'px'
  pill.animate(frames, { duration: 535 })
}
function animateValue(el) {
  const full = el.textContent.trim()
  const match = full.match(/^(₹?)([\d,]+(?:\.\d+)?)(%|L|Cr)?$/)
  if (!match) return
  const value = Number(match[2].replaceAll(',', ''))
  if (!value) return
  const digits = match[2].split('.')[1]?.length || 0
  const formatter = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  })
  let start = performance.now()
  el.setAttribute('aria-label', full)
  function tick(t) {
    if (!el.isConnected) return
    const progress = Math.max(0, (t - start) / 780)
    if (progress >= 1) {
      el.textContent = full
      return
    }
    el.textContent =
      match[1] +
      formatter.format(value * (1 - (1 - progress) ** 3)) +
      (match[3] || '')
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
function motionEnd(old) {
  positionSlider(old.prev)
  if (old.focus)
    document.querySelector('.pills .active')?.focus({ preventScroll: true })
  if (reduced()) return
  const swap = old.page !== String(page)
  const reveal = (el, i) =>
    el.animate(
      [
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      {
        duration: 490,
        delay: Math.min(500, 50 * i),
        easing: 'cubic-bezier(.18,.78,.24,1)',
        fill: 'backwards',
      },
    )
  if (swap) {
    const scope = document.querySelectorAll(
      '#content > .box:not(#steps),#content > .pageTitle,.heroTitle,.heroPanels > .box,.lane,.accountCard,.leaderRow',
    )
    Array.from(scope).slice(0, 24).forEach(reveal)
    for (const el of document.querySelectorAll('.pageTitle h1,.heroTitle h1'))
      el.animate(
        [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }],
        { duration: 420, easing: 'ease-out' },
      )
    for (const el of document.querySelectorAll('.lane .card:nth-child(-n+5)'))
      reveal(
        el,
        4 + Number(el.parentElement.id.slice(5)) + Number(el.dataset.n),
      )
    for (const el of document.querySelectorAll('.num,.countUp'))
      if (el.getBoundingClientRect().top < innerHeight + 120) animateValue(el)
  }
}
window.addEventListener('resize', () => positionSlider())
document.fonts.ready.then(() => positionSlider())
// Add earlier demo wins for the twelve-month comparison without modifying saved accounts.
function extendHistory(list, from = 0, to = people.length) {
  const roots = h
    ? [
        'Vector',
        'Acorn',
        'Cloudline',
        'Slate',
        'Cobalt',
        'Bloom',
        'Loom',
        'Nexus',
        'Echo',
        'Bright',
        'Fern',
        'Comet',
      ]
    : [
        'Redwood',
        'Orchid',
        'Northgate',
        'Oakfield',
        'Westhill',
        'Garden',
        'Brookview',
        'Greendale',
        'Sterling',
        'Maple',
        'Highland',
        'Evergreen',
      ]
  const types = h
    ? [
        'Design',
        'Digital',
        'Systems',
        'Studio',
        'Technologies',
        'Analytics',
        'Networks',
        'Cloud',
        'Ventures',
        'Data',
      ]
    : [
        'College',
        'University',
        'Academy',
        'Institute',
        'School',
        'Polytechnic',
        'Centre',
        'School of Studies',
        'Graduate College',
        'Institute of Technology',
      ]
  const partners = h
    ? ['Co', 'Labs', 'Group', 'HQ', 'Works', 'One']
    : [
        'of Science',
        'of Arts',
        'of Management',
        'of Business',
        'of Law',
        'of Design',
      ]
  for (let i = from; i < to; i++) {
    const record = list.find((x) => x.owner === i && x.stage === 6)
    if (!record) continue
    let n = 0
    for (let m = 10; m < 28; m++) {
      const count = 1 + ((i * 13 + m * 9 + Math.floor(m / 2)) % 4)
      for (let j = 0; j < count; j++) {
        const won = key(m) + '-' + pad(1 + ((i * 17 + j * 9 + m * 3) % 28))
        list.push({
          id: list.length,
          stage: 6,
          owner: i,
          name: [roots[n % 12], types[i], partners[Math.floor(n / 12)]].join(
            ' ',
          ),
          contact: record.contact,
          area: record.area,
          extra: record.extra,
          title: record.title,
          phone: '0000000000',
          verified: true,
          partner: n % 3 ? 'Direct' : 'Referral',
          added: shift(won, -14),
          won,
          plan: (m * i + j + m) % plans.length,
          due: '',
        })
        n++
      }
    }
  }
}

function pipeline() {
  const open = snapshot().filter(active)
  return (
    heading(
      'Pipeline',
      open.length + ' active leads · ' + short(sum(open)) + ' open value',
      scope() +
        (role === 2
          ? action(
              'plus',
              h ? 'Add lead' : 'Add college',
              'detail(-1)',
              'primary',
            )
          : ''),
    ) +
    `<div class="row leadTools">${segment(['Board', 'All deals', 'Won & lost'], boardMode, (i) => 'boardMode=' + i + ';draw()')}${values('All sources', ['Open pool', 'Assigned'], subset, 'subset=this.value;board()')}${geography()}${searchField('board()')}</div><div id="steps"></div><div id="board" class="board"></div>`
  )
}
function board(limit = 18) {
  const ls = results()
  if (boardMode) {
    $('steps').innerHTML = ''
    $('board').innerHTML = directoryTable()
    return
  }
  const columns = stageOrder().map((i) => ({
    name: stages[i],
    i,
    items: ls.filter((l) => l.stage === i),
  }))
  $('steps').innerHTML = columns
    .map(
      ({ name, i, items }) =>
        `<button class="summaryStage" aria-label="${name}, ${items.length} leads" title="${name} · ${money(sum(items))}" style="--tone:${colors[i]}" onclick="document.getElementById('stage${i}').scrollIntoView({inline:'start',block:'nearest',behavior:reduced()?'instant':'smooth'})"><span>${name} · ${items.length}</span><b class="countUp">${short(sum(items))}</b>${meter(items.length, ls.length)}</button>`,
    )
    .join('')
  $('board').innerHTML = columns
    .map(
      ({ name, i, items }) =>
        `<div id="stage${i}" class="lane" style="--tone:${colors[i]}" ondragover="event.preventDefault();this.classList.add('over')" ondragleave="this.classList.remove('over')" ondrop="dropCard(event,${i})"><h3 class="row"><i></i>${name}<b class="push">${items.length}</b></h3>
 ${
   items
     .slice(0, limit)
     .map(
       (
         l,
         n,
       ) => `<div class="card" data-n="${n}" draggable="true" ondragstart="event.dataTransfer.setData('text/aivi','${l.id}')">
 <div class="row"><button class="plain grow" onclick="detail(${l.id})"><small>${esc(l.area) || 'New lead'} · ${planLabels()[l.plan]}</small><b>${esc(l.name)}</b></button>${icon('pencil', 'View details', 'detail(' + l.id + ')')}</div>
 <div class="row dealValue">${money(plans[l.plan])}<label class="stagePick">Move ${svg('chevron-down', 12)}${stageMenu('Move stage', l.stage, 'let n=+this.value;this.value=' + i + ';detail(' + l.id + ',n)')}</label></div>
 ${callPreview(l)}
 <div class="row ownerLine"><span class="avatar" title="${repName(l.owner)}">${l.owner < 0 ? '—' : initials(people[l.owner])}</span><small class="${late(l) ? 'danger' : ''}">${l.due ? niceDate(l.due) : l.won ? 'Won ' + niceDate(l.won) : repName(l.owner)}</small><div class="push">${role === 2 ? '' : icon('phone', 'Log call', 'callForm(' + l.id + ')') + icon('calendar-plus', 'Schedule', 'eventForm(0,-1,' + l.id + ')')}</div></div>
 </div>`,
     )
     .join('') || '<p class="empty">No leads</p>'
 }${items.length > limit ? btn('Show more · ' + (items.length - limit) + ' left', 'expandLanes(' + (limit + 24) + ')', 'moreRows') : ''}</div>`,
    )
    .join('')
}
function expandLanes(limit) {
  const offset = $('board').scrollLeft
  const lanes = [...document.querySelectorAll('.lane')].map(
    (el) => el.scrollTop,
  )
  board(limit)
  $('board').scrollLeft = offset
  lanes.forEach((top, n) => ($('stage' + stageOrder()[n]).scrollTop = top))
}
function directory() {
  const ls = snapshot()
  const cards = planNames()
    .map((p, i) => {
      const a = ls.filter((l) => l.plan === i)
      return `<button class="box accountMetric ${planFilter === i ? 'chosen' : ''}" onclick="planFilter=planFilter===${i}?-1:${i};draw()"><span style="background:${colors[i]}">${svg(['layers', 'chart-no-axes-combined', 'building', 'globe'][i], 18)}</span><div><p>${planLabels()[i]}</p><b class="countUp">${short(sum(a))}</b><small>${a.length} ${directoryName().toLowerCase()} · plan value</small></div></button>`
    })
    .join('')
  return (
    heading(
      directoryName(),
      ls.length +
        (h ? ' companies' : ' colleges') +
        ' · ' +
        ls.filter(active).length +
        ' open',
      scope(),
    ) +
    `<div class="grid accountMetrics">${cards}</div><div class="row leadTools">${segment(['Cards', 'List'], directoryMode, (i) => 'directoryMode=' + i + ';draw()')}
 ${stageMenu('Stage', filter, 'filter=+this.value;directoryRows()', 'All stages')}${geography()}${searchField('directoryRows()')}${segment(['Open first', 'Value', 'Recent', 'A–Z'], accountSort, (i) => 'accountSort=' + i + ';draw()')}</div><div id="directory"></div>`
  )
}
function sortAccounts() {
  return results().sort(
    (a, b) =>
      [
        Number(active(b)) - Number(active(a)) ||
          plans[b.plan] - plans[a.plan] ||
          Number(!!b.contact) - Number(!!a.contact),
        plans[b.plan] - plans[a.plan],
        (b.lastTouch || b.added || '').localeCompare(
          a.lastTouch || a.added || '',
        ),
        a.name.localeCompare(b.name),
      ][accountSort],
  )
}
function directoryRows(limit = 30) {
  const ls = sortAccounts()
  if (directoryMode) {
    $('directory').innerHTML = directoryTable()
    return
  }
  const weeks = new Map(),
    shiftStart = shift(today(), -83),
    todayTime = Date.parse(today())
  for (const log of db.logs) {
    if (log.time.slice(0, 10) < shiftStart) continue
    const index =
      11 -
      Math.floor((todayTime - Date.parse(log.time.slice(0, 10))) / 604800000)
    if (!weeks.has(log.id)) weeks.set(log.id, Array(12).fill(0))
    weeks.get(log.id)[index]++
  }
  const cards = ls
    .slice(0, limit)
    .map((l) => {
      const values = weeks.get(l.id),
        max = values ? Math.max(1, ...values) : 1
      const spark = values
        ? curve(values.map((v, i) => [i * 9, 28 - (v * 25) / max]))
        : ''
      const amount = plans[l.plan]
      return `<div class="box accountCard"><div class="row">
  <span class="avatar" style="background:${['#f3dec5', '#dbdccc', '#d7e5f4', '#d3e9df', '#f8d8c9'][l.id % 5]}">${esc(initials(l.name))}</span>
  <button class="plain grow" onclick="detail(${l.id})">${esc(l.name)}<small>${esc(l.area) || 'No location'} · ${planLabels()[l.plan]}</small></button>
  ${role && !isWonStage(l.stage) ? `<input type="checkbox" aria-label="Select ${esc(l.name)}" value="${l.id}">` : ''}</div>
  <div class="row planPrice"><div><small>Plan value</small><b>${money(amount)}</b></div>${spark ? `<svg class="spark push" role="img" aria-label="Weekly calls over 12 weeks" viewBox="0 0 100 32"><title>Weekly calls · ${values.join(', ')}</title><path d="${spark}L99 31H0Z" fill="currentColor" opacity=".11"/><path class="trace" d="${spark}" pathLength="1" stroke="currentColor" stroke-width="1.35" fill="none"/></svg>` : '<small class="push">No recent calls</small>'}</div>
  ${callPreview(l)}<div class="row">${badge(l.stage)}<button class="plain push" title="${repName(l.owner)}" onclick="detail(${l.id})">${l.owner >= 0 ? people[l.owner].split(' ')[0] : 'Pool'}</button></div></div>`
    })
    .join('')
  $('directory').innerHTML =
    `<div class="row accountsHead"><small>${ls.length} ${directoryName().toLowerCase()} · Lines show weekly calls over 12 weeks</small>${role ? action('users', 'Assign selected', 'assignSelected()', 'push') : ''}</div><div class="accountsGrid">${cards}</div>${ls.length > limit ? btn('Show more · ' + (ls.length - limit) + ' left', 'expandAccounts(' + (limit + 30) + ')', 'moreRows') : ''}` +
    (ls.length ? '' : empty('No matching leads'))
}

function team() {
  const reps = names(),
    ls = visible(),
    c = dayCalls(0),
    goal = goalPerRep()
  const items = reps
    .map((i) => {
      const owned = ls.filter((l) => l.owner === i),
        wins = monthWins(month, owned)
      return {
        i,
        v: sum(wins),
        pipeline: sum(owned.filter(active)),
        calls: c.filter((x) => x.rep === i).length,
        wins: wins.length,
      }
    })
    .sort(
      (a, b) =>
        [b.v - a.v, b.pipeline - a.pipeline, b.calls - a.calls][rankOrder],
    )
  const top =
    heading(
      'Team',
      reps.length +
        ' employees · ' +
        money(sum(monthWins(month, ls))) +
        ' booked in ' +
        mon(month),
      scope() + monthSelector(),
    ) +
    segment(
      ['Leaderboard', 'Directory'],
      teamMode,
      (i) => 'teamMode=' + i + ';draw()',
    )
  if (teamMode) return top + teamDirectory()
  return (
    top +
    panel(
      'Employee leaderboard',
      `<p>Monthly goal · ${money(goal)} per employee. The dashed line marks 100% of goal.</p><div class="leaders">${items
        .map(
          (
            { i, v, pipeline, calls, wins },
            j,
          ) => `<div class="leaderRow"><span class="number">${j ? j + 1 : svg('trophy', 14)}</span>
 <button class="plain whoName" onclick="repFilter(${i})"><span class="avatar">${initials(people[i])}</span><span>${people[i]}<small>${depts[teamOf(i)]}</small></span></button>
 <div class="achieved">${meter(v, Math.max(goal * 1.2, ...items.map((x) => x.v)))}<i style="left:${(100 * goal) / Math.max(goal * 1.2, ...items.map((x) => x.v))}%"></i><small>${pct(v, goal)} of target</small></div>
 <div><small>Booked</small>${money(v)}</div><div><small>Open pipeline</small>${short(pipeline)}</div><div><small>Wins</small>${wins}</div><div><small>Calls today</small>${calls} / ${target()}</div></div>`,
        )
        .join('')}</div>`,
      segment(
        ['Booked', 'Pipeline', 'Calls today'],
        rankOrder,
        (i) => 'rankOrder=' + i + ';draw()',
      ),
    )
  )
}

function expandAccounts(limit) {
  const selected = [
    ...document.querySelectorAll('#directory input:checked'),
  ].map((x) => x.value)
  directoryRows(limit)
  document
    .querySelectorAll('#directory input')
    .forEach((el) => (el.checked = selected.includes(el.value)))
}

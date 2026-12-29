// Local, offline entry points. The optional dashboard shortcut opens a sample executive profile.
function boot(preview = false) {
  if (crmAuth.connected) return login()
  login(preview ? 0 : -1)
  if (preview) enter(2)
}
const mark = () =>
  '<svg viewBox="0 0 32 30" width="24" height="23" aria-hidden="true"><path fill="currentColor" d="M0 27 12 3h7L7 27zM15 17l4-8 11 18h-8l-3-6-3 6h-6z"/></svg>'
const profileName = () => demoAccount?.name || roster()[role][profileId]
const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase()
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
  if (e.key === 'Escape') {
    const opener = document.querySelector(
      '.popover:not([hidden])',
    )?.previousElementSibling
    closeMenus()
    opener?.focus({ preventScroll: true })
  }
})
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
const reduced = () => motionPreference.matches
motionPreference.addEventListener('change', () => {
  if (reduced()) {
    for (const animation of document.getAnimations()) animation.finish()
  }
})
// Both edges move with the click. The front edge arrives first, then the
// trailing edge catches up. Reuse the current bounds if a click interrupts.
function positionSlider(slide = false) {
  const bar = document.querySelector('.pills')
  const pill = bar?.querySelector('.slider')
  const active = bar?.querySelector('.tab.active')
  if (!active || !bar.offsetWidth) return
  const mobile = matchMedia('(max-width: 720px)').matches
  if (mobile) {
    const left = active.offsetLeft
    const right = left + active.offsetWidth
    if (left < bar.scrollLeft || right > bar.scrollLeft + bar.clientWidth)
      bar.scrollLeft = (left + right - bar.clientWidth) / 2
  }
  const from = !mobile && slide && !reduced() ? pill.getBoundingClientRect() : null
  const bounds = bar.getBoundingClientRect()
  const to = active.getBoundingClientRect()
  for (const animation of pill.getAnimations()) animation.cancel()
  pill.style.left = to.left - bounds.left - bar.clientLeft + bar.scrollLeft + 'px'
  pill.style.top = to.top - bounds.top - bar.clientTop + 'px'
  pill.style.height = to.height + 'px'
  pill.style.width = to.width + 'px'
  if (
    !from?.width ||
    !to.width ||
    Math.abs(from.top - to.top) > 1 ||
    Math.abs(from.left - to.left) < 1
  )
    return

  const dx = from.left - to.left
  const frame = (x, w) => ({
    transform: `translateX(${x}px) scaleX(${w / to.width})`,
  })
  const stretch = Math.min(46, Math.abs(dx) * 0.34)
  pill.animate(
    [
      frame(dx, from.width),
      {
        ...frame(dx * 0.28 - (dx < 0 ? stretch : 0), to.width + stretch),
        offset: 0.46,
      },
      frame(0, to.width),
    ],
    { duration: 420, easing: 'cubic-bezier(.22,.72,.16,1)' },
  )
}

// Keep the final values in the document for accessibility, copy and print.
// One frame loop paints the temporary digits without resizing the cards.
const decimalFormats = {}
let counterFrame
function countValues(content, values) {
  const counters = []
  for (const el of values) {
    const parts = el.textContent
      .trim()
      .match(/^(₹?)([\d,]+(?:\.\d+)?)(%|Cr|L)?$/)
    if (!parts) continue
    const [, prefix, amount, suffix = ''] = parts
    const value = Number(amount.replaceAll(',', ''))
    if (!value) continue
    const digits = amount.split('.')[1]?.length || 0
    const format = digits
      ? (decimalFormats[digits] ??= new Intl.NumberFormat('en-IN', {
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        }))
      : amount.includes(',')
        ? currencyFormat
        : null
    counters.push((progress) => {
      if (progress >= 1) {
        delete el.dataset.reading
        return
      }
      const n = value * progress
      const text = prefix + (format ? format.format(n) : Math.round(n)) + suffix
      if (text !== el.dataset.reading) el.dataset.reading = text
    })
    if (counters.length === 10) break
  }
  if (!counters.length) return
  const start = performance.now()
  const tick = (time) => {
    if (!content.isConnected) return
    const t = reduced() ? 1 : Math.min(1, Math.max(0, (time - start) / 640))
    for (const update of counters) update(1 - (1 - t) ** 3)
    if (t < 1) counterFrame = requestAnimationFrame(tick)
  }
  tick(start)
}

function rise(el, delay = 0) {
  if (!el || reduced()) return
  el.animate(
    [
      { opacity: 0, transform: 'translateY(16px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    {
      duration: 365,
      delay,
      easing: 'cubic-bezier(.18,.78,.24,1)',
      fill: 'backwards',
    },
  )
}
function growBars(bars, axis, delay = 0) {
  bars.forEach((el, i) => {
    el.animate(
      [{ transform: `scale${axis}(0)` }, { transform: `scale${axis}(1)` }],
      {
        duration: 570,
        delay: delay + i * 17,
        easing: 'cubic-bezier(.2,.72,.22,1)',
        fill: 'backwards',
      },
    )
  })
}
// The lower reporting charts may be several screens below the overview.
// Start them just once as they enter the viewport, including when reopened.
const reportMotion = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting || !target.isConnected) continue
    reportMotion.unobserve(target)
    if (reduced()) continue
    growBars(target.querySelectorAll('.track i'), 'X')
    growBars(target.querySelectorAll('.bar'), 'Y')
  }
})
function revealPage(content, changed) {
  reportMotion.disconnect()
  cancelAnimationFrame(counterFrame)
  // Switching views (e.g. Board / List) should move the new content, while
  // typing in a search box or refreshing attendance should never restart it.
  const view = [
    trendRange,
    month,
    viewDay,
    planFilter,
    ...Array.from(
      content.querySelectorAll('.segments .on'),
      (el) => el.textContent,
    ),
  ].join('|')
  const switched = view !== content.dataset.view
  content.dataset.view = view
  if ((!changed && !switched) || reduced()) return
  // Read the new layout in one pass before starting the animations.
  // On page changes navigate() will reset the document scroll position.
  const origin = changed ? scrollY : 0
  const visibleGroup = (selector, limit) => {
    const nodes = []
    for (const el of content.querySelectorAll(selector)) {
      const rect = el.getBoundingClientRect()
      if (
        rect.width &&
        rect.left < innerWidth &&
        rect.right > 0 &&
        rect.top + origin < innerHeight + 40 &&
        rect.bottom + origin >= 0
      )
        nodes.push(el)
      if (nodes.length === limit) break
    }
    return nodes
  }
  // Animate a small leading group, never every row of a long table.
  const targets = visibleGroup(
    [
      ':scope > .box:not(:has(.leaders))',
      ':scope > .metrics > *',
      ':scope > .dailyHub > *',
      ':scope > .upnext',
      '.heroPanels > *',
      '.lane',
      '#steps:not(:empty)',
      '.accountMetric',
      '.accountCard',
      '.leaderRow',
      '.queue > *',
      '#logResults > .box',
      '#board > .box',
      '#directory > .box',
      '#dailyRoster > .box',
      '.bookBar',
      '#bookContent > .box',
    ].join(','),
    18,
  )
  const values = visibleGroup('.countUp, :scope > .metrics .num', 10)
  const bars = visibleGroup(
    '.leaderRow .track i, .summaryStage .track i, .booked .strip',
    10,
  )
  const pace = visibleGroup('.paceGraph button span', 16)
  if (page === 0) {
    for (const el of content.querySelectorAll(
      '.box:has(.stageRow, .chart.plan, .health)',
    ))
      reportMotion.observe(el)
  }
  if (changed) {
    const title = content.querySelector('h1')
    title?.animate(
      [
        { clipPath: 'inset(0 0 100%)', transform: 'translateY(8px)' },
        { clipPath: 'inset(0)', transform: 'none' },
      ],
      { duration: 370, easing: 'cubic-bezier(.2,.75,.2,1)' },
    )
  }
  targets.forEach((el, i) =>
    rise(el, Math.min(270, i * (page === 1 ? 60 : 31))),
  )
  countValues(content, values)
  growBars(bars, 'X', 70)
  growBars(pace, 'Y', 90)
  content
    .querySelector('.curve')
    ?.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], {
      duration: 730,
      delay: 85,
      easing: 'cubic-bezier(.25,.65,.24,1)',
      fill: 'backwards',
    })
}
window.addEventListener('resize', () => {
  const open = document.querySelector('.popover:not([hidden])')
  if (open && !open.previousElementSibling.offsetWidth) closeMenus()
  positionSlider()
})
document.fonts.ready.then(() => positionSlider())
// Add earlier demo wins for the twelve-month comparison without modifying saved accounts.
function extendHistory(list, from = 0, to = baseAttendance.length) {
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

const addRecord = () =>
  action('plus', h ? 'Add Lead' : 'Add College', 'detail(-1)', 'primary')

function pipeline() {
  const open = snapshot().filter(active)
  return (
    heading(
      'Pipeline',
      open.length + ' active leads · ' + short(sum(open)) + ' open value',
      scope() +
        action('book-open', 'How values work', 'explainPipeline()') +
        addRecord(),
    ) +
    `<div class="row leadTools">${segment(['Board', 'All deals', 'Won & lost'], boardMode, (i) => 'boardMode=' + i + ';draw()')}${values('All sources', ['Open pool', 'Assigned'], subset, 'subset=this.value;board()')}${geography()}${searchField('board()')}</div><div id="steps"></div><div id="board" class="board"></div>`
  )
}
function pipelineCard(l, i) {
  return `<div class="card" draggable="true" ondragstart="event.dataTransfer.setData('text/aivi','${l.id}')">
 <div class="row"><button class="plain grow" onclick="detail(${l.id})"><small>${esc(l.area) || 'New lead'} · ${planLabels()[l.plan]}</small><b>${esc(l.name)}</b></button>${icon('pencil', 'Edit details', 'editLead(' + l.id + ')')}</div>
 <div class="row dealValue">${dealLabel(l)}<label class="stagePick">Move ${svg('chevron-down', 12)}${stageMenu('Move stage', l.stage, 'let n=+this.value;this.value=' + i + ';detail(' + l.id + ',n)')}</label></div>
 ${l.callbackNote ? '<p>' + esc(l.callbackNote) + '</p>' : callPreview(l)}
 <div class="row ownerLine"><span class="avatar" title="${repName(l.owner)}">${l.owner < 0 ? '—' : initials(people[l.owner])}</span><small class="${late(l) ? 'danger' : ''}">${l.due ? niceDate(l.due) : l.won ? 'Won ' + niceDate(l.won) : repName(l.owner)}</small><div class="push">${role === 2 ? '' : icon('phone', 'Log call', 'callForm(' + l.id + ')') + icon('calendar-plus', 'Schedule', 'eventForm(0,-1,' + l.id + ')')}</div></div>
 </div>`
}
function moreCards(i, count) {
  return count > 0
    ? btn(
        'Show more · ' + count + ' left',
        'expandLane(' + i + ',this)',
        'moreRows',
      )
    : ''
}
function laneItems(ls, i) {
  const items = ls.filter((l) => l.stage === i)
  // A newly added account should be visible immediately in Start.
  if (i === deferredStage) items.sort((a, b) => (a.due || 'z').localeCompare(b.due || 'z'))
  if (i === 0)
    items.sort(
      (a, b) =>
        (b.lastTouch || '').localeCompare(a.lastTouch || '') ||
        (a.lastTouch ? b.id - a.id : 0),
    )
  return items
}
function board(limit = 6) {
  pendingRows = null
  const ls = results()
  if (boardMode) {
    $('steps').innerHTML = ''
    $('board').innerHTML = directoryTable()
    return
  }
  const columns = stageOrder().map((i) => ({
    name: stages[i],
    i,
    items: laneItems(ls, i),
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
     .map((l) => pipelineCard(l, i))
     .join('') || '<p class="empty">No leads</p>'
 }${moreCards(i, items.length - limit)}</div>`,
    )
    .join('')
}
function expandLane(i, button) {
  const offset = button.parentElement.querySelectorAll('.card').length
  const rows = laneItems(results(), i)
  const next = offset + 24
  button.outerHTML =
    rows
      .slice(offset, next)
      .map((l) => pipelineCard(l, i))
      .join('') + moreCards(i, rows.length - next)
}
function directory() {
  const ls = snapshot()
  const cards = planNames()
    .map((p, i) => {
      const a = ls.filter((l) => l.plan === i)
      return `<button class="box accountMetric ${planFilter === i ? 'chosen' : ''}" onclick="planFilter=planFilter===${i}?-1:${i};draw()"><span style="background:${colors[i]}">${svg(['layers', 'chart-no-axes-combined', 'building', 'globe'][i], 18)}</span><div><p>${planLabels()[i]}</p><b class="countUp">${short(sum(a))}</b><small>${a.length} ${directoryName().toLowerCase()} · deal value</small></div></button>`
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
      scope() +
        action('search', 'Search CRM', 'searchAll()', 'searchCRM') +
        addRecord(),
    ) +
    `<div class="grid accountMetrics">${cards}</div><div class="row leadTools">${segment(['Cards', 'List'], directoryMode, (i) => 'directoryMode=' + i + ';draw()')}
 ${stageMenu('Stage', filter, 'filter=+this.value;directoryRows()', 'All stages')}${geography()}${searchField('directoryRows()')}${segment(['Open first', 'Value', 'Recent', 'A–Z'], accountSort, (i) => 'accountSort=' + i + ';draw()')}</div><div id="directory"></div>`
  )
}
function sortAccounts() {
  const compare = [
    (a, b) =>
      Number(active(b)) - Number(active(a)) ||
      dealValue(b) - dealValue(a) ||
      Number(!!b.contact) - Number(!!a.contact),
    (a, b) => dealValue(b) - dealValue(a),
    (a, b) =>
      (b.lastTouch || b.added || '').localeCompare(
        a.lastTouch || a.added || '',
      ),
    (a, b) => a.name.localeCompare(b.name),
  ]
  return results().sort(compare[accountSort])
}
function directoryRows(limit = 30) {
  pendingRows = null
  const ls = sortAccounts()
  if (directoryMode) {
    $('directory').innerHTML = directoryTable()
    return
  }
  const weeks = weeklyCalls()
  const cards = ls
    .slice(0, limit)
    .map((l) => {
      const values = weeks.get(l.id),
        max = values ? Math.max(1, ...values) : 1
      const spark = values
        ? curve(values.map((v, i) => [i * 9, 28 - (v * 25) / max]))
        : ''
      return `<div class="box accountCard"><div class="row">
  <span class="avatar" style="background:${['#f3dec5', '#dbdccc', '#d7e5f4', '#d3e9df', '#f8d8c9'][l.id % 5]}">${esc(initials(l.name))}</span>
  <button class="plain grow" onclick="detail(${l.id})">${esc(l.name)}<small>${esc(l.area) || 'No location'} · ${planLabels()[l.plan]}</small></button>
  ${role && !isWonStage(l.stage) ? `<input type="checkbox" aria-label="Select ${esc(l.name)}" value="${l.id}">` : ''}</div>
  <div class="row planPrice"><div><small>${h ? 'Plan value' : isWonStage(l.stage) ? 'Booked value' : 'Annual value'}</small><b>${dealLabel(l)}</b></div>${spark ? `<svg class="spark push" role="img" aria-label="Weekly calls over 12 weeks" viewBox="0 0 100 32"><title>Weekly calls · ${values.join(', ')}</title><path d="${spark}L99 31H0Z" fill="currentColor" opacity=".11"/><path class="trace" d="${spark}" pathLength="1" stroke="currentColor" stroke-width="1.35" fill="none"/></svg>` : '<small class="push">No recent calls</small>'}</div>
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
      (teamMode === 2 ? '' : scope() + monthSelector()) + createAccountButton(),
    ) +
    segment(
      ['Leaderboard', 'Directory', 'Accounts'],
      teamMode,
      (i) => 'teamMode=' + i + ';draw()',
    )
  if (teamMode === 2) return top + demoDirectory()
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

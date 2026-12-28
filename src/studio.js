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
const reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches
// Only the page surface and the navigation marker move. Retarget the
// marker from its current position if another click interrupts the slide.
function positionSlider(slide = false) {
  const bar = document.querySelector('.pills'),
    pill = bar?.querySelector('.slider'),
    el = bar?.querySelector('.active')
  if (!el || !bar.offsetWidth) return
  const from = slide
    ? pill.getBoundingClientRect().top - el.getBoundingClientRect().top
    : 0
  const top = el.offsetTop,
    height = el.offsetHeight
  for (const animation of pill.getAnimations()) animation.cancel()
  pill.style.top = top + 'px'
  pill.style.height = height + 'px'
  if (!reduced() && Math.abs(from) >= 1)
    pill.animate(
      [
        { transform: 'translateY(' + from + 'px)' },
        { transform: 'translateY(0)' },
      ],
      { duration: 180, easing: 'cubic-bezier(.2,.75,.2,1)' },
    )
}
function revealPage(content, changed) {
  for (const animation of content.getAnimations()) animation.cancel()
  if (!changed || reduced()) return
  content.animate(
    [
      { opacity: 0.76, transform: 'translateY(5px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    { duration: 160, easing: 'ease-out' },
  )
}
window.addEventListener('resize', () => {
  if (!document.querySelector('.mobile.menuBox')?.offsetWidth) closeMenus()
  positionSlider()
})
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
      scope() + action('book-open', 'How values work', 'explainPipeline()'),
    ) +
    `<div class="row leadTools">${segment(['Board', 'All deals', 'Won & lost'], boardMode, (i) => 'boardMode=' + i + ';draw()')}${values('All sources', ['Open pool', 'Assigned'], subset, 'subset=this.value;board()')}${geography()}${searchField('board()')}</div><div id="steps"></div><div id="board" class="board"></div>`
  )
}
function pipelineCard(l, i) {
  return `<div class="card" draggable="true" ondragstart="event.dataTransfer.setData('text/aivi','${l.id}')">
 <div class="row"><button class="plain grow" onclick="detail(${l.id})"><small>${esc(l.area) || 'New lead'} · ${planLabels()[l.plan]}</small><b>${esc(l.name)}</b></button>${icon('pencil', 'Edit details', 'editLead(' + l.id + ')')}</div>
 <div class="row dealValue">${money(plans[l.plan])}<label class="stagePick">Move ${svg('chevron-down', 12)}${stageMenu('Move stage', l.stage, 'let n=+this.value;this.value=' + i + ';detail(' + l.id + ',n)')}</label></div>
 ${callPreview(l)}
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
  const compare = [
    (a, b) =>
      Number(active(b)) - Number(active(a)) ||
      plans[b.plan] - plans[a.plan] ||
      Number(!!b.contact) - Number(!!a.contact),
    (a, b) => plans[b.plan] - plans[a.plan],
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

function workspaceShell(overdue) {
  const groups = [
    ['Workspace', [0, 1, 4, 5, 2, 3]],
    ['Sales', [6, 7, 10]],
    ['People & tools', [8, ...(role ? [9] : []), 11]],
  ]
  const navItem = (i) =>
    `<button data-tab="${i}" class="tab ${i === page ? 'active' : ''}" ${i === page ? 'aria-current="page"' : ''} aria-label="${pages[i]}" onclick="navigate(${i})">${svg(symbols[i], 18)}${pages[i]}${i === 4 ? '<span class="push navBadge">' + (overdue || '') + '</span>' : ''}</button>`
  const brandIcon = `<button class="identity" title="Choose workspace" onclick="login()"><span class="brandMark">${mark()}</span><span>${brand}<small>${product}</small></span>${svg('chevrons-up-down', 15)}</button>`
  const menu = `<div class="mobile menuBox">${icon('menu', 'Open navigation', "toggleMenu('mobileMenu',this)")}<div class="mobileMenu popover" hidden>${groups
    .flatMap((x) => x[1])
    .map(
      (i) =>
        `<button type="button" data-tab="${i}" class="${i === page ? 'current' : ''}" ${i === page ? 'aria-current="page"' : ''} onclick="navigate(${i})">${svg(symbols[i], 16)}${pages[i]}</button>`,
    )
    .join('')}${action('arrow-left', 'Workspace', 'login()')}</div></div>`
  const btnNew = `<button class="primary newBtn" aria-label="Add ${h ? 'Lead' : 'College'}" onclick="detail(-1)">${svg('plus', 17)}Add ${h ? 'lead' : 'college'}</button>`
  return `<div class="main appShell">
 <aside class="sidePanel">${brandIcon}
 <nav class="pills" aria-label="Main"><i class="slider"></i>${groups.map(([name, items]) => '<small>' + name + '</small>' + items.map(navItem).join('')).join('')}</nav>
 <button class="sideProfile" onclick="profileMenu()"><span class="avatar">${initials(profileName())}</span><span>${profileName()}<small>${roles[role]}</small></span>${svg('chevron-right', 15)}</button>
 </aside>
 <div class="workArea"><header class="topbar">${menu}
 <span class="crumb">${product} ${svg('chevron-right', 15)} <b>${pages[page]}</b></span>
 <div class="tools push"><button class="find" aria-label="Search pages and leads" onclick="searchAll()">${svg('search', 17)}<span>Search</span><kbd>⌘K</kbd></button>
 ${role ? flagsButton() : ''}${role === 2 ? icon('printer', 'Print', 'window.print()') : checkShortcut()}${btnNew}
 ${themeButton()}<button class="icon notify" title="Notifications" aria-label="Notifications" onclick="notifications()">${svg('bell', 18)}<b>${overdue || ''}</b></button>
 <button class="profileButton" title="${profileName()} · Switch profile" aria-label="Workspace and profile" onclick="profileMenu()">${initials(profileName())}<i></i></button>
 </div></header><div class="mobileContext">${flagsButton() + checkShortcut()}</div><p class="syncIssue danger" hidden>Attendance sync unavailable. Times may be incomplete.</p>
 <main id="content" data-page="${page}"></main><footer>${titleProduct()} · Demo workspace · Fictional data · ${linkTo('Switch profile', 'login(h)')}</footer></div></div>`
}
// Keep the shell, keyboard focus and sidebar scroll across page switches.
// A different profile or workspace must get its own navigation and controls.
function prepareWorkspace() {
  const identity = [h, role, profileId].join('/')
  const cutoff = today()
  const overdue = visible().filter((l) => dueBy(l, cutoff)).length
  let content = $('content')
  if (content?.dataset.identity !== identity) {
    document.body.className = 'work ' + theme
    document.body.dataset.terrain = ['employee', 'lead', 'executive'][role]
    $('root').innerHTML = workspaceShell(overdue)
    content = $('content')
    content.dataset.identity = identity
    positionSlider()
    return true
  }
  const changed = content.dataset.page !== String(page)
  const mobileNav = document.activeElement?.closest('.mobileMenu')
  const restoreFocus = document.activeElement?.classList.contains('tab')
  closeMenus()
  mobileNav?.previousElementSibling?.focus({ preventScroll: true })
  for (const el of document.querySelectorAll('.navBadge, .notify b'))
    el.textContent = overdue || ''
  refreshFlags()
  if (changed) {
    document.querySelector('.crumb b').textContent = pages[page]
    for (const el of document.querySelectorAll('[data-tab]')) {
      const current = Number(el.dataset.tab) === page
      el.classList.toggle(
        el.classList.contains('tab') ? 'active' : 'current',
        current,
      )
      if (current) el.setAttribute('aria-current', 'page')
      else el.removeAttribute('aria-current')
    }
    content.dataset.page = page
    if (restoreFocus)
      document.querySelector('.pills .active')?.focus({ preventScroll: true })
    positionSlider(true)
  }
  return changed
}
function dayPriorities(ls) {
  const due = ls.filter(dueNow).sort((a, b) => a.due.localeCompare(b.due))
  return `<section class="box priorities"><div class="row"><h2>Callbacks</h2><small>${due.filter(late).length} overdue · ${due.filter((x) => !late(x)).length} later today</small>${action('arrow-right', 'Open Today', 'navigate(4)', 'push')}</div><div class="priorityList">${
    due
      .slice(0, 3)
      .map(
        (l) =>
          `<div class="priorityItem"><button class="plain grow" onclick="detail(${l.id})"><small class="${late(l) ? 'danger' : 'good'}">${late(l) ? 'Overdue · ' : ''}${niceDate(l.due)}</small><b>${esc(l.name)}</b><small>${esc(l.contact) || 'No contact'}${role ? ' · ' + repName(l.owner) : ''}</small></button>${icon('phone-call', 'Log call with ' + esc(l.name), 'callForm(' + l.id + ')')}</div>`,
      )
      .join('') || '<p>All caught up. Open Today to plan the next calls.</p>'
  }</div></section>`
}
function executiveBrief(ls) {
  const open = ls.filter(active),
    lateCalls = ls.filter(late)
  return `<section class="box attentionBox"><div class="row"><h2>Needs attention</h2><small class="push">Right now</small></div>
 <button onclick="navigate(4)"><span>Overdue follow-ups</span><b>${lateCalls.length}</b>${svg('chevron-right')}</button>
 <button onclick="reviewPanel()"><span>Staff with long CRM gaps</span><b id="briefFlags">${reviewFlags().length}</b>${svg('chevron-right')}</button>
 <button onclick="showList('Open pipeline')"><span>Open pipeline · ${open.length} leads</span><b>${short(sum(open))}</b>${svg('chevron-right')}</button>
 <button onclick="openPayroll()"><span>Payroll & targets · ${mon(month)}</span>${svg('chevron-right')}</button></section>`
}
function leadSummary(id) {
  const l = db.list[id],
    latest = lastCalls.get(id)
  const nextEvents = events().filter((e) => e.lead === id && !ended(e))
  const updates = (callIndex.byLead.get(id) || [])
    .slice()
    .reverse()
    .sort((a, b) => b.time.localeCompare(a.time))
    .slice(0, 6)
    .map((c) => ({
      time: c.time,
      html: `<b>${outcomes()[c.out]}</b> · ${esc(c.by || repName(c.rep))}<p>${esc(noteText(c))}</p>${c.next ? '<small>Next · ' + esc(c.next) + '</small>' : ''}`,
    }))
  const meetings = events()
    .filter((e) => e.lead === id && ended(e))
    .map((e) => ({
      time: e.date + 'T' + e.start,
      html:
        linkTo(esc(e.title), 'eventInfo(' + e.id + ')') +
        '<p>' +
        esc(e.notes) +
        '</p>',
    }))
  const entries = [
    ...updates,
    ...meetings,
    ...(l.changes || []).map((e) => ({
      time: e.time,
      html: `${esc(e.by)} moved the lead from ${badge(e.from)} to ${badge(e.to)}`,
    })),
  ]
  if (l.added) entries.push({ time: l.added, html: 'Lead added' })
  const list = entries.sort((a, b) => b.time.localeCompare(a.time)).slice(0, 10)
  openForm(
    l.name,
    `<div class="leadActions row">${role === 2 ? '' : logAction(id) + meetLink(id)}${action('pencil', 'Edit details', 'editLead(' + id + ')', role === 2 ? 'primary' : '')}</div>
 <div class="row">${badge(l.stage)} <span>${repName(l.owner)}</span> <strong class="push">${money(plans[l.plan])} · ${planLabels()[l.plan]}</strong></div>
 <div class="nextTask"><h3>Next step</h3><p>${!active(l) ? stages[l.stage] + (l.won ? ' · Booked ' + niceDate(l.won) : '') : esc(latest?.next) || (!l.verified ? 'Verify the decision maker' : l.due ? 'Call ' + esc(l.contact) : nextEvents.length ? 'Prepare for your meeting' : 'Set a follow-up or log your next call')}</p>
 ${l.due ? '<b class="' + (late(l) ? 'danger' : 'good') + '">Callback · ' + niceDate(l.due) + '</b>' : ''}${nextEvents.map(agendaEntry).join('')}</div>
 <div class="contactSummary"><h3>${esc(l.contact) || 'No contact yet'} ${l.verified ? '<small class="good">Verified</small>' : ''}</h3><p>${[l.title, displayPhone(l), l.email].filter(Boolean).map(esc).join(' · ')}</p>
 <small>${[l.area, l.extra, l.info, l.partner].filter(Boolean).map(esc).join(' · ')}</small>
 ${l.legacyPilot ? '<p>Previously Pilot live. The original booking is preserved.</p>' : ''}</div>
 <div class="row"><h3>Recent activity</h3>${btn('Call history', 'thread(' + id + ')', 'push')}</div>
 <div class="leadTimeline">${list.map((e) => `<article><small>${niceDate(e.time)}</small><div>${e.html}</div></article>`).join('') || empty('No updates yet')}</div>`,
  )
  $('modal').classList.add('summaryDialog')
}
function explainPipeline() {
  openForm(
    'How to read the pipeline',
    `<h3>Open value</h3><p>The total plan value of leads still in progress. These are potential sales. Not interested and won leads are excluded.</p>
 ${h ? '' : '<h3>Pilot</h3><p>The college is trying the product. Its plan value stays open until Paid or Closed. Earlier records marked Pilot live were already booked in the old CRM and appear under Closed.</p>'}
 <h3>Won revenue</h3><p>${h ? 'Closed won marks a booking.' : 'Paid or Closed records a booking. Moving from Paid to Closed keeps the first booking date and counts the value once.'} Booked revenue uses plan prices. It is separate from cash received.</p>`,
  )
}

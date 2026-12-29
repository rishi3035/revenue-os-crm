// The top bar is shared by both products. All pages are also reachable
// from the phone menu, with the same role restrictions as the desktop bar.
const mainTabs = [0, 1, 5, 4, 2, 3, 8]
function workspaceShell(overdue) {
  const extra = [...(role ? [9] : []), 6, 7, 10, 11]
  const tab = (i, primary = false) =>
    `<button type="button" data-tab="${i}" class="${primary ? 'tab' : 'menuItem'}" onclick="navigate(${i})">${primary ? '' : svg(symbols[i], 16)}${pages[i]}</button>`
  const dropdown = (ids, name, trailing = '') =>
    `<div class="popover ${name}" id="${name}" hidden>${ids.map((i) => tab(i)).join('')}${trailing}</div>`
  const mobile = `<div class="mobile menuBox"><button type="button" class="icon" aria-label="Open navigation" aria-expanded="false" aria-controls="mobileMenu" onclick="toggleMenu('mobileMenu',this)">${svg('menu')}</button>
    ${dropdown([...mainTabs, ...extra], 'mobileMenu', action('arrow-left', 'Workspace', 'login()'))}</div>`
  const identity = `<button class="identity" title="Choose workspace" aria-label="Choose workspace · ${product} · ${roles[role]}" onclick="login()"><span class="brandMark">${mark()}</span><span class="brandText">${brand}<small>${product} · ${roles[role]}</small></span></button>`
  const nav = `<nav class="pills" aria-label="Main"><i class="slider"></i>${mainTabs.map((i) => tab(i, true)).join('')}
    <div class="menuBox"><button type="button" class="tab moreTab" aria-expanded="false" aria-controls="moreMenu" onclick="toggleMenu('moreMenu',this)">More ${svg('chevron-down', 13)}</button>${dropdown(extra, 'moreMenu')}</div></nav>`
  const add = 'Add ' + (h ? 'Lead' : 'College')
  const tools = `<div class="tools">
    <button class="find" aria-label="Search pages and leads" title="Search pages and leads" onclick="searchAll()">${svg('search', 17)}<span>Search</span><kbd>⌘K</kbd></button>
    ${flagsButton()}${role === 2 ? icon('printer', 'Print', 'window.print()') : checkShortcut()}
    <button class="primary newBtn" aria-label="${add}" title="${add}" onclick="detail(-1)">${svg('plus', 17)}<span>New</span></button>
    ${themeButton()}<button class="icon notify" title="Notifications" aria-label="Notifications" onclick="notifications()">${svg('bell', 18)}<b>${overdue || ''}</b></button>
    <button class="profileButton" title="${profileName()} · Switch profile" aria-label="Workspace and profile" onclick="profileMenu()">${initials(profileName())}<i></i></button>
  </div>`
  return `<div class="main workArea">
  <header class="topbar">${mobile}${identity}${nav}${tools}</header>
  <div class="mobileContext">${flagsButton() + checkShortcut()}</div>
  <p class="syncIssue danger" hidden>Attendance sync unavailable. Times may be incomplete.</p>
  <main id="content" data-page="${page}"></main><footer>${titleProduct()} · Demo workspace · Fictional data · ${linkTo('Switch profile', 'login(h)')}</footer></div>`
}
function highlightPage(slide) {
  for (const el of document.querySelectorAll('[data-tab]')) {
    const current = Number(el.dataset.tab) === page
    el.classList.toggle(
      el.classList.contains('tab') ? 'active' : 'current',
      current,
    )
    if (current) el.setAttribute('aria-current', 'page')
    else el.removeAttribute('aria-current')
  }
  const more = document.querySelector('.moreTab')
  const inMore = !mainTabs.includes(page)
  more.classList.toggle('active', inMore)
  more.title = inMore ? 'More · ' + pages[page] : 'More'
  positionSlider(slide)
}
// Keep the header and keyboard focus when changing tabs. Rebuild it
// when the product or profile changes so actions match the signed-in role.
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
    highlightPage(false)
    return true
  }
  const changed = content.dataset.page !== String(page)
  const menu = document.activeElement?.closest('.popover')
  const restoreFocus = document.activeElement?.classList.contains('tab')
  closeMenus()
  menu?.previousElementSibling?.focus({ preventScroll: true })
  document.querySelector('.notify b').textContent = overdue || ''
  refreshFlags()
  if (changed) {
    content.dataset.page = page
    highlightPage(true)
    if (restoreFocus)
      document.querySelector('.pills .active')?.focus({ preventScroll: true })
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
    ...(db.visits || [])
      .filter((v) => v.lead === id && inScope(v.rep))
      .map((v) => ({
        time: v.date + 'T' + v.time,
        html:
          '<b>' +
          visitKinds[v.kind] +
          ' · ' +
          (v.done ? 'Completed' : 'Planned') +
          '</b> · ' +
          esc(v.location) +
          '<p>' +
          esc(v.note) +
          '</p>',
      })),
    ...(l.changes || []).map((e) => ({
      time: e.time,
      html: `${esc(e.by)} moved the lead from ${badge(e.from)} to ${badge(e.to)}`,
    })),
  ]
  if (l.added) entries.push({ time: l.added, html: 'Lead added' })
  const list = entries.sort((a, b) => b.time.localeCompare(a.time)).slice(0, 10)
  openForm(
    l.name,
    `<div class="leadActions row">${role === 2 ? '' : logAction(id) + meetLink(id)}${role === 0 && l.owner === profileId ? action('plus', 'Log visit', 'visitForm(-1,' + id + ')') : ''}${action('pencil', 'Edit details', 'editLead(' + id + ')', role === 2 ? 'primary' : '')}</div>
 <div class="row">${badge(l.stage)} <span>${repName(l.owner)}</span> <strong class="push">${money(dealValue(l))} · ${planLabels()[l.plan]}</strong></div>${studentBreakdown(l)}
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
    `<h3>Open value</h3><p>The total deal value of leads still in progress. These are potential sales. Not interested and won leads are excluded.</p>
 ${h ? '' : '<h3>Pilot</h3><p>The college is trying the product. Its annual value stays open until Paid or Closed. Earlier records marked Pilot live were already booked in the old CRM and appear under Closed.</p>'}
 <h3>Won revenue</h3><p>${h ? 'Closed won marks a booking.' : 'Paid or Closed records a booking. Moving from Paid to Closed keeps the first booking date and counts the value once.'} ${h ? 'Booked revenue uses plan prices.' : 'From demo confirmation, the annual value is students × fee per student per year. Earlier records without pricing retain their plan estimate.'} It is separate from cash received.</p>`,
  )
}

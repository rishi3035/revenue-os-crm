const field = (name, title, v = '', type = 'text', extra = '') =>
    `<label>${title}<input name="${name}" type="${type}" value="${esc(v)}" ${extra}></label>`,
  pick = (name, title, a, v, empty = '') =>
    `<label>${title}<select name="${name}">${empty ? '<option value="-1">' + empty + '</option>' : ''}${opts(a, v)}</select></label>`,
  outcomes = () => [
    'No answer',
    'Busy',
    h ? 'Connected · scan complete' : 'Connected · pitched',
    h ? 'Score sent' : 'Email sent',
    h ? 'Walkthrough booked' : 'Demo scheduled',
    'Not interested',
    'Wrong number',
    'Connected · follow-up',
  ],
  connectedOut = (i) => ![0, 1, 6].includes(i)
function openForm(title, html, submit, label) {
  let m = $('modal')
  m.innerHTML = `<div class="row"><h2>${esc(title)}</h2>${btn('Close', 'modal.close()', 'push')}</div><form id="editor">${html}<p id="err" class="danger" role="alert"></p>${label ? '<br><button class="primary">' + label + '</button>' : ''}</form>`
  $('editor').onsubmit = (e) => {
    e.preventDefault()
    if (submit) submit(Object.fromEntries(new FormData(e.target)))
  }
  m.setAttribute('aria-label', title)
  if (!m.open) m.showModal()
  m.scrollTop = 0
}

function error(t) {
  $('err').textContent = t
  $('err').scrollIntoView()
}
function move(l, s) {
  if (s === 6 && l.stage !== 6) l.won = today()
  if (s !== 6) l.won = ''
  if (s === 6) l.due = ''
  l.stage = s
  if (l.owner < 0 && role === 0 && (s || l.verified)) l.owner = profileId
}
function detail(id, destination) {
  let fresh = id < 0,
    l = fresh
      ? {
          id: db.list.length,
          owner: -1,
          stage: 0,
          partner: 'Direct',
          plan: h ? 0 : 2,
        }
      : db.list[id],
    hist = db.logs
      .filter((c) => c.id === id)
      .sort((a, b) => b.time.localeCompare(a.time)),
    history =
      '<details><summary>Call history (' +
      hist.length +
      ')</summary>' +
      hist
        .map(
          (c) =>
            '<div class="line">' +
            c.time.replace('T', ' ') +
            ' · ' +
            people[c.rep] +
            ' · ' +
            outcomes()[c.out] +
            '<p>' +
            esc(noteText(c)) +
            '</p></div>',
        )
        .join('') +
      '</details>'
  let upcoming = events().filter((e) => e.lead === id && !ended(e))
  if (upcoming.length)
    history +=
      '<div class="leadEvents">' + upcoming.map(agendaEntry).join('') + '</div>'
  if (role === 2)
    return openForm(
      l.name,
      `<br><p>${people[l.owner] || 'Open pool'} · ${esc(l.area)}</p><h3>${stages[l.stage]} · ${money(plans[l.plan])}</h3>${l.won ? 'Closed ' + l.won : ''}${history}`,
    )
  openForm(
    fresh ? 'Add ' + (h ? 'lead' : 'college') : l.name,
    `${fresh ? '<p>New accounts start in the shared pool.</p>' : '<br><button type="button" onclick="callForm(' + id + ')">Log call' + (h ? ' / DM' : '') + '</button>' + meetLink(id) + history}${field('name', h ? 'Company' : 'College / University', l.name, 'text', 'required pattern=".*\\S.*"')}<div class="grid">${
      field('area', h ? 'Segment' : 'City / district', l.area) +
      field('extra', h ? 'Website' : 'State', l.extra) +
      field('info', h ? 'Technology stack' : 'Tier / affiliation', l.info) +
      field('partner', 'Channel partner', l.partner) +
      pick(
        'plan',
        'Plan',
        plans.map(
          (v, i) =>
            (h
              ? ['Builder', 'Agency', 'Enterprise']
              : ['Starter', 'Growth', 'Pro', 'University'])[i] +
            ' · ' +
            money(v),
        ),
        l.plan,
      )
    }${fresh ? '' : pick('stage', 'Stage', stages, destination ?? l.stage)}${role === 1 && !fresh ? pick('owner', 'Assign employee', people, l.owner, 'Open pool') : ''}</div><h3>Decision maker</h3><div class="grid">${field('contact', 'Name', l.contact) + field('title', 'Role', l.title) + field('phone', 'Phone', l.phone, 'tel') + field('email', 'Email', l.email, 'email')}</div>${field('link', 'LinkedIn profile', l.link, 'url')}<label class="row"><input type="checkbox" name="verified" ${l.verified ? 'checked' : ''}>Verified phone or LinkedIn profile</label><p>Leaving Start requires a verified contact. ${role === 0 && l.owner < 0 && !fresh ? 'Verifying claims this lead for you.' : ''}</p>${fresh ? '' : field('due', 'Callback or re-contact time', l.due, 'datetime-local')}`,
    (d) => {
      let next = {
          ...l,
          ...d,
          verified: !!d.verified,
          owner: +(d.owner ?? l.owner),
          plan: +d.plan,
        },
        s = +(d.stage ?? 0)
      if (
        next.verified &&
        (!next.contact.trim() ||
          !(
            next.phone.replace(/\D/g, '').length >= 10 ||
            /^https?:\/\/(www\.)?linkedin\.com\/in\/.+/i.test(next.link)
          ))
      )
        return error('Add a name and a 10-digit phone or LinkedIn profile.')
      if (l.stage === 6 && next.owner !== l.owner && s === 6)
        return error('A won deal stays with its current owner.')
      if (s && !next.verified)
        return error('Verify a decision maker before advancing.')
      if (s && role === 1 && next.owner < 0)
        return error('Assign an employee first.')
      if (!fresh) move(next, s)
      next.lastTouch = now()
      if (fresh) {
        next.added = today()
        region = channel = subset = ''
      }
      db.list[next.id] = next
      if (fresh) {
        who = dept = -1
        page = 1
        boardMode = 0
        query = ''
        filter = -1
      }
      commit(fresh ? 'Added to the open pool' : 'Lead updated')
    },
    fresh ? 'Add to open pool' : 'Save changes',
  )
}
function callForm(id) {
  let l = db.list[id]
  openForm(
    'Log call · ' + l.name,
    `${field('person', 'Spoken with', l.contact)}${field('time', 'Call happened at', now(), 'datetime-local', 'required max="' + now() + '"')}${pick('out', 'Outcome', outcomes(), -1, 'Choose outcome')}${pick('stage', 'Target stage', stages, l.stage)}<label>Call notes<textarea name="note" rows="3" placeholder="What happened? What comes next?"></textarea></label><div class="row">${[1, 24, 72].map((x) => '<button type="button" onclick="editor.elements.due.value=day(new Date(Date.now()+' + x + '*3600000))">+' + x + 'h</button>').join('')}</div>${field('due', 'Next callback / snooze', l.due, 'datetime-local')}<p>${l.owner < 0 ? 'A connected call requires a verified contact. Open the account to verify first.' : 'Logging replaces the previous reminder.'}</p>`,
    (d) => {
      let out = +d.out,
        s = +d.stage
      if (out < 0) return error('Choose an outcome.')
      if ((s || connectedOut(out)) && !l.verified)
        return error('Open account details and verify a contact first.')
      if (role === 1 && l.owner < 0)
        return error('Assign an employee in account details first.')
      if (l.owner < 0 && connectedOut(out)) l.owner = profileId
      l.due = d.due
      move(l, s)
      db.logs.push({ ...d, out, id, rep: l.owner < 0 ? profileId : l.owner })
      commit('Call saved')
      if (out === 4 && s === 3) offerMeeting(id)
    },
    'Save call',
  )
  let f = $('editor').elements
  f.out.onchange = () => {
    f.stage.value =
      [l.stage, l.stage, 1, 2, 3, 7, l.stage, Math.max(1, l.stage)][
        +f.out.value
      ] ?? l.stage
  }
}

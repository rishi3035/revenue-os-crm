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
    ...(h
      ? []
      : [
          'Confirm demo time',
          'MOU sent',
          'MOU signed',
          'Qualified lead',
          'Pilot started',
          'Paid',
          'Closed',
          'Demo completed',
        ]),
  ],
  connectedOut = (i) => ![0, 1, 6].includes(i)
function openForm(title, html, submit, label) {
  let m = $('modal')
  m.className = ''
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
function monthButtons() {
  return '<div class="row snoozeOptions">' + [1, 2, 3].map(n =>
    btn('In ' + n + (n === 1 ? ' month' : ' months'), 'chooseMonth(' + n + ')')
  ).join('') + '</div>'
}
function chooseMonth(n) {
  const input = $('editor').elements.due
  input.value = day(callbackMonth(n))
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
function missingCallback(s, due) {
  return s === deferredStage && (!due || due <= now() || !Number.isFinite(Date.parse(due)))
}
function move(l, s) {
  if (l.stage !== s)
    l.changes = [
      ...(l.changes || []),
      { time: now(), from: l.stage, to: s, by: profileName() },
    ]
  if (isWonStage(s)) {
    if (!isWonStage(l.stage) || !l.won) l.won = today()
  } else l.won = ''
  if (!isOpenStage(s)) l.due = ''
  if (l.stage !== s) delete l.legacyPilot
  if (s !== deferredStage) delete l.callbackNote
  l.stage = s
  if (l.owner < 0 && role === 0 && (s || l.verified)) l.owner = profileId
}
function detail(id, destination) {
  if (id >= 0 && destination === undefined) return leadSummary(id)
  return editLead(id, destination)
}
function editLead(id, destination) {
  let fresh = id < 0,
    l = fresh
      ? {
          id: db.list.length,
          owner: -1,
          stage: 0,
          partner: 'Direct',
          plan: h ? 0 : 2,
        }
      : db.list[id]
  openForm(
    fresh ? 'Add ' + (h ? 'lead' : 'college') : l.name,
    `${fresh ? '<p>New leads start in the shared pool.</p>' : btn('View summary', 'detail(' + id + ')', 'ghost')}${field('name', h ? 'Company' : 'College / University', l.name, 'text', 'required pattern=".*\\S.*"')}<div class="grid">${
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
            (h ? ' · ' + money(v) : ''),
        ),
        l.plan,
      )
    }${fresh ? '' : '<label>Pipeline stage' + stageMenu('stage', destination ?? l.stage) + '</label>'}${role > 0 && !fresh ? pick('owner', 'Assign employee', people, l.owner, 'Open pool') : ''}</div>${fresh ? '' : quoteFields()}<h3>Decision maker</h3><div class="grid">${field('contact', 'Name', l.contact) + field('title', 'Role', l.title) + field('phone', 'Phone', l.phone, 'tel') + field('email', 'Email', l.email, 'email')}</div>${field('link', 'LinkedIn profile', l.link, 'url')}<label class="row"><input type="checkbox" name="verified" ${l.verified ? 'checked' : ''}>Verified phone or LinkedIn profile</label><p>Verify the contact to advance. You can mark a lead Not interested at any time. ${role === 0 && l.owner < 0 && !fresh ? 'Verifying claims this lead for you.' : ''}</p>${fresh ? '' : field('due', 'Callback time · required for Follow up later', l.due, 'datetime-local') + monthButtons() + field('callbackNote', 'Callback note', l.callbackNote, 'text', 'maxlength="240" placeholder="e.g. Call after budget approval"')}`,
    ({ students, ...d }) => {
      let next = {
          ...l,
          ...d,
          stage: l.stage,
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
      if (next.owner !== l.owner && next.owner !== -1 && !mayAssign(next.owner))
        return error('Choose an active employee on your team.')
      if (isWonStage(l.stage) && next.owner !== l.owner && isWonStage(s))
        return error('A won deal stays with its current owner.')
      if (s && s !== 7 && !next.verified)
        return error('Verify a decision maker before advancing.')
      if (s && s !== 7 && role && next.owner < 0)
        return error('Assign an employee first.')
      if (missingCallback(s, d.due)) return error('Choose a future callback time for Follow up later.')
      if (!fresh) {
        showQuote(l, s)
        if (!applyQuote(next)) return
        move(next, s)
      }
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
      if (fresh) {
        $('board').scrollLeft = 0
        window.scrollTo(0, 0)
      }
    },
    fresh ? 'Add to open pool' : 'Save changes',
  )
  if (destination === deferredStage) $('editor').elements.due.focus()
  if (!fresh && !h) {
    const form = $('editor')
    const sync = () => showQuote(l, +form.elements.stage.value)
    form.oninput = sync
    form.elements.stage.onchange = sync
    sync()
  }
}

const main = document.querySelector('main')
const dialog = document.querySelector('dialog')
const form = document.querySelector('#editor')
const notice = document.querySelector('#notice')
const path = location.pathname
const preferred = new URLSearchParams(location.search).get('product')
let product = preferred === 'HMW' ? 'HMW' : 'CampusOS',
  me,
  people,
  deals,
  users,
  queue = false,
  meetingView = false,
  bookings = [],
  timer
const escapeHTML = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const button = (action, label, id = '', style = '') =>
  '<button type="button" class="' +
  style +
  '" data-action="' +
  action +
  '" data-id="' +
  id +
  '">' +
  label +
  '</button>'
const input = (
  key,
  label,
  value = '',
  type = 'text',
  extra = 'required maxlength="100"',
) =>
  '<label>' +
  label +
  '<input name="' +
  key +
  '" type="' +
  type +
  '" value="' +
  escapeHTML(value) +
  '" ' +
  extra +
  '></label>'
const option = (id, label, chosen) =>
  '<option value="' +
  escapeHTML(id) +
  '"' +
  (id === chosen ? ' selected' : '') +
  '>' +
  escapeHTML(label) +
  '</option>'
const stages = () => salesStages(product === 'HMW')
const local = (date) =>
  new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
function notify(message) {
  notice.textContent = message
  clearTimeout(timer)
  timer = setTimeout(() => (notice.textContent = ''), 6000)
}
async function api(action, data = {}) {
  const response = await fetch('/api/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (response.status === 401 && action !== 'verify') {
    main.replaceChildren()
    dialog.close()
    location.replace('/login')
  }
  const result = await response.json()
  if (!response.ok) throw Error(result.error || 'Request failed')
  return result
}
function submit(target, handler) {
  target.onsubmit = async (event) => {
    event.preventDefault()
    const save = target.querySelector('[type=submit]')
    save.disabled = true
    try {
      await handler(Object.fromEntries(new FormData(target)))
    } catch (error) {
      target.querySelector('[role=alert]').textContent = error.message
    } finally {
      save.disabled = false
    }
  }
}
function editor(title, fields, label, handler) {
  form.innerHTML =
    '<h2>' +
    escapeHTML(title) +
    '</h2>' +
    fields +
    '<div class="due" role="alert"></div><div class="row">' +
    button('cancel', 'Cancel') +
    '<button type="submit" class="primary push">' +
    label +
    '</button></div>'
  submit(form, async (data) => {
    await handler(data)
    dialog.close()
    await refresh()
  })
  dialog.showModal()
}
function entryPage() {
  const token = path === '/login' ? location.hash.slice(1) : ''
  if (token) history.replaceState(null, '', path + location.search)
  main.className = 'welcome'
  accessUI.entry(main, {
    page: path.slice(1) || 'home',
    token,
    async submit(data) {
      if (token) {
        await api('verify', { token })
        location.replace('/workspace?product=' + product)
      } else
        await api(path.slice(1), {
          ...data,
          product: data.workspace === '1' ? 'HMW' : product,
        })
    },
  })
}
function account(user) {
  editor(
    user ? 'Approve account request' : 'Create account',
    accessUI.accountForm(me, users || people, user),
    'Save and send invitation',
    async (data) => {
      const result = await api(user ? 'approve' : 'create', {
        ...data,
        id: user?.id,
        product,
      })
      notify(result.warning || 'Account created. Invitation sent.')
    },
  )
  accessUI.bindRole(form)
}
function leadEditor(lead, stage = lead?.stage ?? 0) {
  const { labels, order } = stages()
  editor(
    lead ? 'Update lead' : 'New lead',
    input('name', 'Company or college', lead?.name) +
      input(
        'phone',
        'Contact phone',
        lead?.phone,
        'tel',
        'required maxlength="32"',
      ) +
      '<label>Owner<select name="owner">' +
      people
        .filter((u) => u.state === 'active')
        .map((u) =>
          option(
            u.id,
            u.name + (u.team ? ' · ' + u.team : ''),
            lead?.owner ?? me.id,
          ),
        )
        .join('') +
      '</select></label><label>Stage<select name="stage">' +
      order.map((s) => option(s, labels[s], stage)).join('') +
      '</select></label><section id="reminder">' +
      input(
        'due',
        'Next callback',
        lead?.due && lead.due > Date.now() ? local(new Date(lead.due)) : '',
        'datetime-local',
        '',
      ) +
      '<div class="row compact">' +
      [1, 2, 3]
        .map((n) =>
          button('month', 'In ' + n + (n === 1 ? ' month' : ' months'), n),
        )
        .join('') +
      '</div></section><label>Call notes<textarea name="note" rows="3" maxlength="1000" placeholder="When should we reconnect and why?">' +
      escapeHTML(lead?.note) +
      '</textarea></label>',
    'Save lead',
    async (data) => {
      await api('save', {
        ...data,
        product,
        id: lead?.id,
        version: lead?.version,
        note: data.note.trim(),
        due: data.due ? Date.parse(data.due) : null,
      })
    },
  )
  const sync = () => {
    const s = Number(form.elements.stage.value)
    const closed = [7, 6, 11].includes(s)
    form.querySelector('#reminder').hidden = closed
    form.elements.due.disabled = closed
    form.elements.due.required = s === deferredStage
    form.elements.due.min = local(new Date())
  }
  form.elements.stage.onchange = sync
  sync()
  if (stage === deferredStage) form.elements.due.focus()
}
function card(l) {
  const owner = people.find((p) => p.id === l.owner)
  return (
    '<article draggable="true" data-lead="' +
    l.id +
    '"><small>' +
    escapeHTML(owner.name) +
    (queue ? ' · ' + stages().labels[l.stage] : '') +
    '</small><h2>' +
    escapeHTML(l.name) +
    '</h2>' +
    (l.due
      ? '<div class="' +
        (l.due <= Date.now() ? 'due' : '') +
        '">' +
        new Date(l.due).toLocaleString() +
        '</div>'
      : '') +
    '<p>' +
    escapeHTML(l.note) +
    '</p><div class="row"><a href="tel:' +
    l.phone.replace(/[^+0-9]/g, '') +
    '">' +
    escapeHTML(l.phone) +
    '</a>' +
    button('edit', 'Edit / move', l.id, 'push') +
    '</div></article>'
  )
}
function board() {
  const { labels, order } = stages()
  const callbacks = deals.filter((l) => l.due)
  const due = callbacks.filter((l) => l.due <= Date.now())
  const later = callbacks.filter((l) => l.due > Date.now())
  main.innerHTML =
    '<div class="row"><h1>' +
    product +
    '</h1>' +
    button('product', product === 'HMW' ? 'Open CampusOS' : 'Open HMW') +
    button('new', '+ New lead', '', 'primary push') +
    '</div><div class="row">' +
    button('pipeline', 'Pipeline · ' + deals.length) +
    button('queue', 'Callbacks · ' + due.length + ' due') +
    button('refresh', 'Refresh') +
    '</div>' +
    (queue
      ? '<h2>Due now · ' +
        due.length +
        '</h2>' +
        due.map(card).join('') +
        '<h2>Upcoming · ' +
        later.length +
        '</h2>' +
        later.map(card).join('')
      : '<div class="board">' +
        order
          .map((stage) => {
            const rows = deals.filter((l) => l.stage === stage)
            return (
              '<section class="lane" data-stage="' +
              stage +
              '"><h2>' +
              labels[stage] +
              ' · ' +
              rows.length +
              '</h2>' +
              (stage === deferredStage
                ? '<small>Schedule a callback for later.</small>'
                : '') +
              rows.map(card).join('') +
              '</section>'
            )
          })
          .join('') +
        '</div>')
}
let generation = 0
async function refresh() {
  const version = ++generation
  const result = await api('board', { product })
  if (version !== generation) return
  if (me && me.id !== result.me.id) {
    googleCalendar.disconnect()
    return location.reload()
  }
  ;({ me, people, deals, meetings: bookings } = result)
  document.querySelector('header').hidden = false
  const manager = accountPolicy.rolesFor(me).length > 0
  document.querySelector('nav').innerHTML =
    escapeHTML(me.name) +
    ' · ' +
    me.role +
    (path === '/workspace'
      ? button('pipeline', 'Pipeline')
      : '<a href="/workspace?product=' + product + '">Pipeline</a>') +
    button('meetings', 'Meetings') +
    (manager
      ? '<a href="/users?product=' +
        product +
        '">Accounts</a>' +
        button('add', 'Create account', '', 'primary')
      : '') +
    button('logout', 'Sign out')
  if (meetingView) {
    googleCalendar.configure(result.googleClientID)
    return meetingPage()
  }
  if (path === '/users') {
    if (!manager) return location.replace('/workspace?product=' + product)
    users = await api('users')
    main.innerHTML = '<h1>Manage accounts</h1>' + accessUI.directory(me, users)
  } else {
    const left = main.querySelector('.board')?.scrollLeft || 0
    board()
    if (!queue) main.querySelector('.board').scrollLeft = left
  }
}
document.addEventListener('click', async (event) => {
  const item = event.target.closest('[data-action],[data-account]')
  if (!item) return
  const action = item.dataset.action || item.dataset.account,
    id = Number(item.dataset.id)
  const user = users?.find((u) => u.id === id)
  try {
    switch (action) {
      case 'meetings':
        meetingView = true
        break
      case 'logout':
        googleCalendar.disconnect()
        await api('logout')
        location.replace('/login')
        return
      case 'cancel':
        return dialog.close()
      case 'month':
        form.elements.due.value = local(callbackMonth(id))
        return
      case 'new':
        return leadEditor()
      case 'edit':
        return leadEditor(deals.find((l) => l.id === id))
      case 'queue':
        queue = true
        break
      case 'pipeline':
        meetingView = false
        queue = false
        break
      case 'product':
        product = product === 'HMW' ? 'CampusOS' : 'HMW'
        history.replaceState(null, '', path + '?product=' + product)
        queue = false
        break
      case 'add':
        return account()
      case 'approve':
        return account(user)
      case 'email':
        return editor(
          'Email ' + user.email,
          '<label>Message<textarea name="message" required rows="6" maxlength="4000"></textarea></label>',
          'Send email',
          async (data) => {
            await api('email', { id, ...data })
            notify('Email sent')
          },
        )
      case 'invite':
      case 'delete':
      case 'restore':
      case 'suspend':
        if (!confirm(item.textContent + ' · ' + user.email + '?')) return
        await api(action, { id })
        notify('Done')
    }
    await refresh()
  } catch (error) {
    notify(error.message)
  }
})
main.ondragstart = (event) => {
  const card = event.target.closest('[data-lead]')
  if (card) event.dataTransfer.setData('text/aivi', card.dataset.lead)
}
main.ondragover = (event) => {
  const lane = event.target.closest('.lane')
  if (lane) {
    event.preventDefault()
    lane.classList.add('over')
  }
}
main.ondragleave = (event) =>
  event.target.closest('.lane')?.classList.remove('over')
main.ondrop = (event) => {
  event.preventDefault()
  const lane = event.target.closest('.lane')
  if (!lane) return
  lane.classList.remove('over')
  const lead = deals.find(
    (l) => l.id === Number(event.dataTransfer.getData('text/aivi')),
  )
  if (lead && lead.stage !== Number(lane.dataset.stage))
    leadEditor(lead, Number(lane.dataset.stage))
}
if (['/', '/login', '/request'].includes(path)) {
  entryPage()
  if (path === '/login') window.addEventListener('hashchange', entryPage)
} else {
  refresh().catch((error) => notify(error.message))
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload()
  })
}

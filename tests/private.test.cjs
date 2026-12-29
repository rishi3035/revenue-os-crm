const test = require('node:test')
const assert = require('node:assert/strict')
const { createService } = require('../server/private.cjs')
const { salesStages, callbackMonth } = require('../src/stages.js')

test('callback stage order and end of month dates', () => {
  for (const hmw of [false, true]) {
    const { labels, order } = salesStages(hmw)
    assert.deepEqual(order.slice(0, 3), [7, 13, 0])
    assert.equal(labels[13], 'Follow up later')
    assert.ok(order.every((i) => labels[i]))
  }
  const jan = new Date(2028, 0, 31, 16, 32)
  assert.deepEqual(callbackMonth(1, jan), new Date(2028, 1, 29, 16, 32))
  assert.deepEqual(callbackMonth(2, jan), new Date(2028, 2, 31, 16, 32))
  assert.deepEqual(callbackMonth(3, jan), new Date(2028, 3, 30, 16, 32))
})

test('approval, authorization, team scope, callbacks and session revocation', async (t) => {
  const origin = 'https://example.org'
  const inbox = new Map()
  const admin = 'admin@example.org'
  const server = createService({
    origin,
    admin,
    googleClientID: 'test.apps.googleusercontent.com',
    filename: ':memory:',
    mail: async (to, subject, body) => inbox.set(to, body),
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port + '/api/'
  async function post(action, data = {}, cookie = '', status = 200) {
    const r = await fetch(url + action, {
      method: 'POST',
      headers: { origin, cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    const body = await r.json()
    assert.equal(r.status, status, action + ' ' + JSON.stringify(body))
    return action === 'verify' && r.ok
      ? r.headers.get('set-cookie').split(';')[0]
      : body
  }
  const link = (email) => ({
    token: inbox.get(email).split('#')[1].slice(0, 64),
  })
  await post('login', { email: admin })
  const root = await post('verify', link(admin))
  await post('verify', link(admin), '', 401)
  const employee = { email: 'rep@example.org', name: 'Rep', role: 'Admin' }
  await post('request', employee)
  await post('login', employee)
  assert.equal(inbox.has(employee.email), false)
  const request = (await post('users', {}, root)).find(
    (u) => u.state === 'pending',
  )
  assert.equal(request.role, null)
  await post('approve', { ...request, role: 'Employee', team: 'East' }, root)
  const rep = await post('verify', link(employee.email))
  async function add(name, role, team) {
    const email = name + '@example.org'
    await post('create', { email, name, role, team }, root)
    return post('verify', link(email))
  }
  const lead = await add('east', 'Team lead', 'East')
  const other = await add('west', 'Team lead', 'West')
  const exec = await add('chief', 'Executive')
  for (const action of [
    'users',
    'suspend',
    'create',
    'approve',
    'delete',
    'invite',
    'email',
    'restore',
  ])
    await post(action, { id: request.id }, rep, 403)
  const candidate = {
    email: 'join@example.org',
    name: 'New hire',
    role: 'Employee',
    team: 'East',
  }
  await post('request', candidate)
  const pending = (await post('users', {}, root)).find(
    (u) => u.state === 'pending',
  )
  for (const cookie of [lead, exec]) {
    for (const role of ['Executive', 'Admin'])
      await post('create', { ...candidate, role }, cookie, 403)
    await post('approve', { ...candidate, id: pending.id }, cookie, 403)
    await post('delete', { id: request.id }, cookie, 403)
    const team = await post('users', {}, cookie)
    assert.ok(
      team.every(
        (u) =>
          u.state !== 'pending' && ['Employee', 'Team lead'].includes(u.role),
      ),
    )
    assert.ok(team.some((u) => u.id === request.id))
  }
  await post('create', { ...candidate, role: 'Team lead' }, lead, 403)
  await post('create', { ...candidate, team: 'West' }, lead, 403)
  await post('create', { ...candidate, email: 'new@example.org' }, lead)
  await post(
    'create',
    { ...candidate, email: 'newlead@example.org', role: 'Team lead' },
    exec,
  )
  await post(
    'create',
    { ...candidate, email: 'other@example.org', team: 'West' },
    exec,
  )
  assert.ok(
    (await post('users', {}, lead)).every(
      (u) => u.team === 'East' && u.role === 'Employee',
    ),
  )
  for (const action of ['invite', 'email', 'suspend', 'restore', 'delete']) {
    await post(action, { id: request.id, message: 'Example' }, other, 403)
  }
  const member = (await post('users', {}, lead)).find(
    (u) => u.email === 'new@example.org',
  )
  await post('suspend', { id: member.id }, lead)
  await post('restore', { id: member.id }, exec)
  await post('email', { id: member.id, message: 'Welcome' }, lead)
  assert.equal(inbox.get(member.email), 'Welcome')
  await post('delete', { id: member.id }, root)
  await post('delete', { id: pending.id }, root)
  await post('suspend', { id: 1 }, root, 403)
  await post('delete', { id: 1 }, root, 403)
  const product = 'CampusOS'
  const deal = {
    product,
    owner: request.id,
    name: 'College',
    phone: '+91 1234567890',
    stage: 13,
    note: 'After exams',
  }
  await post('save', deal, rep, 400)
  await post('save', { ...deal, due: 1 }, rep, 400)
  await post('save', { ...deal, due: Date.now() + 86400000 }, rep)
  const board = async (cookie) =>
    (await post('board', { product }, cookie)).deals
  assert.equal((await board(other)).length, 0)
  assert.equal((await board(exec)).length, 1)
  const [saved] = await board(lead)
  assert.equal(saved.note, deal.note)
  const booking = {
    product,
    expectedOwner: request.id,
    deal: saved.id,
    title: 'Demo',
    zone: 'Asia/Kolkata',
    startAt: Date.UTC(2035, 3, 15, 4),
    endAt: Date.UTC(2035, 3, 15, 5),
    organizer: 'personal@example.org',
    guests: 'tpo@example.org, TPO@example.org',
  }
  await post('booking', booking, other, 403)
  const meeting = await post('booking', booking, rep)
  assert.equal(meeting.owner, request.id)
  assert.deepEqual(meeting.guests, ['tpo@example.org'])
  assert.equal(meeting.organizer, 'personal@example.org')
  await post('booking', booking, rep, 409)
  const ref = { id: meeting.id, revision: meeting.revision, product }
  for (const cookie of [lead, other, exec]) {
    assert.deepEqual((await post('board', { product }, cookie)).meetings, [])
    for (const action of ['booking', 'remove-meeting', 'finish-meeting'])
      await post(action, ref, cookie, 403)
  }
  await post(
    'booking',
    { ...booking, ...ref, organizer: 'company@example.org' },
    rep,
    409,
  )
  const updated = await post(
    'booking',
    { ...booking, ...ref, guests: 'new@example.org' },
    rep,
  )
  assert.equal(updated.googleId, meeting.googleId)
  await post('remove-meeting', ref, rep, 409)
  await post('remove-meeting', { ...ref, revision: updated.revision }, rep)
  const block = await post('booking', { ...booking, block: true }, rep)
  assert.deepEqual(block.guests, [])
  assert.ok(!block.url && !block.deal)
  await post(
    'remove-meeting',
    { ...ref, id: block.id, revision: block.revision },
    rep,
  )

  assert.equal((await post('board', { product: 'HMW' }, rep)).deals.length, 0)
  await post(
    'save',
    { ...saved, owner: (await post('board', { product }, other)).me.id },
    other,
    403,
  )
  await post('save', { ...saved, stage: 7 }, lead)
  assert.equal((await board(rep))[0].due, null)
  await post('save', saved, rep, 409)
  const id = request.id
  await post('delete', { id }, root, 409)
  await post('email', { id, message: 'Hello' }, root)
  assert.equal(inbox.get(employee.email), 'Hello')
  await post('invite', { id }, root)
  await post('suspend', { id }, root)
  await post('board', { product }, rep, 401)
  await post('restore', { id }, root)
  await post('verify', link(employee.email), '', 401)
  await post('board', { product }, rep, 401)
  const manager = await post('board', { product }, exec)
  await post('save', { ...manager.deals[0], owner: manager.me.id }, exec)
  await post('delete', { id }, root)
  assert.ok(!(await post('users', {}, root)).some((u) => u.id === id))
  await post('logout', {}, root)
  await post('users', {}, root, 401)
})

test('private routes require a trusted origin and an active session', async (t) => {
  const origin = 'https://crm.example.org'
  const admin = 'owner@example.org'
  const messages = []
  const server = createService({
    origin,
    admin,
    filename: ':memory:',
    mail: async (to, subject, body) => {
      if (to !== admin) throw Error('fixture delivery failure')
      messages.push(body)
    },
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  const post = (action, data, cookie = '', source = origin) =>
    fetch(base + '/api/' + action, {
      method: 'POST',
      headers: { origin: source, cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  for (const path of [
    '/',
    '/login?product=HMW',
    '/request',
    '/workspace?product=HMW',
    '/users',
  ]) {
    const response = await fetch(base + path)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.doesNotMatch(
      await response.text(),
      /demo-accounts|demoAccount|Dashboard.html/,
    )
  }
  for (const action of [
    'board',
    'users',
    'save',
    'create',
    'approve',
    'delete',
    'email',
    'booking',
    'finish-meeting',
    'remove-meeting',
  ]) {
    assert.equal((await post(action, { role: 'Admin' })).status, 401)
  }
  await post('login', { email: admin, product: 'HMW' })
  assert.ok(messages[0].includes(origin + '/login?product=HMW#'))
  const token = messages[0].split('#')[1].slice(0, 64)
  const response = await post('verify', { token })
  const header = response.headers.get('set-cookie')
  for (const attr of ['__Host-', 'Secure', 'HttpOnly', 'SameSite=Strict'])
    assert.ok(header.includes(attr))
  const session = header.split(';')[0]
  const workspace = await (
    await post('board', { product: 'HMW' }, session)
  ).json()
  assert.equal(workspace.googleClientID, '')
  const draft = {
    product: 'HMW',
    title: 'Placement team demo',
    zone: 'Asia/Kolkata',
    expectedOwner: workspace.me.id,
    guests: 'tpo@example.org',
    startAt: Date.UTC(2035, 3, 15, 4),
    endAt: Date.UTC(2035, 3, 15, 5),
  }
  assert.equal(
    (
      await post(
        'booking',
        { ...draft, organizer: 'host@example.org' },
        session,
      )
    ).status,
    403,
  )
  const savedDraft = await (await post('booking', draft, session)).json()
  assert.equal(savedDraft.title, draft.title)
  assert.ok(!savedDraft.googleId && !savedDraft.organizer)
  const editDraft = {
    ...draft,
    id: savedDraft.id,
    revision: savedDraft.revision,
  }
  assert.equal(
    (
      await post(
        'booking',
        { ...editDraft, url: 'https://example.org/' },
        session,
      )
    ).status,
    400,
  )
  const url = 'https://meet.google.com/abc-defg-hij'
  assert.equal(
    (await (await post('booking', { ...editDraft, url }, session)).json()).url,
    url,
  )
  assert.equal(
    (await post('users', {}, session, 'https://outside.example')).status,
    403,
  )
  const candidate = {
    name: 'Manager',
    role: 'Team lead',
    team: 'East',
    email: 'manager@example.org',
  }
  const result = await post('create', candidate, session)
  assert.match((await result.json()).warning, /Delivery failed/)
  assert.equal((await post('create', candidate, session)).status, 409)
  const [manager] = await (await post('users', {}, session)).json()
  assert.equal(manager.email, candidate.email)
  assert.equal((await post('invite', { id: manager.id }, session)).status, 502)
})

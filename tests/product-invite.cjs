const { createService } = require('../server/private.cjs')
const assert = require('node:assert/strict')
const origin = 'http://127.0.0.1:4393'
const admin = 'admin@example.org'
const outbox = {}
const server = createService({
  origin,
  admin,
  filename: ':memory:',
  mail: async (email, subject, body) => {
    outbox[email] = new URL(body.split('\n')[2])
  },
})
let cookie = ''
async function post(action, data) {
  const res = await fetch(origin + '/api/' + action, {
    method: 'POST',
    headers: { origin, cookie, 'content-type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (res.headers.has('set-cookie'))
    cookie = res.headers.get('set-cookie').split(';')[0]
  const result = await res.json()
  assert.equal(res.status, 200, result.error)
  return result
}
server.listen(4393, '127.0.0.1', async () => {
  try {
    const request = {
      email: 'test@example.org',
      name: 'Test User',
      product: 'HMW',
    }
    await post('request', request)
    await post('login', { email: admin, product: 'CampusOS' })
    await post('verify', { token: outbox[admin].hash.slice(1) })
    const pending = (await post('users', {})).find(
      (row) => row.email === request.email,
    )
    assert.equal(pending.product, 'HMW')
    await post('approve', {
      ...pending,
      role: 'Executive',
      team: '',
      product: 'CampusOS',
    })
    assert.equal(outbox[request.email].searchParams.get('product'), 'HMW')
    console.log(
      'HMW preference carried through approval by a CampusOS administrator.',
    )
  } finally {
    server.close()
  }
})

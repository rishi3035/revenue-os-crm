// Exercise the private adapter without sending any requests to the real site.
const assert = require('node:assert/strict')
const { test } = require('node:test')
const { playbookHandler } = require('../server/playbook.cjs')
const feed = require('../src/campus-feed.js')

const data = {
  pillars: [{ title_en: 'Feature', desc_en: 'Example' }],
  personas: [{ persona_en: 'Reader', fear_en: 'Concern', quote_en: 'Hello' }],
  elevator: { problem_en: 'A', solution_en: 'B' },
  scripts: [
    { title_en: 'Scene', acts: [{ title_en: 'Act', paras_en: ['Hi'] }] },
  ],
  battlecard: { headers_en: ['Header'], rows: [['Cell']] },
  categories: [{ id: 1, short_en: 'First' }],
  qas: [{ catIndex: 1, q_en: 'Example?', l_en: 'Answer', r_en: 'Reply' }],
}
function request(method = 'GET') {
  const response = {
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v
    },
    writeHead(status) {
      this.status = status
      return this
    },
    end(body) {
      this.body = body
    },
  }
  return playbookHandler({ method }, response).then(() => response)
}
test('read fresh JSON only from the fixed sales source', async (t) => {
  const fetch = t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(url, feed.url)
    assert.equal(options.redirect, 'error')
    assert.equal(options.credentials, 'omit')
    return new Response(`<script id="app-data" type="application/json">${JSON.stringify(data)}</script>
      <script>throw Error('Do not execute')</script>`)
  })
  assert.equal((await request('POST')).status, 405)
  const first = await request()
  assert.equal(first.status, 200)
  assert.equal(first.headers['Cache-Control'], 'private, no-store')
  assert.deepEqual(JSON.parse(first.body), data)
  data.qas[0].r_en = 'Updated'
  assert.equal(JSON.parse((await request()).body).qas[0].r_en, 'Updated')
  assert.equal(fetch.mock.callCount(), 2)
})
test('discard missing, oversized and malformed responses', async (t) => {
  const responses = [
    new Response('Unreachable', { status: 503 }),
    new Response('<html>No data</html>'),
    new Response('x'.repeat(feed.limit + 1)),
    new Response('<script id="app-data" type="application/json">{}</script>'),
  ]
  t.mock.method(global, 'fetch', async () => responses.shift())
  while (responses.length) {
    const failure = await request()
    assert.equal(failure.status, 502)
    assert.equal(failure.body, 'CampusOS playbook unavailable')
  }
})

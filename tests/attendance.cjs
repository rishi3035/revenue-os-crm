const assert = require('node:assert/strict')
const { createAttendance } = require('../server/attendance.cjs')
const clock = require('../src/clock.js')
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path')
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crm-attendance-'))
const filename = path.join(dir, 'test.sqlite')
let time = Date.parse('2027-02-02T11:00:00+05:30')
const start = time,
  now = () => time
let app = createAttendance({ filename, now })
const members = Array.from({ length: 12 }, (_, index) => ({
  index,
  id: 'staff-' + index,
  team: index < 10 ? index % 2 : index - 10,
}))
const person = (i) => ({
  workspace: 0,
  role: i >= 10 ? 1 : 0,
  profileId: i % 10,
  userId: members[i].id,
  members,
})
const executive = {
  workspace: 0,
  role: 2,
  profileId: 0,
  userId: 'director',
  members,
}
const read = (actor) => app.run(actor, 'GET').days['2027-02-02'] || {}
const event = (type, offset, tab = 'first', actor = person(0)) => {
  time = start + offset * 1000
  return app.run(actor, 'POST', {
    type,
    tab,
    ...(type === 'note' ? { note: 'Admissions meeting' } : {}),
  })
}
try {
  assert.throws(() => app.run(null, 'GET'), { status: 403 })
  assert.throws(() => app.run(executive, 'POST', { type: 'in', tab: 'test' }), {
    status: 403,
  })
  assert.throws(
    () => app.run(person(0), 'POST', { type: 'in', tab: 'test', profileId: 1 }),
    { status: 400 },
  )
  assert.throws(
    () => app.run(person(0), 'POST', { type: 'active', tab: 'test' }),
    { status: 409 },
  )
  event('in', 0)
  event('active', 0)
  event('active', 10)
  event('in', 12, 'second')
  event('active', 12, 'second')
  event('away', 13, 'first')
  event('away', 19, 'second')
  event('active', 1820)
  event('active', 1830)
  event('active', 1840)
  event('active', 4600) // simulated sleep, no intermediate pulses
  event('idle', 4610)
  event('note', 4611)
  event('out', 4650)
  const totals = clock.totals(read(person(0))[0], time)
  assert.equal(totals.active, 49000)
  assert.equal(totals.elapsed, 4650000)
  assert.equal(totals.longest, 2760000)
  assert.equal(totals.flag, true)
  assert.equal(totals.state, 'Checked out')
  event('in', 5000)
  event('active', 5000)
  event('out', 5008)
  assert.equal(clock.totals(read(person(0))[0], time).elapsed, 4658000)
  for (const i of [1, 10, 11]) event('in', 5010, 'lead', person(i))
  assert.deepEqual(Object.keys(read(person(1))), ['1'])
  assert.deepEqual(Object.keys(read(person(10))), ['0', '10'])
  assert.deepEqual(Object.keys(read(person(11))), ['1', '11'])
  assert.deepEqual(Object.keys(read(executive)), ['0', '1', '10', '11'])
  assert.deepEqual(read({ ...executive, workspace: 1 }), {})
  app.close()
  app = createAttendance({ filename, now })
  assert.equal(read(executive)[0][0].note, 'Admissions meeting')
  const worker = person(1)
  const work = (kind, minutes) =>
    app.run(worker, 'POST', { type: 'work', tab: 'lead', kind, minutes })
  assert.throws(() => work('Travel', 181), { status: 400 })
  assert.throws(() => work('Unknown', 30), { status: 400 })
  const startWork = time
  work('Research', 15)
  event('active', 5010, 'lead', worker)
  event('active', 5020, 'lead', worker)
  event('away', 5021, 'lead', worker)
  const result = () => clock.totals(read(executive)[1], time)
  time = startWork + 600000
  assert.equal(result().state, 'Research')
  assert.equal(result().active, 600000)
  time += 600000
  assert.equal(result().active, 900000)
  assert.equal(result().away, 300000)
  work('Travel', 120)
  time += 60000
  app.run(worker, 'POST', { type: 'resume', tab: 'lead' })
  time += 30000
  assert.equal(result().active, 960000)
  time = Date.parse('2027-02-02T23:55:00+05:30')
  work('Demo', 60)
  time += 3600000
  assert.equal(clock.totals(read(executive)[1], time, false).active, 1260000)

  assert.throws(
    () => app.run(person(1), 'POST', { type: 'active', tab: 'lead' }),
    { status: 409 },
  )
  assert.equal(clock.totals(read(executive)[1], time, false).missing, true)
  console.log(
    'Server clock, duplicate tabs, idle, sleep, time gaps, re-entry, persistence, rollover and permissions passed',
  )
} finally {
  app.close()
  fs.rmSync(dir, { recursive: true })
}

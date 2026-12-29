// Mount behind the host's authentication, authorization, CSRF and JSON middleware.
// No route that trusts a supplied user/profile ID is exposed.
const { DatabaseSync } = require('node:sqlite')
const clock = require('../src/clock.js')
function problem(status) {
  throw Object.assign(new Error('Attendance request rejected'), { status })
}
function createAttendance({
  filename,
  now = Date.now,
  timeZone = 'Asia/Kolkata',
}) {
  const database = new DatabaseSync(filename)
  const format = new Intl.DateTimeFormat('sv-SE', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  database.exec(`PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS crm_attendance(
   workspace INTEGER NOT NULL, person TEXT NOT NULL, workday TEXT NOT NULL,
   sessions TEXT NOT NULL, PRIMARY KEY(workspace,workday,person)
 ) STRICT;`)
  const get = database.prepare(
    'SELECT sessions FROM crm_attendance WHERE workspace=? AND person=? AND workday=?',
  )
  const save =
    database.prepare(`INSERT INTO crm_attendance VALUES(?,?,?,?) ON CONFLICT(workspace,workday,person)
 DO UPDATE SET sessions=excluded.sessions`)
  const history = database.prepare(
    'SELECT workday,person,sessions FROM crm_attendance WHERE workspace=? AND workday BETWEEN ? AND ?',
  )
  function run(actor, method, input = {}) {
    // The host constructs actor from a verified session and an authorized roster.
    const { workspace, role, profileId, members, userId } = actor || {}
    if (
      ![0, 1].includes(workspace) ||
      ![0, 1, 2].includes(role) ||
      !Number.isInteger(profileId) ||
      profileId < 0 ||
      profileId >= (role ? 2 : 10) ||
      !Array.isArray(members) ||
      !userId
    )
      problem(403)
    const staff = members.filter(
      (m) =>
        Number.isInteger(m.index) &&
        m.index >= 0 &&
        m.index < 12 &&
        typeof m.id === 'string' &&
        m.id,
    )
    const id = role === 1 ? profileId + 10 : profileId
    const self = staff.find((m) => m.id === userId && m.index === id)
    if (role !== 2 && !self) problem(403)
    const permitted = new Map(
      staff
        .filter(
          (m) =>
            role === 2 ||
            m === self ||
            (role === 1 &&
              m.index < 10 &&
              self.team != null &&
              self.team === m.team),
        )
        .map((m) => [m.id, m.index]),
    )
    const ts = now(),
      date = format.format(ts)
    const result = { workspace, role, profileId, days: {} }
    if (method === 'GET') {
      const month = input.month || date.slice(0, 7)
      if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month))
        problem(400)
      result.month = month
      for (const r of history.all(workspace, month + '-01', month + '-31')) {
        if (permitted.has(r.person))
          (result.days[r.workday] ??= {})[permitted.get(r.person)] = JSON.parse(
            r.sessions,
          )
      }
      return result
    }
    if (method !== 'POST') problem(405)
    if (role === 2) problem(403)
    if (
      !input ||
      typeof input !== 'object' ||
      Object.keys(input).some(
        (k) =>
          !(
            input.type === 'work'
              ? ['tab', 'type', 'kind', 'minutes']
              : ['tab', 'type', 'note']
          ).includes(k),
      )
    )
      problem(400)
    const { type, tab, note } = input
    if (
      ![
        'in',
        'out',
        'active',
        'idle',
        'away',
        'note',
        'work',
        'resume',
      ].includes(type) ||
      typeof tab !== 'string' ||
      !/^[a-zA-Z0-9_-]{1,80}$/.test(tab)
    )
      problem(400)
    if (type === 'note' && (typeof note !== 'string' || note.length > 240))
      problem(400)
    const { kind, minutes } = input
    if (
      type === 'work' &&
      (!clock.kinds.includes(kind) ||
        !Number.isInteger(minutes) ||
        minutes < 1 ||
        minutes > 180)
    )
      problem(400)
    let dayEnd = ts + (type === 'work' ? minutes : 0) * 60000
    if (type === 'work' && format.format(dayEnd) !== date) {
      let lo = ts
      while (dayEnd - lo > 1) {
        const mid = Math.floor((lo + dayEnd) / 2)
        if (format.format(mid) === date) lo = mid
        else dayEnd = mid
      }
    }
    database.exec('BEGIN IMMEDIATE')
    try {
      const shifts = JSON.parse(
        get.get(workspace, userId, date)?.sessions || '[]',
      )
      if (type !== 'in' && (!shifts.length || shifts.at(-1).out)) problem(409)
      clock.record(shifts, { type, tab, note, kind, minutes, dayEnd }, ts)
      save.run(workspace, userId, date, JSON.stringify(shifts))
      database.exec('COMMIT')
      result.days[date] = { [id]: shifts }
      return result
    } catch (error) {
      database.exec('ROLLBACK')
      throw error
    }
  }
  function handler(req, res, next) {
    try {
      const result = run(
        req.attendanceActor,
        req.method,
        req.method === 'GET' ? req.query : req.body,
      )
      res.set('Cache-Control', 'private, no-store').json(result)
    } catch (error) {
      if (error.status)
        return res
          .status(error.status)
          .json({ error: 'Attendance request rejected' })
      next(error)
    }
  }
  return { run, handler, close: () => database.close() }
}
module.exports = { createAttendance }

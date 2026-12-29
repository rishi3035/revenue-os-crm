// Private calendars belong to the signed-in employee, not to the whole team.
// Google tokens stay in the browser. The server stores the booking and sync status.
const { randomUUID } = require('node:crypto')
const { guests } = require('../src/invitations.js')
function createMeetings({ db, check, field, address }) {
  db.exec(`CREATE TABLE IF NOT EXISTS meetings(
    id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
    product TEXT NOT NULL, startAt INTEGER NOT NULL, endAt INTEGER NOT NULL,
    revision INTEGER NOT NULL, data TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS by_host ON meetings(owner,startAt,endAt)`)
  const decode = ({ data, ...row }) => ({ ...row, ...JSON.parse(data) })
  function list(owner, product) {
    return db
      .prepare(
        'SELECT * FROM meetings WHERE owner=? AND product=? ORDER BY startAt',
      )
      .all(owner, product)
      .map(decode)
  }
  function link(value) {
    if (!value) return ''
    check(
      typeof value === 'string' &&
        /^https:\/\/meet\.google\.com\/[a-z0-9-]{3,80}\/?$/i.test(value),
      'Use the Google Meet joining link, without extra parameters',
      400,
    )
    return value
  }
  function change(owner, action, d) {
    const { product, startAt, endAt } = d
    check(['CampusOS', 'HMW'].includes(product), 'Unknown product', 400)
    const row = db
      .prepare('SELECT * FROM meetings WHERE id=? AND owner=? AND product=?')
      .get(Number(d.id || 0), owner, product)
    if (d.id || action !== 'booking') {
      check(row)
      check(
        row.revision === d.revision,
        'Booking changed. Refresh and retry.',
        409,
      )
    }
    const previous = row && JSON.parse(row.data)
    if (action === 'remove-meeting') {
      db.prepare('DELETE FROM meetings WHERE id=? AND owner=?').run(
        row.id,
        owner,
      )
      return {}
    }
    if (action === 'finish-meeting') {
      check(previous.googleId && previous.organizer === d.organizer)
      previous.url = previous.block ? '' : link(field(d.url, 150))
      previous.synced = row.revision
      db.prepare('UPDATE meetings SET data=? WHERE id=?').run(
        JSON.stringify(previous),
        row.id,
      )
      return decode({ ...row, data: JSON.stringify(previous) })
    }
    check(action === 'booking')
    check(
      Number.isSafeInteger(startAt) &&
        Number.isSafeInteger(endAt) &&
        startAt >= Date.UTC(1999, 11) &&
        endAt <= Date.UTC(2100, 0, 2) &&
        endAt - startAt >= 900000 &&
        endAt - startAt <= 86400000,
      'Choose a valid time of at least 15 minutes.',
      400,
    )
    check(
      !db
        .prepare(
          'SELECT id FROM meetings WHERE owner=? AND startAt<? AND endAt>? AND id<>?',
        )
        .get(owner, endAt, startAt, row?.id || 0),
      'You already have a booking at this time.',
      409,
    )
    const zone = field(d.zone)
    try {
      new Intl.DateTimeFormat('en', { timeZone: zone })
    } catch {
      check(false, 'Invalid time zone', 400)
    }
    const block = d.block === true
    if (previous?.googleId)
      check(
        previous.block === block && previous.organizer === d.organizer,
        'Use the original calendar and booking type.',
        409,
      )
    const data = {
      title: field(d.title, 150),
      zone,
      block,
      guests: [],
      agenda: '',
      url: '',
    }
    if (!block) {
      if (Number(d.deal)) {
        check(
          db
            .prepare(
              'SELECT id FROM deals WHERE owner=? AND id=? AND product=?',
            )
            .get(owner, Number(d.deal), product),
        )
        data.deal = Number(d.deal)
      }
      try {
        data.guests = guests(d.guests || '')
      } catch (e) {
        check(false, e.message, 400)
      }
      data.agenda = d.agenda ? field(d.agenda, 1200) : ''
      data.url = link(d.url)
    }
    if (d.organizer) {
      data.googleId = previous?.googleId || randomUUID().replaceAll('-', '')
      data.organizer = address(d.organizer)
      data.synced = previous?.synced || 0
      data.url = previous?.url || ''
    }
    const args = [startAt, endAt, JSON.stringify(data)]
    const saved = row
      ? db
          .prepare(
            'UPDATE meetings SET startAt=?,endAt=?,data=?,revision=revision+1 WHERE id=? RETURNING *',
          )
          .get(...args, row.id)
      : db
          .prepare(
            'INSERT INTO meetings(startAt,endAt,data,revision,owner,product) VALUES(?,?,?,1,?,?) RETURNING *',
          )
          .get(...args, owner, product)
    return decode(saved)
  }
  return { list, change }
}
module.exports = { createMeetings }

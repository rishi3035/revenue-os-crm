// Node 24. This server never serves the public demo, repository or database.
const http = require('node:http')
const fs = require('node:fs')
const { DatabaseSync } = require('node:sqlite')
const { randomBytes, createHash } = require('node:crypto')
const { spawn } = require('node:child_process')
const policy = require('../src/permissions.js')
const { salesStages, deferredStage } = require('../src/stages.js')
const token = () => randomBytes(32).toString('hex')
const digest = (value) => createHash('sha256').update(value).digest('hex')
const emailPattern = /^[a-z0-9_+][a-z0-9._+-]*@[a-z0-9.-]+\.[a-z]{2,}$/i
function check(ok, message = 'Access denied', status = 403) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
function field(value, max = 100) {
  check(
    typeof value === 'string' && value.trim() && value.length <= max,
    'Check your entries',
    400,
  )
  return value.trim()
}
function address(value) {
  const email = field(value, 254).toLowerCase()
  check(emailPattern.test(email), 'Invalid email address', 400)
  return email
}

function sendMail(to, subject, body) {
  const from = address(process.env.MAIL_FROM)
  return new Promise((resolve, reject) => {
    const child = spawn('/usr/sbin/sendmail', ['-i', '-f', from, to], {
      stdio: ['pipe', 'ignore', 'ignore'],
      timeout: 15000,
    })
    child.on('error', reject)
    child.stdin.on('error', reject)
    child.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error('Mail failed')),
    )
    child.stdin.end(
      [
        'From: ' + from,
        'To: ' + to,
        'Subject: ' + subject,
        'Content-Type: text/plain; charset=UTF-8',
        '',
        body,
        '',
      ].join('\n'),
    )
  })
}

function createService({
  filename,
  origin,
  admin,
  mail = sendMail,
  googleClientID = process.env.GOOGLE_CLIENT_ID || '',
}) {
  const secure = origin.startsWith('https://')
  check(
    new URL(origin).origin === origin &&
      (secure || /^http:\/\/127\.0\.0\.1:\d+$/.test(origin)),
    'Use an HTTPS origin or local loopback',
  )
  const db = new DatabaseSync(filename)
  db.exec(
    'PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; ' +
      'CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE, name TEXT, role TEXT, team TEXT, state TEXT);' +
      'CREATE TABLE IF NOT EXISTS tickets(hash TEXT PRIMARY KEY, uid INTEGER REFERENCES users ON DELETE CASCADE, kind TEXT, expires INTEGER);' +
      'CREATE TABLE IF NOT EXISTS deals(id INTEGER PRIMARY KEY, product TEXT, owner INTEGER REFERENCES users, name TEXT, phone TEXT, stage INTEGER, due INTEGER, note TEXT, version INTEGER DEFAULT 1);',
  )
  const run = (sql, ...args) => db.prepare(sql).run(...args)
  const get = (sql, ...args) => db.prepare(sql).get(...args)
  const all = (sql, ...args) => db.prepare(sql).all(...args)
  // Preferred landing page for an invitation, never an authorization grant.
  if (!all('PRAGMA table_info(users)').some((col) => col.name === 'product'))
    db.exec('ALTER TABLE users ADD COLUMN product TEXT')
  if (!get('SELECT id FROM users LIMIT 1')) {
    run(
      'INSERT INTO users(email,name,role,team,state) VALUES(?,?,?,?,?)',
      address(admin),
      'Administrator',
      'Admin',
      '',
      'active',
    )
  }
  const meetings = require('./meetings.cjs').createMeetings({
    db,
    check,
    field,
    address,
  })
  check(
    !googleClientID ||
      /^[-a-z0-9]+\.apps\.googleusercontent\.com$/i.test(googleClientID),
    'Invalid Google web client ID',
  )
  const limits = new Map()
  function cleanup() {
    run('DELETE FROM tickets WHERE expires<=?', Date.now())
    for (const [key, item] of limits)
      if (item.until <= Date.now()) limits.delete(key)
  }
  function limit(key, maximum) {
    const bucket = limits.get(key) || { count: 0, until: Date.now() + 600000 }
    limits.set(key, bucket)
    return ++bucket.count <= maximum
  }
  function issue(id, kind, lifetime) {
    const secret = token()
    run(
      'INSERT INTO tickets VALUES(?,?,?,?)',
      digest(secret),
      id,
      kind,
      Date.now() + lifetime,
    )
    return secret
  }
  async function invite(user, product) {
    const secret = issue(user.id, 'login', 900000)
    try {
      await mail(
        user.email,
        'Your Revenue OS sign-in link',
        'Sign in to Revenue OS within 15 minutes. This link works once.\n\n' +
          origin +
          (product === 'HMW' ? '/login?product=HMW#' : '/login#') +
          secret +
          '\n\nIf you did not request access, ignore this email.',
      )
    } catch {
      run('DELETE FROM tickets WHERE hash=?', digest(secret))
      check(
        false,
        'Email failed. Check mail settings and resend from Users.',
        502,
      )
    }
  }
  const cookie = secure ? '__Host-revenue' : 'revenue'
  const scope = (actor, target) =>
    actor.role === 'Admin' ||
    actor.role === 'Executive' ||
    actor.id === target.id ||
    (actor.role === 'Team lead' &&
      target.role === 'Employee' &&
      actor.team === target.team)
  async function api(req, res, d) {
    const action = req.url.slice(5)
    cleanup()
    const secret =
      (req.headers.cookie || '')
        .split(/;\s*/)
        .find((x) => x.startsWith(cookie + '='))
        ?.split('=')[1] || ''
    const session = digest(secret)
    const setCookie = (value, seconds) =>
      res.setHeader(
        'Set-Cookie',
        cookie +
          '=' +
          value +
          '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' +
          seconds +
          (secure ? '; Secure' : ''),
      )
    if (action === 'logout') {
      run('DELETE FROM tickets WHERE hash=?', session)
      setCookie('', 0)
      return {}
    }
    if (['login', 'request', 'verify'].includes(action)) {
      check(limit(req.socket.remoteAddress, 120), 'Try again later', 429)
      if (action === 'verify') {
        const ticket = get(
          "DELETE FROM tickets WHERE hash=? AND kind='login' AND expires>? RETURNING uid",
          digest(field(d.token)),
          Date.now(),
        )
        check(
          ticket &&
            get(
              "SELECT id FROM users WHERE id=? AND state='active'",
              ticket.uid,
            ),
          'Link expired or already used. Request another link.',
          401,
        )
        setCookie(issue(ticket.uid, 'session', 28800000), 28800)
        return {}
      }
      const email = address(d.email)
      if (!limit(email, 4)) return {}
      if (action === 'request') {
        run(
          "INSERT OR IGNORE INTO users(email,name,state,product) VALUES(?,?,'pending',?)",
          email,
          field(d.name),
          d.product === 'HMW' ? 'HMW' : 'CampusOS',
        )
      } else {
        const user = get(
          "SELECT * FROM users WHERE email=? AND state='active'",
          email,
        )
        if (user)
          invite(user, d.product).catch(() =>
            console.error('Sign-in mail delivery failed'),
          )
      }
      return {}
    }
    const me = get(
      "SELECT u.* FROM users u JOIN tickets t ON t.uid=u.id WHERE t.hash=? AND t.kind='session' AND t.expires>? AND u.state='active'",
      session,
      Date.now(),
    )
    check(me, 'Sign in again', 401)
    const user = (id) => get('SELECT * FROM users WHERE id=?', id)
    if (['booking', 'finish-meeting', 'remove-meeting'].includes(action)) {
      if (action === 'booking')
        check(
          d.expectedOwner === me.id,
          'CRM account changed. Reload before booking.',
        )
      if (d.organizer) check(googleClientID)
      return meetings.change(me.id, action, d)
    }
    if (action === 'board' || action === 'save') {
      check(['CampusOS', 'HMW'].includes(d.product), 'Unknown workspace', 400)
      if (action === 'board') {
        const people = all(
          "SELECT id,name,team,role,state FROM users WHERE state!='pending'",
        ).filter((u) => scope(me, u))
        const ids = new Set(people.map((u) => u.id))
        return {
          me,
          googleClientID,
          meetings: meetings.list(me.id, d.product),
          people,
          deals: all(
            'SELECT * FROM deals WHERE product=? ORDER BY due IS NULL, due, id',
            d.product,
          ).filter((l) => ids.has(l.owner)),
        }
      }
      const owner = user(Number(d.owner))
      check(owner && owner.state === 'active' && scope(me, owner))
      const stage = Number(d.stage)
      check(
        salesStages(d.product === 'HMW').order.includes(stage),
        'Invalid stage',
        400,
      )
      const due = [7, 11, 6].includes(stage) ? null : d.due || null
      check(
        (!due && stage !== deferredStage) ||
          (Number.isSafeInteger(due) &&
            due > Date.now() &&
            due < 8640000000000000),
        'Choose a future callback time',
        400,
      )
      const phone = field(d.phone, 32)
      check(
        /^[+0-9() .-]+$/.test(phone) && phone.replace(/\D/g, '').length >= 7,
        'Check phone number',
        400,
      )
      const values = [
        owner.id,
        field(d.name),
        phone,
        stage,
        due,
        d.note ? field(d.note, 1000) : '',
      ]
      if (d.id) {
        const current = get(
          'SELECT * FROM deals WHERE id=? AND product=?',
          Number(d.id),
          d.product,
        )
        check(current && scope(me, user(current.owner)))
        check(
          run(
            'UPDATE deals SET owner=?,name=?,phone=?,stage=?,due=?,note=?,version=version+1 WHERE id=? AND version=?',
            ...values,
            current.id,
            Number(d.version),
          ).changes,
          'Lead changed. Refresh before editing.',
          409,
        )
      } else
        run(
          'INSERT INTO deals(owner,name,phone,stage,due,note,product) VALUES(?,?,?,?,?,?,?)',
          ...values,
          d.product,
        )
      return {}
    }

    check(policy.rolesFor(me).length)
    if (action === 'users') {
      return all('SELECT * FROM users ORDER BY state DESC,name').filter(
        (target) => policy.manages(me, target),
      )
    }
    if (action === 'create' || action === 'approve') {
      if (action === 'approve')
        check(policy.allows(me, action, user(Number(d.id))))
      check(policy.canCreate(me, d.role, d.team))
      const team = ['Team lead', 'Employee'].includes(d.role)
        ? field(d.team)
        : ''
      const email = address(d.email)
      const name = field(d.name)
      const result =
        action === 'create'
          ? run(
              "INSERT OR IGNORE INTO users(name,role,team,email,state) VALUES(?,?,?,?,'active')",
              name,
              d.role,
              team,
              email,
            )
          : run(
              "UPDATE users SET name=?,role=?,team=?,state='active' WHERE email=? AND id=? AND state='pending'",
              name,
              d.role,
              team,
              email,
              Number(d.id),
            )
      check(result.changes, 'Email already registered or request changed', 409)
      try {
        const recipient = get('SELECT * FROM users WHERE email=?', email)
        await invite(recipient, recipient.product || d.product)
      } catch (error) {
        if (error.status !== 502) throw error
        return {
          warning:
            'Account saved. Delivery failed. Resend the invitation from Accounts.',
        }
      }
      return {}
    }
    const target = user(Number(d.id))
    check(policy.allows(me, action, target))
    if (action === 'delete') {
      check(
        !get('SELECT id FROM deals WHERE owner=?', target.id),
        'Reassign all leads in both products first',
        409,
      )
      check(
        !get(
          'SELECT id FROM meetings WHERE owner=? AND endAt>?',
          target.id,
          Date.now(),
        ),
        'Cancel or move upcoming meetings before deleting this account.',
        409,
      )
      run('DELETE FROM users WHERE id=?', target.id)
    } else if (action === 'suspend' || action === 'restore') {
      check(target.state === (action === 'restore' ? 'suspended' : 'active'))
      run('DELETE FROM tickets WHERE uid=?', target.id)
      run(
        'UPDATE users SET state=? WHERE id=?',
        action === 'restore' ? 'active' : 'suspended',
        target.id,
      )
    } else {
      check(target.state === 'active')
      if (action === 'invite') await invite(target, target.product)
      else {
        check(action === 'email')
        await mail(
          target.email,
          'Revenue OS team message',
          field(d.message, 4000),
        ).catch(() => check(false, 'Mail delivery failed', 502))
      }
    }
    return {}
  }
  const files = new Map([
    ['/', 'private.html'],
    ['/workspace', 'private.html'],
    ['/permissions.js', '../src/permissions.js'],
    ['/landing.js', '../src/landing.js'],
    ['/landing.css', '../src/landing.css'],
    ['/access.js', '../src/access.js'],
    ['/art.js', '../src/art.js'],
    ['/access.css', '../src/access.css'],
    ['/line.woff2', '../src/line.woff2'],
    ['/sans.woff2', '../src/sans.woff2'],
    ['/backgrounds/horizon.webp', '../src/backgrounds/horizon.webp'],
    ['/backgrounds/stories.webp', '../src/backgrounds/stories.webp'],
    ['/outfit.woff2', '../src/outfit.woff2'],
    ['/backgrounds/login.webp', '../src/backgrounds/login.webp'],
    ['/login', 'private.html'],
    ['/request', 'private.html'],
    ['/users', 'private.html'],
    ['/private.js', 'private.js'],
    ['/private.css', 'private.css'],
    ['/stages.js', '../src/stages.js'],
    ['/invitations.js', '../src/invitations.js'],
    ['/google-calendar.js', '../src/google-calendar.js'],
    ['/meetings.js', 'meetings.js'],
  ])
  const server = http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self';" +
        (googleClientID
          ? " script-src 'self' https://accounts.google.com/gsi/; frame-src 'self' https://accounts.google.com/gsi/; connect-src 'self' https://accounts.google.com/gsi/ https://www.googleapis.com; style-src 'self' https://accounts.google.com/gsi/style"
          : ''),
    )
    try {
      const path = req.url.split('?')[0]
      if (req.method === 'GET' && path === '/favicon.ico')
        return res.writeHead(204).end()
      if (req.method === 'GET' && files.has(path)) {
        const mime = {
          js: 'text/javascript',
          css: 'text/css',
          webp: 'image/webp',
          woff2: 'font/woff2',
        }
        res.setHeader(
          'Content-Type',
          mime[path.split('.').pop()] || 'text/html; charset=utf-8',
        )
        return res.end(fs.readFileSync(__dirname + '/' + files.get(path)))
      }
      res.setHeader('Content-Type', 'application/json')
      check(
        req.method === 'POST' &&
          req.url.startsWith('/api/') &&
          req.headers.origin === origin &&
          req.headers['content-type'] === 'application/json',
      )
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        check(raw.length <= 16384, 'Request too large', 413)
      }
      const data = JSON.parse(raw)
      check(data && typeof data === 'object', 'Invalid request', 400)
      res.end(JSON.stringify(await api(req, res, data)))
    } catch (e) {
      res.statusCode = e.status || (e instanceof SyntaxError ? 400 : 500)
      res.end(
        JSON.stringify({ error: e.status ? e.message : 'Request failed' }),
      )
    }
  })
  server.on('close', () => db.close())
  return server
}

module.exports = { createService }
if (require.main === module) {
  process.umask(0o077)
  address(process.env.MAIL_FROM)
  fs.accessSync('/usr/sbin/sendmail', fs.constants.X_OK)
  const port = Number(process.env.PORT || 4312)
  createService({
    filename: process.env.CRM_DB || __dirname + '/private.sqlite',
    origin: process.env.CRM_ORIGIN || 'http://127.0.0.1:' + port,
    admin: process.env.CRM_ADMIN,
  }).listen(port, '127.0.0.1')
}

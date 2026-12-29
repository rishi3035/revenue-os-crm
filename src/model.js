const $ = (id) => document.getElementById(id),
  esc = (x) =>
    String(x ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;'),
  seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const logo =
  '<div class="logo"><svg width="33" height="31" viewBox="0 0 34 31"><path fill="#e05b34" d="M0 29 13 2h8L8 29Z"/><path fill="#25332c" d="m16 18 5-10 12 21h-9l-4-8-4 8H10Z"/></svg>AIVI</div>'
function art(h) {
  let ink = h ? '#155b59' : '#944125',
    bg = h ? '#d5eee9' : '#fae5cc',
    accent = h ? '#28a496' : '#f47b45'
  return `<svg viewBox="0 0 440 232" aria-hidden="true" fill="none" stroke="${ink}" stroke-width="1.25"><defs><pattern id="g${h}" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 22V0H22" opacity=".14"/></pattern></defs><path fill="${bg}" stroke="none" d="M0 0h440v232H0z"/><path fill="url(#g${h})" stroke="none" d="M0 0h440v232H0z"/>
${h ? `<ellipse cx="220" cy="122" rx="190" ry="43" transform="rotate(-17 220 122)" stroke-dasharray="4 4"/><circle cx="220" cy="121" r="87" fill="#9fdbcd"/><g transform="rotate(23 220 121)">${seq(6, (i) => `<ellipse cx="220" cy="121" rx="${10 + i * 14}" ry="87"/>`)}${seq(11, (i) => `<ellipse cx="220" cy="${46 + i * 15}" rx="${Math.sqrt(7569 - (75 - i * 15) ** 2)}" ry="${(6 - Math.abs(5 - i)) * 2}"/>`)}</g><path d="M38 177Q50 225 320 117Q434 64 401 59" stroke-width="2"/><circle cx="348" cy="102" r="11" fill="${accent}"/><circle cx="85" cy="134" r="6" fill="#fff"/><path fill="${ink}" d="M110 44l4 14 14 4-14 4-4 14-4-14-14-4 14-4zM340 163l3 10 10 3-10 3-3 10-3-10-10-3 10-3z"/>` : `<circle cx="274" cy="93" r="66" fill="${accent}" stroke="none"/><path d="M0 193H440M0 202H440M13 216H133M294 216H423M96 57q6-5 12 1 6-6 13-4M123 42q5-4 10 1 5-5 10-3"/>${[48, 377].map((x) => `<ellipse cx="${x}" cy="159" rx="14" ry="33" fill="#e1a575"/><path d="M${x} 192v-44"/>`).join('')}<path fill="#ffeacf" d="M72 193V115H368V193Z"/>${seq(14, (i) => `<path fill="#b65e3c" d="M${83 + i * 20} 180v-40a6 6 0 0 1 12 0v40z"/>`)}<path fill="#ffeacf" d="M65 113h310v9H65zM134 193V104H306V193Z"/><path fill="#b96240" d="M141 110H299V185H141Z"/><path d="M220 72V24l28 6-28 9" fill="#fcf4d9"/><path fill="#ffeacf" d="M119 102 220 53 321 102V111H119ZM135 98 220 61 305 98Z"/><circle cx="220" cy="83" r="9"/><path d="M220 76v7h5"/>${seq(6, (i) => `<g transform="translate(${142 + i * 28} 111)" fill="#ffeacf"><path d="M0 0h17v6H0zM3 6H14L16 69H1ZM0 69h17v6H0Z"/><path d="M7 8v59m4-59v59"/></g>`)}${seq(4, (i) => `<rect x="${128 - i * 5}" y="${185 + i * 5}" width="${184 + i * 10}" height="5" fill="#ffeacf"/>`)}`}</svg>`
}
let h = 0,
  role = 0,
  page = 0,
  month = 1,
  who = -1,
  dept = -1,
  db,
  stages,
  people,
  plans,
  product,
  query = '',
  filter = -1
const monthFormat = new Intl.DateTimeFormat('en-IN', {
  month: 'short',
  year: 'numeric',
})
const currencyFormat = new Intl.NumberFormat('en-IN')
const roles = ['Employee', 'Team lead', 'Executive'],
  depts = ['North sales', 'South sales'],
  day = (d) =>
    new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16),
  now = () => day(new Date()),
  today = () => now().slice(0, 10),
  period = (m) => {
    let d = new Date()
    return new Date(d.getFullYear(), d.getMonth() - m, 1)
  },
  key = (m) => day(period(m)).slice(0, 7),
  mon = (m) => monthFormat.format(period(m)),
  money = (n) => '₹' + currencyFormat.format(n),
  short = (n) =>
    n >= 10000000
      ? '₹' + +(n / 10000000).toFixed(2) + 'Cr'
      : n >= 100000
        ? '₹' + +(n / 100000).toFixed(2) + 'L'
        : money(n),
  btn = (t, action, c = '') =>
    `<button type="button" class="${c}" onclick="${esc(action)}">${t}</button>`,
  opts = (a, v) =>
    a
      .map(
        (x, i) =>
          `<option value="${i}" ${i == v ? 'selected' : ''}>${esc(x)}</option>`,
      )
      .join(''),
  demo = '<span class="demo push">Interactive demo</span>'

// The first six employee IDs and their teams are stable across saved demos.
let profileId = 0
const teamOf = (i) => [0, 0, 0, 1, 1, 1, 0, 0, 1, 1][i]
const roster = () =>
  h
    ? [
        [
          'Asha Roy',
          'Sahil Rao',
          'Nina Shah',
          'Jay Bose',
          'Ravi Nair',
          'Anu Das',
          'Yash Mehta',
          'Meera Kapoor',
          'Divya Iyer',
          'Kiran Reddy',
        ],
        ['Rohan Sen', 'Lakshmi Nair'],
        ['Nisha Das', 'Vikram Rao'],
      ]
    : [
        [
          'Mira Shah',
          'Kabir Jain',
          'Aditi Roy',
          'Arun Das',
          'Leah Paul',
          'Isha Rao',
          'Neha Sethi',
          'Kunal Verma',
          'Tara Menon',
          'Dev Iyer',
        ],
        ['Arjun Rao', 'Priya Nair'],
        ['Ananya Roy', 'Rishabh Sen'],
      ]
// Stage IDs are persisted in leads and call history. Display order is independent.
const stageOrder = () =>
  h ? [7, 0, 1, 2, 3, 4, 5, 6] : [7, 0, 1, 2, 8, 3, 12, 5, 9, 4, 10, 11, 6]
const isWonStage = (s) => s === 6 || s === 11
const isOpenStage = (s) => s !== 7 && !isWonStage(s)
const closing = (l) => (h ? [4, 5] : [5, 9, 4, 10]).includes(l.stage)
const directoryName = () => (h ? 'Companies' : 'Colleges')
const stageMenu = (name, current, action = '', all = '') =>
  `<select name="${name}" aria-label="${name === 'stage' ? 'Stage' : name}" onchange="${esc(action)}">${all ? '<option value="-1">' + all + '</option>' : ''}${stageOrder()
    .map(
      (i) =>
        `<option value="${i}" ${current === i ? 'selected' : ''}>${stages[i]}</option>`,
    )
    .join('')}</select>`
const baseAttendance = [0, 0, 1, 2, 0, 3, 0, 1, 0, 0]
function seed(from = 0, list = [], logs = []) {
  const seedTime = now(),
    seedDay = seedTime.slice(0, 10)
  for (let i = from; i < people.length; i++) {
    const offset = list.length
    function add(s, m = 0, j = 0) {
      const n = list.length - offset
      const name =
        (h
          ? [
              'Orbitly',
              'Dune',
              'Trellis',
              'Atlas',
              'Copper',
              'Nexa',
              'Cirrus',
              'Fable',
              'Ripple',
              'Juniper',
              'Lumen',
              'Strata',
              'Opal',
              'Woven',
            ]
          : [
              'Saffron',
              'Lakeview',
              'Silver Oak',
              'Aravalli',
              'Horizon',
              'Cedar',
              'Meridian',
              'Lotus',
              'Riverdale',
              'Aspen',
              'Hillcrest',
              'Sunrise',
              'Pioneer',
              'Trinity',
            ])[n % 14] +
        ' ' +
        (h
          ? [
              'Labs',
              'Studio',
              'Cloud',
              'Digital',
              'Commerce',
              'Works',
              'Technologies',
              'Media',
              'Systems',
              'Ventures',
            ]
          : [
              'Institute',
              'College',
              'University',
              'Academy',
              'Polytechnic',
              'School of Design',
              'Business School',
              'Technical College',
              'Medical College',
              'College of Arts',
            ])[i] +
        (n >= 14
          ? ' ' + ['', 'East', 'West', 'South', 'North'][Math.floor(n / 14)]
          : '')
      let won =
        s === 6
          ? key(m) +
            '-' +
            String(
              1 +
                ((i * 11 + j * 7 + m * 13 + i * m * 3) %
                  (m ? 27 : new Date().getDate())),
            ).padStart(2, '0')
          : ''
      list.push({
        id: list.length,
        name,
        owner: s === 0 ? -1 : i,
        stage: s,
        area: h
          ? ['SaaS', 'Agency', 'D2C'][i % 3]
          : [
              'Delhi',
              'Jaipur',
              'Lucknow',
              'Chennai',
              'Kochi',
              'Mysuru',
              'Chandigarh',
              'Noida',
              'Hyderabad',
              'Coimbatore',
            ][i],
        extra: h
          ? ''
          : [
              'Delhi NCR',
              'Rajasthan',
              'Uttar Pradesh',
              'Tamil Nadu',
              'Kerala',
              'Karnataka',
              'Punjab',
              'Uttar Pradesh',
              'Telangana',
              'Tamil Nadu',
            ][i],
        plan: (n + i) % plans.length,
        contact: s
          ? ['Ajay', 'Leena', 'Vikram', 'Riya', 'Aruna', 'Karan'][n % 6] +
            ' ' +
            [
              'Rao',
              'Sen',
              'Shah',
              'Roy',
              'Das',
              'Jain',
              'Patel',
              'Kapoor',
              'Reddy',
              'Iyer',
            ][i]
          : '',
        phone: s ? '0000000000' : '',
        title: h ? 'Founder' : 'Placement head',
        verified: !!s,
        due:
          s > 0 && isOpenStage(s)
            ? day(
                new Date(
                  Date.now() +
                    ([-18, -1, 2, 4, 25, 47, 72, -48, 96, 120][j] + (i % 3)) *
                      3600000,
                ),
              )
            : '',
        won,
        partner: n % 4 ? 'Direct' : 'Referral',
        added: shift(won || today(), -18 - i - j),
      })
    }
    for (let j = 0; j < 11; j++)
      add(
        (h
          ? [1, 2, 3, 4, 5, 1, 2, 1, 3, 7, 0]
          : [1, 2, 3, 4, 5, 8, 9, 10, 1, 7, 0])[j],
        0,
        j,
      )
    // One assigned Start card per rep in addition to the shared pool.
    add(0)
    list.at(-1).owner = i
    for (let m = 0; m < 10; m++) {
      const wins =
        1 + ((i * 3 + m * 2 + Math.floor(m / 2)) % 4) + (m === 1 ? 1 : 0)
      for (let j = 0; j < wins; j++) {
        add(6, m, j)
        if (!h && !m && !j) list.at(-1).stage = 11
      }
    }
    for (let d = 0; d < 370; d++) {
      const count = d
        ? d % 7 === 6
          ? 0
          : 13 + ((i * 7 + d * 17) % 38)
        : [31, 45, 18, 39, 24, 48, 47, 36, 52, 29][i]
      const date = shift(seedDay, -d)
      for (let k = 0; k < count; k++) {
        let t = Math.floor(
          (d ? 540 : Math.min(540, new Date().getHours() * 30)) +
            ((d
              ? 480
              : minutes(seedTime.slice(11)) -
                Math.min(540, new Date().getHours() * 30)) *
              k) /
              count,
        )
        logs.push({
          id: offset + (k % (d > 8 ? 9 : 7)),
          rep: i,
          time: date + 'T' + hhmm(t),
          out: k % 19 === 0 ? 4 : k % 3 === 0 ? 0 : k % 7 === 0 ? 1 : 2,
          note: 'Sample outreach',
        })
      }
    }
  }
  extendHistory(list, from)
  return {
    list,
    logs,
    historyVersion: 1,
    extendedCalls: true,
    pipelineVersion: 2,
    rosterSize: people.length,
  }
}
function enter(r, id = 0, explicit = false) {
  stopSession()
  focusSet = null
  profileId = id
  role = r
  trendRange = 0
  directoryMode = 0
  teamMode = 0
  planFilter = -1
  boardMode = 0
  accountSort = 0
  month = r === 2 ? 1 : 0
  dept = who = -1
  people = roster()[0]
  plans = h ? [18000, 59988, 150000] : [99999, 179999, 249999, 450000]
  stages = h
    ? [
        'Start',
        'Passive scan run',
        'Score DM / email',
        'Follow-up',
        'Trial verified',
        'Proposal',
        'Closed won',
        'Not interested',
      ]
    : [
        'Start',
        'Follow-up call',
        'Email sent',
        'Demo scheduled',
        'Warm lead',
        'MOU sent',
        'Closed',
        'Not interested',
        'Confirm demo time',
        'MOU signed',
        'Pilot',
        'Paid',
        'Demo completed',
      ]
  const firstVisit = !memory[h]
  db = memory[h] || loadWorkspace()
  viewDay = today()
  miniMonth = viewDay.slice(0, 7)
  mode = role ? 'team' : 'week'
  resetFilters()
  if (role === 1) dept = profileId
  enterAttendance(explicit)
  if (firstVisit) save()
  navigate(r === 0 ? 4 : 0)
}
function navigate(i) {
  if (i === 4) {
    automaticTab = true
    queueTab = 0
  }
  logPage = 0
  callFilter = 0
  callQuery = ''
  page = i
  if (i === 8) fetchMonth(key(staffMonth))
  if (page === 5) planFilter = -1
  if (page === 1) boardMode = 0
  segmentFilter = ''
  subset = ''
  selectedLead = -1
  query = ''
  filter = -1
  draw()
  window.scrollTo(0, 0)
}
const inScope = (i) =>
    role === 0
      ? i === profileId
      : i >= 0 && (who < 0 || i === who) && (dept < 0 || teamOf(i) === dept),
  visible = () =>
    db.list.filter(
      (l) => inScope(l.owner) || (l.owner === -1 && who < 0 && dept < 0),
    ),
  sum = (ls) => ls.reduce((a, l) => a + dealPaise(l), 0) / 100,
  late = (l) => l.due && l.due < now() && active(l),
  avatar = (i) =>
    '<span class="avatar">' +
    people[i]
      .split(' ')
      .map((x) => x[0])
      .join('') +
    '</span>' +
    people[i],
  meter = (v, t) =>
    `<div class="track"><i style="width:${Math.min(100, (v / Math.max(1, t)) * 100)}%"></i></div>`,
  metric = (a, b, c) =>
    `<div class="box"><p>${a}</p><div class="num">${b}</div><small>${c}</small></div>`,
  table = (heads, rows) =>
    `<div class="scroll"><table><thead><tr>${heads
      .split('|')
      .map((x) => '<th>' + x + '</th>')
      .join(
        '',
      )}</tr></thead><tbody>${rows || '<tr><td colspan="9">No matching records</td></tr>'}</tbody></table></div>`,
  tr = (...cells) =>
    '<tr>' + cells.map((x) => '<td>' + x + '</td>').join('') + '</tr>',
  select = (title, items, v, action, all) =>
    `<select aria-label="${title}" onchange="${action}">${all ? '<option value="-1">' + all + '</option>' : ''}${opts(items, v)}</select>`
const dataKey = () => 'aiviCalendarV1-' + h
function loadWorkspace() {
  let data
  try {
    const raw =
      localStorage.getItem(dataKey()) || localStorage.getItem('aiviDemo5' + h)
    data = raw ? JSON.parse(raw) : seed()
    if (data.samples) {
      for (const [date, rows] of Object.entries(data.samples)) {
        for (let i = 0; i < rows.length; i += 4) {
          data.logs.push({
            id: rows[i],
            rep: rows[i + 1],
            time: date + 'T' + hhmm(rows[i + 2]),
            out: rows[i + 3],
            note: 'Sample outreach',
          })
        }
      }
      delete data.samples
    }
    if (data.compact) {
      data.logs = data.logs.map((a) =>
        Array.isArray(a)
          ? {
              id: a[0],
              rep: a[1],
              time:
                typeof a[2] === 'number'
                  ? new Date(a[2] * 60000).toISOString().slice(0, 16)
                  : a[2],
              out: a[3],
              note: 'Sample outreach',
            }
          : a,
      )
    }
  } catch {
    data = seed()
  }
  if (!data.historyVersion) {
    if (data.logs?.some((c) => c.note === 'Sample outreach'))
      extendHistory(data.list, 0, 6)
    data.historyVersion = 1
  }
  if ((data.rosterSize ?? 6) < people.length) {
    const first = data.rosterSize ?? 6
    seed(first, data.list, data.logs)
    if (data.events) seedMeetings(data.list, first, data.events)
    if (data.attendance)
      data.attendance.data = baseAttendance.map(
        (s, i) => data.attendance.data[i] ?? s,
      )
    data.rosterSize = people.length
  }
  if (!data.extendedCalls) {
    // Backfill only older sample dates from six- and ten-rep demo versions.
    const first = data.logs.reduce(
      (d, c) =>
        c.note === 'Sample outreach' && c.time.slice(0, 10) < d
          ? c.time.slice(0, 10)
          : d,
      today(),
    )
    if (
      first > shift(today(), -369) &&
      data.logs.some((c) => c.note === 'Sample outreach')
    ) {
      const ids = people.map((_, i) =>
        data.list.filter((l) => l.owner === i).slice(0, 9),
      )
      for (let d = 369; d >= 276; d--) {
        const date = shift(today(), -d)
        if (date >= first || d % 7 === 6) continue
        ids.forEach((ls, i) => {
          if (ls.length)
            for (let k = 0; k < 13 + ((i * 7 + d * 17) % 38); k++)
              data.logs.push({
                id: ls[k % ls.length].id,
                rep: i,
                time: date + 'T' + hhmm(540 + k * 9),
                out: k % 19 === 0 ? 4 : k % 3 === 0 ? 0 : 2,
                note: 'Sample outreach',
              })
        })
      }
    }
    data.extendedCalls = true
  }
  if (!data.pipelineVersion) {
    // Legacy Pilot live was already booked. Preserve its date without asserting payment.
    if (!h) for (const l of data.list) if (l.stage === 6) l.legacyPilot = true
    data.pipelineVersion = 2
  }
  delete data.dark
  if (!data.events) data.events = seedMeetings(data.list)
  return data
}
const memory = {}
function save() {
  memory[h] = db
  try {
    indexCalls()
    const compact = {
      ...db,
      logs: callIndex.entries,
      samples: callIndex.samples,
      compact: false,
    }
    localStorage.setItem(dataKey(), JSON.stringify(compact))
    return true
  } catch {
    return false
  }
}
function resetDemo() {
  if (
    !confirm(
      'Replace the local ' +
        product +
        ' records, calendar, attendance and draft payslips with new sample data?',
    )
  )
    return
  delete ledgerCache[h]
  try {
    localStorage.removeItem(ledgerKey())
  } catch {}
  focusSet = null
  db = seed()
  db.events = seedMeetings(db.list)
  enterAttendance()
  save()
  dept = who = -1
  viewDay = today()
  miniMonth = viewDay.slice(0, 7)
  resetFilters()
  if (role === 1) dept = profileId
  navigate(role ? 0 : 4)
}

function noteText(c) {
  if (!c) return 'No call logged'
  if (c.note !== 'Sample outreach') return c.note || outcomes()[c.out]
  if (c.out === 0) return 'No response. Try the alternate number.'
  if (c.out === 1) return 'Line busy. Follow up later.'
  if (c.out === 4) return 'Confirmed a walkthrough with the decision maker.'
  return (
    h
      ? [
          'Requested the agency pricing sheet.',
          'Discussed trial access with the founder.',
          'Send a launch report before the next review.',
        ]
      : [
          'Requested the pilot agreement for review.',
          'Follow up with the placement team.',
          'Share a sample assessment with the dean.',
        ]
  )[c.id % 3]
}
const displayPhone = (l) =>
  l.phone === '0000000000'
    ? '+91 98••• ••' + String(100 + l.id).slice(-3)
    : l.phone

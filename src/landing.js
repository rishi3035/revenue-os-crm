// Shared by the offline CRM and the sign-in service. All sample records stay on this page.
function renderLanding(
  root,
  { home, choose, login, request, web, demo, arrow, appearance },
) {
  document.title = 'AIVI CRM · Sales workspace'
  const mark =
    '<svg viewBox="0 0 32 30" width="32" height="30" aria-hidden="true"><path fill="currentColor" d="M0 27 12 3h7L7 27zM15 17l4-8 11 18h-8l-3-6-3 6h-6z"/></svg>'
  const brand = `<a class="aiviMark" href="${home}">${mark}AIVI</a>`
  const cta = `<a class="inside" href="${choose}">Get started</a>`
  const workspace = (name) =>
    web ? '?product=' + name + '#login' : '/login?product=' + name
  const stories = [
    [
      'Call logs',
      'Every conversation in context',
      'Log the outcome while the call is fresh. The next person who opens the lead can see what you discussed and when to call back.',
    ],
    [
      'Meetings',
      'From a call to a demo',
      'Pick a time on the team calendar, attach a Google Meet link and open it from the meeting.',
    ],
    [
      'CampusOS',
      'College partnerships',
      'Keep placement contacts, pilot decisions and signed agreements together for each campus.',
    ],
    [
      'Revenue',
      'Progress against targets',
      'Compare booked revenue with targets for each team or sales rep.',
    ],
    [
      'Follow-ups',
      'Calls due today',
      'Choose a callback date when a prospect asks for more time. Return to the lead with your last call notes.',
    ],
    [
      'HMW',
      'Startups and agencies',
      'Track HackMyWebsite customers from their first scan through a trial, proposal and sale.',
    ],
    [
      'Pipeline',
      'Every deal by stage',
      'Move leads between stages as the conversation progresses. Each product has its own sales process.',
    ],
  ]
  const photo = [1, 4, 5, 6, 0, 2, 3]
  const links = (items) =>
    items
      .map(([label, target]) =>
        target.startsWith('@')
          ? `<button data-jump="${target.slice(1)}">${label}</button>`
          : `<a href="${target}">${label}</a>`,
      )
      .join('')
  const platform = [
    ['Explore features', '@gallery'],
    ['Desktop & mobile', '@devices'],
    ['Team dashboards', '@teams'],
    ['Compare pipelines', '@workspaces'],
  ]
  const workspaces = [
    ['CampusOS', workspace('CampusOS')],
    ['HackMyWebsite', workspace('HMW')],
  ]
  const menu = (label, items) =>
    `<details><summary>${label}</summary><div>${links(items)}</div></details>`
  const deviceAction = demo
    ? '<a href="#demo-0">Try sample dashboard</a>'
    : `<a href="${login}">Sign in to AIVI</a>`
  root.innerHTML = `<div class="crmEntry front">
    <div class="entryHead">
      ${brand}
      <nav aria-label="Main">${menu('Platform', platform)}${menu('Workspaces', workspaces)}
        <button data-jump="workflow">How it works</button><button data-jump="devices">Live preview</button>
      </nav>
      <div class="headActions">${appearance}<a href="${login}">Sign in</a>${cta}
        <details class="compactNav"><summary aria-label="Menu"></summary><div>${links([...platform, ...workspaces, ['How it works', '@workflow'], ['Request access', request]])}</div></details>
      </div>
    </div>
    <div class="stage">
      <div class="opening">
        <h1>AIVI for sales teams</h1>
        <p>Track leads, schedule follow&#8209;ups and close deals in one CRM.</p>
      </div>
      <div class="gallery" id="gallery" role="region" aria-label="Explore AIVI CRM" aria-description="Scroll over a card or use the left and right arrows to browse." aria-roledescription="carousel">
        <svg width="0" height="0" aria-hidden="true"><defs>
          <clipPath id="wing" clipPathUnits="objectBoundingBox">
            <path d="M0 .145 Q0 .012 .127 .045 L.84 .17 Q1 .195 1 .295 L1 .705 Q1 .805 .84 .83 L.127 .955 Q0 .988 0 .855 Z"/>
          </clipPath>
        </defs></svg>
        <div class="rack">${stories
          .map(
            ([name, caption], i) =>
              `<button class="cover photo${photo[i]}" data-story="${i}" aria-label="${name}" data-slot="${((i + 3) % 7) - 3}">
            <span class="face"><b>${name}</b><span class="caption">${caption}</span><span class="openIcon">Open ${arrow}</span></span>
          </button>`,
          )
          .join('')}</div>
        <div class="scrollCue"><i></i>Scroll to browse</div>
        <span class="featureCount" aria-live="polite"></span>
        <div class="rackTools"><button aria-label="Previous feature">${arrow}</button><div class="indices">${stories
          .map(
            ([name], i) =>
              `<button data-index="${i}" aria-label="Show ${name}"></button>`,
          )
          .join(
            '',
          )}</div><button aria-label="Next feature">${arrow}</button></div>
      </div>
      <div class="connections" aria-label="Workspaces and integrations">
        <span><svg viewBox="0 0 24 24"><path d="m2 9 10-6 10 6zm2 11h16M6 11v6m4-6v6m4-6v6m4-6v6"/></svg>CampusOS</span>
        <span><svg viewBox="0 0 24 24"><path d="M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM8 12l3 3 5-6"/></svg>HackMyWebsite</span>
        <span><svg viewBox="0 0 24 24"><rect x="2" y="5" width="13" height="14" rx="3"/><path d="m15 10 7-4v12l-7-4z"/></svg>Google Meet</span>
        <span><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M7 2v5m10-5v5M3 10h18m-13 5h3m3 0h2"/></svg>Google Calendar</span>
      </div>
    </div>
    <section id="workflow" aria-labelledby="workflowTitle">
      <div class="sceneCopy">
        <div class="overline">How it works</div>
        <h2 id="workflowTitle">From the first call<br>to a booked demo.</h2>
        <div class="sceneSteps">${[
          [
            'Log the call',
            'Keep the contact, outcome and notes together. Anyone picking up the lead can see what the customer asked for.',
          ],
          [
            'Schedule a callback',
            'When a prospect says “next month”, choose Follow up later and set a date. The lead returns to your call queue when it’s due.',
          ],
          [
            'Book the demo',
            'Check the team calendar, invite the right people and add a Google Meet link to the event.',
          ],
        ]
          .map(
            (
              [title, body],
              i,
            ) => `<button data-step="${i}" aria-controls="walkthrough">
          <span>0${i + 1}</span><b>${title}</b><i aria-hidden="true"></i><span class="stepText">${body}</span></button>`,
          )
          .join('')}
        </div>
      </div>
      <div class="demoScene photo3">
        <div class="tourCard" id="walkthrough" aria-live="polite">
          <div class="tourIdentity">${mark} CampusOS <span>Sample lead</span></div>
          <div class="contactRow"><b>MK</b><div><h3>Meera Kapoor</h3><p>Placement head · Northstar College</p></div></div>
          <div class="stepPreview"></div>
          <div class="tourBottom"><strong></strong><button class="sceneNext"></button></div>
        </div>
      </div>
    </section>
    <section id="devices" aria-labelledby="devicesTitle">
      <div class="overline">Interactive preview</div>
      <h2 id="devicesTitle">One lead. Two screens.</h2>
      <p>Choose a lead to see its call history, deal stage and next activity across both views.</p>
      <div class="deviceActions">${deviceAction}<a href="${request}">Request access ${arrow}</a></div>
      ${crmDevices(mark)}
    </section>
    <section id="teams" aria-labelledby="teamTitle">
      <div class="teamCopy">
        <div class="overline">Team dashboards</div>
        <h2 id="teamTitle">A view for every role.</h2>
        <div class="roleChoice" aria-label="Preview a dashboard" role="group">
          ${['Employee', 'Team lead', 'Executive'].map((role, i) => `<button data-view="${i}" aria-controls="roleExample">${role}</button>`).join('')}
        </div>
        <p aria-live="polite"></p>
      </div>
      <div id="roleExample"></div>
    </section>
    <section id="workspaces" aria-labelledby="productsTitle">
      <div class="overline">Workspaces</div>
      <h2 id="productsTitle">Two products. Two sales pipelines.</h2>
      <div class="productPair">
        ${[
          [
            'CampusOS',
            'Colleges & universities',
            'Keep the placement team, demo notes and agreements on one college record. Track each pilot through to payment.',
            ['Demo', 'MOU', 'Pilot', 'Payment'],
          ],
          [
            'HackMyWebsite',
            'Startups & agencies',
            'Follow a business from its first website scan to a paid plan. See who received a score and which trials need a proposal.',
            ['Scan', 'Score', 'Trial', 'Proposal'],
          ],
        ]
          .map(
            (
              [name, market, body, stages],
              i,
            ) => `<a class="productTile photo${i ? 2 : 6}" href="${workspaces[i][1]}">
          <div class="tileArt"><span>${market}</span><b>${arrow}</b><h3>${name}</h3></div>
          <p>${body}</p><div class="milestones">${stages.map((stage) => `<span>${stage}</span>`).join(arrow)}</div>
        </a>`,
          )
          .join('')}
      </div>
    </section>
    <div class="landingFoot" role="contentinfo">
      <div class="footTop"><h2>Ready for your next call?</h2><div>${cta}<a href="${request}">Request access ${arrow}</a></div></div>
      <div class="footMap">
        <div>${brand}<p>Revenue OS for CampusOS and HackMyWebsite sales teams.</p></div>
        <div><b>Product</b>${links([
          ['Features', '@gallery'],
          ['How it works', '@workflow'],
          ['Live preview', '@devices'],
          ['Team dashboards', '@teams'],
        ])}</div>
        <div><b>Workspaces</b>${links(workspaces)}${links([['Compare pipelines', '@workspaces']])}</div>
        <div><b>Access</b>${links([
          ['Sign in', login],
          ['Request access', request],
        ])}${demo ? '<a href="#demo-0">Sample dashboard</a>' : ''}</div>
      </div>
      <div class="footBase"><span>© ${new Date().getFullYear()} AIVI</span><button data-jump="top">Back to top ↑</button></div>
    </div>
    <dialog class="storyDialog"><button aria-label="Close feature">×</button><div></div></dialog>
  </div>`
  const front = root.querySelector('.front')
  const menus = front.querySelectorAll('.entryHead details')
  front.addEventListener('click', (e) => {
    for (const d of menus)
      if (!d.querySelector('summary').contains(e.target)) d.open = false
  })
  front.onkeydown = (e) => {
    if (e.key === 'Escape')
      for (const d of menus)
        if (d.open) {
          d.open = false
          d.querySelector('summary').focus()
        }
  }
  const head = front.querySelector('.entryHead')
  const observer = new IntersectionObserver(([entry]) => {
    if (!front.isConnected) return observer.disconnect()
    head.classList.toggle('filled', !entry.isIntersecting)
  })
  observer.observe(front.querySelector('.opening'))
  const tour = front.querySelector('#workflow')
  const steps = [
    [
      'Call logged',
      'Follow up',
      `
      <div class="callLine">
        <svg viewBox="0 0 24 24" width="18" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m3 3 5-1 2 6-3 2q2 5 7 7l2-3 6 2-1 5C11 23 1 13 3 3Z"/></svg>
        Outgoing call <time>04:32</time></div>
      <small>Call notes</small><p>Placement week ends on 17 February. Call Meera the next day to arrange a faculty walkthrough.</p>`,
    ],
    [
      'Follow up later',
      'Book demo',
      `
      <div class="callLine">February <time>2:30 PM</time></div>
      <div class="dateRow">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => `<span>${day}<b>${i + 16}</b></span>`).join('')}</div>
      <p>Call Meera to confirm a time for the demo.</p>`,
    ],
    [
      'Demo scheduled',
      'See preview',
      `
      <div class="callLine">Faculty walkthrough <time>30 min</time></div>
      <small>Friday, 20 February</small>
      <div class="scheduled"><b>11:00 – 11:30 AM</b><span>Google Meet · Northstar College</span></div>`,
    ],
  ]
  const next = tour.querySelector('.sceneNext')
  const tabs = tour.querySelectorAll('[data-step]')
  const card = tour.querySelector('.tourCard')
  function step(n) {
    tabs.forEach((el, i) => el.setAttribute('aria-pressed', String(i === n)))
    const [status, label, preview] = steps[n]
    card.querySelector('strong').textContent = status
    card.querySelector('.stepPreview').innerHTML = '<div>' + preview + '</div>'
    next.innerHTML = label + arrow
    next.onclick = () =>
      n < steps.length - 1 ? step(n + 1) : jumpTo('devices')
  }
  tabs.forEach((el, i) => (el.onclick = () => step(i)))
  step(0)
  const jumpTo = (name) => {
    const target = front.querySelector(name === 'top' ? '.stage' : '#' + name)
    target.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
      block: name === 'gallery' ? 'center' : 'start',
    })
  }
  for (const btn of front.querySelectorAll('[data-jump]'))
    btn.onclick = () => jumpTo(btn.dataset.jump)
  setupGallery(front, stories, photo, cta)
  bindCrmDevices(front)
  bindTeamPreview(front.querySelector('#teams'))
}

function bindTeamPreview(section) {
  const views = [
    [
      'Start with the calls due today. Review the last note, log the outcome and see how many calls are left to reach your target.',
      'Daily calls',
      '31',
      '45 calls',
      'Next callback',
      'Northstar College · 2:30 PM',
    ],
    [
      'See how your team is progressing. Review overdue follow-ups, check demo bookings and spot leads that need an owner.',
      'Demos booked this week',
      '18',
      '24 demos',
      'Team follow-ups',
      '3 overdue · 9 due today',
    ],
    [
      'Compare booked revenue with monthly targets. Review pipeline performance by department and see where deals are stalling.',
      'Monthly revenue',
      '₹5.8L',
      '₹10L',
      'Closed won',
      '14 deals this month',
    ],
  ]
  const controls = section.querySelectorAll('[data-view]')
  function select(i) {
    controls.forEach((button, index) =>
      button.setAttribute('aria-pressed', String(i === index)),
    )
    const [copy, metric, value, target, label, detail] = views[i]
    section.querySelector('p').textContent = copy
    const percentage = [69, 75, 58][i]
    section.querySelector('#roleExample').innerHTML = `
      <div class="roleKpi"><div><small>${metric}</small><div>${value} <span>/ ${target}</span></div></div>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="${percentage} 100" transform="rotate(-90 50 50)"/>
          <text x="50" y="56" text-anchor="middle">${percentage}%</text>
        </svg>
      </div>
      <div class="roleTask"><small>${label}</small><b>${detail}</b></div>
      <div class="roleMeta">${controls[i].textContent} dashboard <span>Sample data</span></div>`
  }
  controls.forEach((el, i) => (el.onclick = () => select(i)))
  select(0)
}
function setupGallery(root, stories, photo, cta) {
  const rack = root.querySelector('.gallery')
  const cards = [...rack.querySelectorAll('.cover')]
  const dots = [...root.querySelectorAll('[data-index]')]
  const modal = root.querySelector('.storyDialog')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let focus = 0,
    origin = null,
    dragged = false
  function show(n) {
    focus = (n + cards.length) % cards.length
    rack.querySelector('.featureCount').textContent =
      String(focus + 1).padStart(2, '0') +
      ' / ' +
      String(cards.length).padStart(2, '0')
    cards.forEach((el, i) => {
      const slot = ((i - focus + 10) % 7) - 3
      // Recycle the far edge offscreen instead of dragging it through the centre.
      el.classList.toggle(
        'recycled',
        Math.abs(Number(el.dataset.slot) - slot) > 3,
      )
      el.dataset.slot = slot
      el.tabIndex = slot ? -1 : 0
      dots[i].setAttribute('aria-pressed', String(!slot))
    })
  }
  show(0)
  root
    .querySelectorAll('.rackTools>button')
    .forEach((el, i) => (el.onclick = () => show(focus + (i ? 1 : -1))))
  dots.forEach((el, i) => (el.onclick = () => show(i)))
  // Keep the entire momentum tail of a swipe on the same card. A quiet
  // interval, not the duration of the animation, ends a wheel gesture.
  const idleMs = 240
  let lastWheel = -Infinity
  let travel = 0
  let advanced = false
  root.querySelector('.stage').addEventListener(
    'wheel',
    (event) => {
      if (!event.cancelable || event.ctrlKey || event.metaKey || modal.open)
        return
      const lateral = Math.abs(event.deltaX) > Math.abs(event.deltaY)
      const horizontal = lateral || event.shiftKey
      const scale =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerWidth : 1
      const delta = (lateral ? event.deltaX : event.deltaY) * scale
      if (!delta) return
      const gap = event.timeStamp - lastWheel
      const direction = Math.sign(delta)
      // Allow an intentional change of direction without counting tiny rebounds.
      if (
        gap >= idleMs ||
        (gap >= 100 && direction * travel < 0 && Math.abs(delta) >= 28)
      ) {
        travel = 0
        advanced = false
      }
      if (!horizontal && !advanced) {
        if (!event.target.closest('.cover')) return
        const rect = cards[focus].getBoundingClientRect()
        if (rect.top < 70 || rect.bottom > innerHeight) return
        if (focus + direction < 0 || focus + direction >= cards.length) return
      }
      lastWheel = event.timeStamp
      event.preventDefault()
      if (advanced) return
      travel += delta
      if (Math.abs(travel) < 28) return
      advanced = true
      show(focus + Math.sign(travel))
    },
    { passive: false },
  )

  rack.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    show(focus + (e.key === 'ArrowLeft' ? -1 : 1))
    cards[focus].focus({ preventScroll: true })
  }
  rack.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    origin = e.clientX
    dragged = false
  }
  rack.onpointerup = (e) => {
    if (origin === null) return
    const dx = e.clientX - origin
    if (Math.abs(dx) > 34) {
      show(focus + (dx > 0 ? -1 : 1))
      dragged = true
    }
    origin = null
  }
  rack.onpointerleave = () => {
    origin = null
  }
  rack.onpointercancel = () => {
    origin = null
  }
  cards.forEach(
    (el, i) =>
      (el.onclick = (e) => {
        if (dragged && e.detail) return
        if (focus !== i) return show(i)
        const [category, caption, body] = stories[i]
        modal.setAttribute('aria-label', category)
        modal.querySelector('div').innerHTML =
          `<div class="storyPhoto photo${photo[i]}"></div><section><small>${category}</small><h2>${caption}</h2><p>${body}</p>${cta}</section>`
        modal.showModal()
      }),
  )
  modal.querySelector('button').onclick = () => modal.close()
  modal.onclick = (e) => {
    if (e.target === modal) modal.close()
  }
}

function crmDevices(mark) {
  return `<div class="deviceStage">
    <div class="desktopShell">
      <div class="screen">
        <div class="rail">
          <div class="lights"><i></i><i></i><i></i></div>
          <strong>${mark} AIVI CRM</strong>
          <span>CampusOS</span>
          <div class="railLabel">My leads</div>
          <div class="leadList"></div>
          <div class="rep"><b>RS</b> Riya Sharma</div>
        </div>
        <div class="deskView" aria-live="polite"></div>
        <div class="deskSide"></div>
      </div>
    </div>
    <div class="phoneShell">
      <div class="handset">
        <div class="statusBar">9:41 <span></span><svg viewBox="0 0 34 11" fill="currentColor"><path d="M0 7h2v3H0zm3-2h2v5H3zm3-2h2v7H6zm3-2h2v9H9zM15 2h16v8H15zm17 2h1v4h-1z"/></svg></div>
        <div class="phoneView"></div>
        <button class="nextRecord">Next lead &nbsp; →</button>
      </div>
    </div>
  </div>`
}

function bindCrmDevices(front) {
  const leads = [
    [
      'Northstar College',
      'Meera Kapoor',
      'MK',
      'Placement head',
      'Follow-up call',
      'Today, 2:30 PM',
      'Asked for a walkthrough of the placement dashboard with the faculty team.',
      'Confirm a time for the faculty demo.',
      'Yesterday, 4:15 PM',
    ],
    [
      'Oakridge Institute',
      'Aditya Verma',
      'AV',
      'Director',
      'Demo scheduled',
      'Tomorrow, 11 AM',
      'The director confirmed a demo for the placement team. They want to see student reports.',
      'Present the reporting dashboard.',
      'Today, 9:30 AM',
    ],
    [
      'Meridian University',
      'Sana Ali',
      'SA',
      'Campus coordinator',
      'MOU sent',
      'Fri, 10:15 AM',
      'Shared the revised agreement. The principal will review it with the department heads.',
      'Check in on the agreement.',
      'Today, 11:00 AM',
    ],
  ]
  const find = (name) => front.querySelector('.' + name)
  const list = find('leadList')
  list.innerHTML = leads
    .map(
      ([org, name, initials], i) =>
        `<button data-lead="${i}"><b>${initials}</b><span>${org}<small>${name}</small></span></button>`,
    )
    .join('')
  const buttons = list.querySelectorAll('button')
  function display(i) {
    const [org, name, initials, role, stage, time, note, task, last] = leads[i]
    buttons.forEach((el, k) => el.setAttribute('aria-pressed', String(k === i)))
    const contact = `<div class="person"><b>${initials}</b><div>${name}<small>${role}</small></div></div>`
    const item = `<div class="nextItem"><small>Next activity</small><strong>${time}</strong>${task}</div>`
    const status = `<span class="dealStatus">${stage}</span>`
    find('deskView').innerHTML = `
      <div class="deskTitle">Pipeline &nbsp; / &nbsp; <strong>${org}</strong></div>
      <div class="dealBody"><h3>${org}</h3>${contact}
      <div class="recordTabs">Activity <span>Notes</span><span>Meetings</span></div>
      <div class="recordEvent"><strong>Call logged</strong><small>${last}</small><p>${note}</p></div>
      <div class="recordEvent"><strong>Lead assigned</strong><p>Riya Sharma · CampusOS</p></div></div>`
    find('deskSide').innerHTML =
      `<div class="deskTitle"><strong>Lead details</strong></div>
      <div class="dealBody"><small>Stage</small>${status}<small>Owner</small><strong>Riya Sharma</strong>${item}</div>`
    find('phoneView').innerHTML =
      `<small>CampusOS &nbsp; / &nbsp; My leads</small>
      <h3>${org}</h3>${status}${contact}${item}<small>Last call</small><p>${note}</p>`
    find('nextRecord').onclick = () => display((i + 1) % leads.length)
  }
  buttons.forEach((el, i) => (el.onclick = () => display(i)))
  display(0)
}

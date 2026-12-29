// Shared presentation for employee sign-in, the demo and the optional email-link service.
const accessUI = (() => {
  const escape = (value) =>
    String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
  const arrow =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
  const logo =
    '<svg width="32" height="30" viewBox="0 0 32 30" aria-hidden="true"><path fill="currentColor" d="M0 27 12 3h7L7 27zM15 17l4-8 11 18h-8l-3-6-3 6h-6z"/></svg>Revenue<span>OS</span>'
  const emailField = (autocomplete = 'email') =>
    `<label>Email address<input type="email" name="email" required maxlength="254" autocomplete="${autocomplete}" placeholder="name@company.com"></label>`
  const password = `<div class="passwordField">
      <div><label for="crmPassword">Password</label><a href="#reset">Forgot password?</a></div>
      <div class="passwordInput"><input id="crmPassword" name="password" type="password" autocomplete="current-password" required placeholder="Enter your password">
      <button type="button" class="showPassword" aria-controls="crmPassword" aria-label="Show password">Show</button></div>
    </div>`
  const fullName =
    '<label>Full name<input name="name" required maxlength="100" autocomplete="name" placeholder="First and last name"></label>'
  const products = ['CampusOS', 'HMW']
  function entry(root, { page, mode = 'link', token, submit, theme = '' }) {
    const demo = mode === 'demo'
    const web = mode !== 'link'
    const savedDemo = demo && page === 'demo-login'
    const reset = web && page === 'reset'
    const credentials = web && page === 'login'
    const home = web ? './' : '/'
    const login = web ? '#login' : '/login'
    const request = web ? '#request' : '/request'
    const isRequest = page === 'request'
    const landing = page === 'home'
    const views = {
      home: ['Sales CRM'],
      login: [
        'Sign in',
        'Sign in',
        demo
          ? 'Sign-in preview. Use fictional details only. Never enter your real password.'
          : 'Enter your email and password to access your workspace.',
      ],
      'demo-login': [
        'Open a demo account',
        'Open demo',
        'Use a fictional account created in this browser. No password is needed for the demo.',
      ],
      request: [
        'Request access',
        'Submit request',
        'Your administrator will review your request and assign your role.',
      ],
      reset: [
        'Reset password',
        'Send reset link',
        demo
          ? 'Preview only. Password reset emails are disabled.'
          : 'Enter your account email to receive a password reset link.',
      ],
      link: [
        'Sign in',
        'Email sign-in link',
        'We’ll email you a secure, single-use link.',
      ],
      verify: ['Sign in', 'Continue', 'Confirm your single-use sign-in link.'],
    }
    const view = token ? 'verify' : !web && page === 'login' ? 'link' : page
    const [title, label, description] = views[view]
    document.title = title + ' · Revenue OS'
    const links = (primary, secondary) =>
      `<a class="entryAction" href="${primary}">Sign in ${arrow}</a><a class="entryLink" href="${secondary}">Request access</a>`
    const choices = products
      .map(
        (name, index) =>
          `<a class="productLink ${demo ? 'choice' : ''}" href="${demo ? '#demo-' + index : web ? '?product=' + name + '#login' : '/login?product=' + name}">
        <span class="productArt">${art(index)}</span><span><b>${name}</b>
        <small>${index ? 'Startups & agencies' : 'Colleges & universities'}</small></span>${arrow}</a>`,
      )
      .join('')
    const copy = isRequest
      ? ['Join your', 'team.']
      : reset
        ? ['Recover', 'access.']
        : ['Welcome', 'back.']
    const sculpture = `<div class="sculpt"><canvas aria-hidden="true"></canvas><button class="spinSwitch" type="button" aria-label="Pause animation" title="Pause animation">Ⅱ</button></div>`
    const intro = `<section class="entryIntro"><div class="entryKicker">AIVI Sales CRM</div>
      <h1>${landing ? 'Revenue' : copy[0]}<br><em>${landing ? 'in motion.' : copy[1]}</em></h1>
      ${
        landing
          ? `<p>Move leads forward, schedule demos and track every deal across CampusOS and HMW.</p>
      <div class="entryLinks">${links(login, request)}</div>`
          : sculpture
      }</section>`
    const picker = `<section class="entryPanel spaces" id="spaces"><div class="entryKicker">Workspaces</div><h2>${demo ? 'Explore the demo' : 'Choose your workspace'}</h2>
      <div class="spaceGrid">${choices}</div>${demo ? '<a class="adminDemo" href="#admin">Open admin demo ' + arrow + '</a>' : ''}
      </section>`
    const steps = [
      [
        'Pipeline',
        'Know the next move.',
        'Open a lead to see its history, change its stage or set a follow-up.',
        'CampusOS',
        'Follow-up call',
        'Email sent',
        'Demo scheduled',
      ],
      [
        'Meetings',
        'Turn a call into a demo.',
        'Log the conversation, find a free slot and share the Meet invitation from the booking.',
        'Calendar',
        '10:00   Discovery call',
        '11:30   Product demo',
        '14:00   Pilot review',
      ],
      [
        'Overview',
        'See what closed.',
        'Compare booked revenue with monthly targets. Drill into results by department or employee.',
        'Monthly target',
        '₹12L booked',
        '₹15L target',
        '80% reached',
      ],
    ]
    const tour = `<section class="flight" id="workflow"><div class="entryKicker">Workflow</div>${steps.map(([tag, title, desc, caption, ...rows], i) => `<article class="moment"><div><small>0${i + 1} &nbsp; / &nbsp; ${tag}</small><h2>${title}</h2><p>${desc}</p></div><div class="miniScene"><span>${caption} · Example</span>${rows.map((r, j) => `<div style="--j:${j}"><i></i>${r}</div>`).join('')}</div></article>`).join('')}</section>`
    const product = new URLSearchParams(location.search).get('product')
    const workspace = `<label>Workspace<select name="workspace"><option value="0">CampusOS</option><option value="1" ${product === 'HMW' ? 'selected' : ''}>HMW</option></select></label>`
    const fields = token
      ? ''
      : [
          isRequest ? fullName : '',
          credentials ? emailField('username') + password : emailField(),
          credentials || savedDemo ? workspace : '',
        ].join('')
    const form = `<section class="entryPanel"><h2>${title}</h2><p>${description}</p>
      <form method="post">${fields}
      <div role="alert"></div>
      <button class="entryAction" type="submit">${label} ${arrow}</button></form>
      <div class="entrySwitch">${isRequest || token || reset || savedDemo ? '<a href="' + login + '">Back to sign in</a>' : 'Need an account? <a href="' + request + '">Request access</a>'}</div>
      ${demo && credentials ? '<a class="adminDemo" href="#demo-login">Open a demo account ' + arrow + '</a>' : ''}
      </section>`
    root.innerHTML = `<div class="crmEntry ${landing ? 'front' : 'gateway'}">
      <div class="entryHead"><a href="${home}" class="entryLogo">${logo}</a>
      ${landing ? `<nav><button data-scroll="workflow">Workflow</button><button data-scroll="spaces">Workspaces</button></nav><a class="navLogin" href="${login}">Sign in ${arrow}</a>` : '<a class="homeLink" href="' + home + '">Home</a>'}${theme}</div>
      <div class="entryMain">${intro}${landing ? sculpture : form}</div>
      ${landing ? `<div class="scrollBar"><button data-scroll="workflow">${arrow} Scroll to explore</button><span>CampusOS &nbsp; / &nbsp; HMW</span></div>${tour}${picker}<div class="closeout"><h2>Ready to get started?</h2><div class="entryLinks">${links(login, request)}</div></div>` : ''}
      <div class="entryFoot"><span>${demo ? 'Browser demo · Use fictional details only. No emails are sent.' : 'Private workspace · Access by invitation'}</span>
      ${demo && isRequest ? '<a href="#admin">Review demo requests</a>' : ''}</div></div>`
    animateEntry(root.querySelector('.crmEntry'))
    const target = root.querySelector('form')
    if (!target) return
    const secret = target.elements.password
    const toggle = target.querySelector('.showPassword')
    function reveal(visible) {
      secret.type = visible ? 'text' : 'password'
      toggle.textContent = visible ? 'Hide' : 'Show'
      toggle.setAttribute('aria-label', toggle.textContent + ' password')
    }
    if (toggle) toggle.onclick = () => reveal(secret.type === 'password')
    const alert = target.querySelector('[role=alert]')
    const save = target.querySelector('[type=submit]')
    target.oninput = () => {
      alert.textContent = ''
    }
    target.onsubmit = async (event) => {
      event.preventDefault()
      if (save.disabled) return
      save.disabled = true
      target.setAttribute('aria-busy', 'true')
      alert.textContent = ''
      const data = Object.fromEntries(new FormData(target))
      if (secret) {
        reveal(false)
        secret.value = ''
      }
      try {
        await submit(data)
        if (!target.isConnected || token || credentials || savedDemo) return
        const message = isRequest
          ? demo
            ? 'Saved in this browser. Open the admin demo to review the request.'
            : 'Your administrator will review your request.'
          : reset
            ? 'If an account exists, you’ll receive a password reset email.'
            : 'If your account is active, a link is on its way. It expires in 15 minutes.'
        const panel = root.querySelector('.entryPanel')
        panel.innerHTML = `<div role="status"><h2>${isRequest ? 'Request submitted' : 'Check your inbox'}</h2><p>${message}</p></div>
        <a class="entryAction" href="${demo && isRequest ? '#admin' : login}">${demo && isRequest ? 'Review requests' : 'Back to sign in'} ${arrow}</a>`
      } catch (error) {
        alert.textContent = error.message
      } finally {
        save.disabled = false
        target.removeAttribute('aria-busy')
      }
    }
  }

  function accountForm(actor, users, request, teams) {
    const roles = accountPolicy.rolesFor(actor)
    const fixed = actor.role === 'Team lead'
    const options = (list) =>
      list.map((v) => '<option>' + escape(v) + '</option>').join('')
    const teamField = fixed
      ? `<input name="team" readonly value="${escape(actor.team)}">`
      : teams
        ? '<select name="team">' + options(teams) + '</select>'
        : '<input name="team" placeholder="Choose or enter a team" maxlength="100" list="teams"><datalist id="teams">' +
          options([...new Set(users.map((u) => u.team).filter(Boolean))]) +
          '</datalist>'
    const details = request
      ? `<label>Full name<input name="name" value="${escape(request.name)}" required maxlength="100"></label>
        <label>Email address<input name="email" readonly value="${escape(request.email)}"></label>`
      : fullName + emailField()
    return `<div class="accountFields">${details}
      <label>Role<select name="role">${options(roles)}</select></label>
      <label>${fixed ? 'Your team' : 'Team'}${teamField}</label>
      <small class="permissionHint"></small></div>`
  }
  function bindRole(form) {
    const { role, team } = form.elements
    const descriptions = {
      Employee: 'Access assigned leads and callbacks.',
      'Team lead': 'Manage employees and leads within this team.',
      Executive:
        'Manage sales across teams and create team lead and employee accounts.',
      Admin: 'Full access to sales, user administration and access requests.',
    }
    const sync = () => {
      const needed = ['Employee', 'Team lead'].includes(role.value)
      team.required = needed
      team.disabled = !needed
      team.parentElement.hidden = !needed
      form.querySelector('.permissionHint').textContent =
        descriptions[role.value]
    }
    role.onchange = sync
    sync()
  }
  function directory(actor, users, demo = false) {
    const rows = users.filter((u) => accountPolicy.manages(actor, u))
    const pending = rows.filter((u) => u.state === 'pending')
    const accounts = rows.filter((u) => u.state !== 'pending')
    const row = (u) => {
      const action = (key, label) =>
        accountPolicy.allows(actor, key, u)
          ? `<button type="button" data-account="${key}" data-id="${u.id}">${label}</button>`
          : ''
      return `<div class="accountRow"><div><b>${escape(u.name)}</b> <small>${escape(u.email)}</small>
        <div>${[u.role, u.team, u.state].filter(Boolean).map(escape).join(' · ')}</div></div>
        <div class="accountActions">${action('approve', 'Review request')}
        ${action('email', demo ? 'Draft email' : 'Send email')}${demo ? '' : action('invite', 'Resend invite')}
        ${action('suspend', 'Suspend')}${action('restore', 'Restore')}
        ${action('delete', u.state === 'pending' ? 'Decline' : 'Delete')}</div></div>`
    }
    const scope =
      actor.role === 'Admin'
        ? 'All roles'
        : actor.role === 'Executive'
          ? 'Team leads and employees'
          : 'Employees · ' + escape(actor.team)
    return `<section class="accountList">
      ${
        actor.role === 'Admin'
          ? '<h2>Access requests · ' +
            pending.length +
            '</h2>' +
            (pending.map(row).join('') || '<p>No pending requests.</p>')
          : ''
      }
      <h2>Accounts · ${accounts.length}</h2><p>${scope}${demo ? ' · Browser demo. Use fictional accounts only.' : ''}</p>
      ${accounts.map(row).join('') || '<p>Create an account to get started.</p>'}</section>`
  }
  return { entry, accountForm, bindRole, directory }
})()

// A trefoil swept with circular copper ribs, projected from 3D into the canvas.
function animateEntry(host) {
  const canvas = host.querySelector('canvas'),
    ctx = canvas.getContext('2d')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const control = host.querySelector('.spinSwitch')
  const abort = new AbortController(),
    options = { signal: abort.signal, passive: true }
  let paused = reduce.matches,
    phase = 0,
    last = 0,
    frame = 0,
    x = 0,
    y = 0,
    px = 0,
    py = 0,
    scroll = 0,
    travel = 0
  const moments = [...host.querySelectorAll('.moment,.spaces,.closeout')]
  const { cos, sin, hypot, PI } = Math
  function render() {
    const w = canvas.clientWidth
    if (!w || !ctx) return
    const size = Math.round(w * Math.min(devicePixelRatio, 1.8))
    if (canvas.width !== size) canvas.width = canvas.height = size
    ctx.setTransform(size / 8, 0, 0, size / 8, size / 2, size / 2)
    ctx.clearRect(-4, -4, 8, 8)
    const a = 0.34 + sin(phase) * 0.32 + py * 0.38 + travel * 0.92,
      b = -0.25 + cos(phase * 0.88) * 0.22 + px * 0.43,
      c = 0.43 + phase * 0.28 + travel * 1.4
    const points = []
    for (let k = 0; k < 308; k++) {
      const t = (2 * PI * k) / 308
      const u = sin(t) + 2 * sin(t * 2),
        v = cos(t) - 2 * cos(t * 2),
        z = -1.13 * sin(3 * t)
      const Y = v * cos(a) - z * sin(a),
        Z = v * sin(a) + z * cos(a)
      const X = u * cos(b) + Z * sin(b)
      points.push([
        X * cos(c) - Y * sin(c),
        X * sin(c) + Y * cos(c),
        Z * cos(b) - u * sin(b),
      ])
    }
    const disks = points
      .map(([x, y, z], i) => {
        const n = points[(i + 1) % 308],
          p = points[(i + 307) % 308]
        const dx = n[0] - p[0],
          dy = n[1] - p[1],
          dz = n[2] - p[2]
        const angle = Math.atan2(dy, dx)
        const scale = 13 / (13 - z)
        return {
          x: x * scale,
          y: y * scale,
          z,
          angle,
          r: 0.81 * scale,
          tilt: Math.abs(dz) / hypot(dx, dy, dz),
        }
      })
      .sort((a, b) => a.z - b.z)
    for (const { x, y, z, angle, r, tilt } of disks) {
      const light = Math.min(1, 0.57 + 0.19 * z + 0.14 * cos(angle * 2 + phase))
      ctx.beginPath()
      ctx.ellipse(x, y, r * (tilt + 0.046), r, angle, 0, 2 * PI)
      const f = angle + PI / 2
      const grad = ctx.createLinearGradient(
        x - cos(f) * r,
        y - sin(f) * r,
        x + cos(f) * r,
        y + sin(f) * r,
      )
      grad.addColorStop(0, '#ffb674')
      grad.addColorStop(0.065, '#a1441b')
      grad.addColorStop(0.31, '#3c130e')
      grad.addColorStop(0.65, '#160c10')
      grad.addColorStop(0.88, '#6d2613')
      grad.addColorStop(1, '#ff9953')
      ctx.fillStyle = grad
      ctx.fill()
      ctx.strokeStyle = `rgba(255,${Math.floor(106 + 94 * light)},${Math.floor(48 + 93 * light)},${0.19 + 0.8 * light})`
      ctx.lineWidth = 0.0135
      ctx.stroke()
    }
  }
  function play(now) {
    frame = 0
    if (!host.isConnected || document.hidden) return
    if (!paused) {
      if (last && now - last < 32) {
        frame = requestAnimationFrame(play)
        return
      }
      travel = scroll
      phase += Math.min(50, now - last) * 0.00054
      px += (x - px) * 0.08
      py += (y - py) * 0.08
    }
    last = now
    render()
    if (!paused && scroll < 1) frame = requestAnimationFrame(play)
  }
  function refresh() {
    scroll = Math.min(1, Math.max(0, window.scrollY / innerHeight))
    for (const el of moments)
      el.classList.toggle(
        'arrive',
        reduce.matches || el.getBoundingClientRect().top < innerHeight * 0.94,
      )
    if (!frame) frame = requestAnimationFrame(play)
  }
  function label() {
    control.textContent = paused ? '▶︎' : 'Ⅱ'
    control.title = paused ? 'Play animation' : 'Pause animation'
    control.setAttribute('aria-label', control.title)
  }
  control.onclick = () => {
    paused = !paused
    label()
    refresh()
  }
  for (const btn of host.querySelectorAll('[data-scroll]'))
    btn.onclick = () =>
      host
        .querySelector('#' + btn.dataset.scroll)
        .scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth' })
  window.addEventListener(
    'pointermove',
    (e) => {
      x = e.clientX / innerWidth - 0.5
      y = e.clientY / innerHeight - 0.5
    },
    options,
  )
  for (const name of ['scroll', 'resize', 'pageshow'])
    window.addEventListener(name, refresh, options)
  document.addEventListener('visibilitychange', refresh, options)
  reduce.addEventListener(
    'change',
    () => {
      paused = reduce.matches
      label()
      refresh()
    },
    options,
  )
  const cleanup = new MutationObserver(() => {
    if (!host.isConnected) {
      cleanup.disconnect()
      abort.abort()
      cancelAnimationFrame(frame)
    }
  })
  cleanup.observe(host.parentNode, { childList: true })
  label()
  refresh()
}

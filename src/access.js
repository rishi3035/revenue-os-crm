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
  function entry(root, { page, mode = 'link', token, submit }) {
    const demo = mode === 'demo'
    const web = mode !== 'link'
    const savedDemo = demo && page === 'demo-login'
    const reset = web && page === 'reset'
    const credentials = web && page === 'login'
    const home = web ? './' : '/'
    const params = new URLSearchParams(location.search)
    const product = products.find((name) => name === params.get('product'))
    const suffix = product ? '?product=' + product : ''
    const choose = web ? '#products' : '/?choose=1'
    const picking =
      page === 'products' || (page === 'home' && params.has('choose'))
    const login = web ? '#login' : '/login' + suffix
    const request = web ? '#request' : '/request' + suffix
    const isRequest = page === 'request'
    const landing = page === 'home' && !picking
    const demoEntry = demo && credentials && product
    const views = {
      home: ['Revenue OS'],
      products: ['Choose a product'],
      login: [
        'Sign in',
        'Sign in',
        demoEntry
          ? 'Use an approved demo email from this browser, or explore with sample data.'
          : demo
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
    const view = picking
      ? 'products'
      : token
        ? 'verify'
        : !web && page === 'login'
          ? 'link'
          : page
    const [title, label, description] = views[view]
    document.title = [title, product, 'AIVI'].filter(Boolean).join(' · ')
    const cta = `<a class="inside" href="${choose}">Come Inside ${arrow}</a>`
    const head = `<div class="entryHead"><a href="${home}" class="entryLogo">${logo}</a>
      ${landing ? `<nav><button data-jump="gallery">Platform</button><a href="${choose}">Products</a><button data-jump="workflow">How it works</button></nav>${cta}` : `<a class="backLink" href="${picking ? home : choose}">${arrow} ${picking ? 'Home' : 'Change product'}</a>`}</div>`
    const stories = [
      [
        'Pipeline',
        'Know where every deal stands',
        'Drag a lead to its next stage, from the first follow-up to a signed agreement.',
      ],
      [
        'Meetings',
        'Book the next conversation',
        'Check your team’s calendar, schedule a demo and open the Meet link from the event.',
      ],
      [
        'CampusOS',
        'Follow every college partnership',
        'Keep placement contacts, demo dates, MOUs and pilot decisions with each college.',
      ],
      [
        'Revenue',
        'See what the team closed',
        'Compare booked revenue with targets by employee, team or department.',
      ],
      [
        'Follow-ups',
        'Start with the calls due today',
        'Review overdue callbacks and open the last conversation before you dial.',
      ],
      [
        'Call logs',
        'Keep the details of each call',
        'Record the response, update the lead’s status and set the next callback in one place.',
      ],
      [
        'HMW',
        'Manage business accounts',
        'Follow startup and agency leads from the first conversation through to a paid deal.',
      ],
    ]
    const photo = [3, 4, 5, 6, 0, 1, 2]
    if (landing) {
      root.innerHTML = `<div class="crmEntry front"><div class="stage">
      ${head}
      <div class="opening"><h1>Sales in motion</h1><p>One CRM for CampusOS and HMW. Track leads, book demos and see what turns a conversation into revenue.</p></div>
      <div class="gallery" id="gallery" role="region" aria-label="Explore Revenue OS" aria-roledescription="carousel">
      <div class="rack">${stories
        .map(
          (
            [name, caption],
            i,
          ) => `<button class="cover photo${photo[i]}" data-story="${i}" aria-label="${name}" data-slot="${((i + 3) % 7) - 3}">
      <span class="face"><b>${name}</b><span class="caption">${caption}</span><span class="openIcon">${arrow}</span></span></button>`,
        )
        .join('')}</div></div>
      <div class="rackTools"><button aria-label="Previous feature">${arrow}</button><div class="indices">${stories.map(([name], i) => `<button data-index="${i}" aria-label="Show ${name}"></button>`).join('')}</div><button aria-label="Next feature">${arrow}</button></div>
      <div class="stageEnd"><span>AIVI Intelligence</span><button data-jump="workflow">Scroll to explore ${arrow}</button></div>
      </div>
      <section id="workflow"><div><small>How it works</small><h2>From first call<br>to closed deal</h2>${cta}</div><div>${[4, 5, 1, 0, 3].map((n, i) => `<article><small>0${i + 1} / ${stories[n][0]}</small><h3>${stories[n][1]}</h3><p>${stories[n][2]}</p></article>`).join('')}</div></section>
      <div class="endLine"><a href="${home}" class="entryLogo">${logo}</a>${cta}</div>
      <dialog class="storyDialog"><button aria-label="Close feature">×</button><div></div></dialog></div>`
      setupGallery(root, stories, photo, cta)
      return
    }
    const foot = `<div class="entryFoot"><span>${demo ? 'Browser demo · Use fictional details only. No emails are sent.' : 'Private workspace · Access by invitation'}</span>
    ${demo ? '<a href="#admin">' + (isRequest ? 'Review demo requests' : 'Open admin demo') + '</a>' : ''}</div>`
    if (picking) {
      root.innerHTML = `<div class="crmEntry products">${head}<div class="productMain"><h1>Choose a product</h1>
      <p>Select your workspace to sign in or request access.</p><div class="options">${products.map((name, i) => `<a class="productLink photo${i ? 2 : 5}" href="${web ? '?product=' + name + '#login' : '/login?product=' + name}"><b>${name}</b><span>${i ? 'Startups & agencies' : 'Colleges & universities'}</span><span class="openIcon">${arrow}</span></a>`).join('')}</div></div>${foot}</div>`
      return
    }
    const workspace = product
      ? `<input type="hidden" name="workspace" value="${products.indexOf(product)}">`
      : `<label>Workspace<select name="workspace"><option value="0">CampusOS</option><option value="1">HMW</option></select></label>`
    const fields = token
      ? ''
      : [
          isRequest ? fullName : '',
          credentials && !demoEntry
            ? emailField('username') + password
            : emailField(),
          credentials || savedDemo || isRequest ? workspace : '',
        ].join('')
    const sample = demoEntry
      ? `<a class="sample" href="#demo-${products.indexOf(product)}">Explore sample dashboard ${arrow}</a>`
      : ''
    const tabs =
      !token && !reset && !savedDemo
        ? `<div class="accessTabs"><a href="${login}" aria-current="${!isRequest}">Sign in</a><a href="${request}" aria-current="${isRequest}">Request access</a></div>`
        : ''
    root.innerHTML = `<div class="crmEntry gateway">${head}<div class="gate">
      <div class="gateArt photo${product === 'HMW' ? 2 : product ? 5 : 3}"><span>AIVI Intelligence</span><h1>${product || 'Revenue OS'}</h1></div>
      <section class="entryPanel"><strong>${product || 'Revenue OS'}</strong>${tabs}
      <h2>${title}</h2><p>${description}</p>
      <form method="post">${fields}<div role="alert"></div>
      <button class="entryAction" type="submit">${label} ${arrow}</button></form>
      ${!tabs || isRequest ? `<div class="entrySwitch"><a href="${login}">Back to sign in</a></div>` : ''}
      ${sample}${demo && credentials && !demoEntry ? '<a class="adminDemo" href="#demo-login">Open a demo account ' + arrow + '</a>' : ''}</section></div>${foot}</div>`
    const selector = root.querySelector('select[name=workspace]')
    if (selector && web)
      selector.onchange = () =>
        history.replaceState(
          null,
          '',
          '?product=' + products[selector.value] + location.hash,
        )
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
        <div>${[u.role, u.team, u.state === 'pending' ? u.product : '', u.state].filter(Boolean).map(escape).join(' · ')}</div></div>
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
    cards.forEach((el, i) => {
      const slot = ((i - focus + 10) % 7) - 3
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
  rack.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    show(focus + (e.key === 'ArrowLeft' ? -1 : 1))
    cards[focus].focus({ preventScroll: true })
  }
  rack.onpointerdown = (e) => {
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
  for (const btn of root.querySelectorAll('[data-jump]'))
    btn.onclick = () =>
      root
        .querySelector('#' + btn.dataset.jump)
        .scrollIntoView({
          behavior: reduced.matches ? 'instant' : 'smooth',
          block: btn.dataset.jump === 'gallery' ? 'center' : 'start',
        })
}

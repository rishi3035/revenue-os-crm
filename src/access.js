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
    const intro = `<section class="entryIntro"><div class="entryKicker">AIVI &nbsp; / &nbsp; Sales CRM</div>
      <h1>Your sales<br><em>workspace.</em></h1>
      <p>Manage leads, schedule callbacks and track revenue across CampusOS and HMW.</p>
      ${landing ? '<div class="entryLinks">' + links(login, request) + '</div>' : ''}</section>`
    const picker = `<section class="entryPanel"><h2>${demo ? 'Explore the demo' : 'Choose your workspace'}</h2>
      ${choices}${demo ? '<a class="adminDemo" href="#admin">Open admin demo ' + arrow + '</a>' : ''}
      </section>`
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
    root.innerHTML = `<div class="crmEntry">
      <div class="entryHead"><a href="${home}" class="entryLogo">${logo}</a>
      ${landing ? '' : '<a class="homeLink" href="' + home + '">Home</a>'}${theme}</div>
      <div class="entryMain">${intro}${landing ? picker : form}</div>
      <div class="entryFoot"><span>${demo ? 'Browser demo · Use fictional details only. No emails are sent.' : 'Private workspace · Access by invitation'}</span>
      ${demo && isRequest ? '<a href="#admin">Review demo requests</a>' : ''}</div></div>`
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

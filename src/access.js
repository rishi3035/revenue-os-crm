// Shared presentation for the private service and the offline demo.
// The demo passes a local adapter. Only the private host issues sessions.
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
  const email =
    '<label>Work email<input type="email" name="email" required maxlength="254" autocomplete="email" placeholder="name@company.com"></label>'
  const fullName =
    '<label>Full name<input name="name" required maxlength="100" autocomplete="name" placeholder="First and last name"></label>'
  const products = ['CampusOS', 'HMW']
  function entry(root, { page, demo = false, token, submit, theme = '' }) {
    const home = demo ? './' : '/'
    const login = demo ? '#login' : '/login'
    const request = demo ? '#request' : '/request'
    const isRequest = page === 'request'
    const landing = page === 'home'
    const title = landing
      ? 'Sales CRM'
      : isRequest
        ? 'Request access'
        : 'Sign in'
    document.title = title + ' · Revenue OS'
    const links = (primary, secondary) =>
      `<a class="entryAction" href="${primary}">Sign in ${arrow}</a><a class="entryLink" href="${secondary}">Request access</a>`
    const choices = products
      .map(
        (name, index) =>
          `<a class="productLink ${demo ? 'choice' : ''}" href="${demo ? '#demo-' + index : '/login?product=' + name}">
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
    const description = token
      ? 'Confirm your single-use sign-in link.'
      : isRequest
        ? 'Your administrator will review your request and assign your role.'
        : demo
          ? 'Use an active demo account created in this browser.'
          : 'We’ll email you a secure, single-use link.'
    const form = `<section class="entryPanel"><h2>${title}</h2><p>${description}</p>
      <form>${token ? '' : (isRequest ? fullName : '') + email}
      ${demo && !isRequest ? '<label>Workspace<select name="workspace"><option value="0">CampusOS</option><option value="1">HMW</option></select></label>' : ''}
      <div role="alert"></div>
      <button class="entryAction" type="submit">${token ? 'Continue' : isRequest ? 'Submit request' : demo ? 'Sign in' : 'Email sign-in link'} ${arrow}</button></form>
      <div class="entrySwitch">${isRequest || token ? '<a href="' + login + '">Back to sign in</a>' : 'Need an account? <a href="' + request + '">Request access</a>'}</div>
      </section>`
    root.innerHTML = `<div class="crmEntry">
      <div class="entryHead"><a href="${home}" class="entryLogo">${logo}</a>
      ${landing ? '' : '<a class="homeLink" href="' + home + '">Home</a>'}${theme}</div>
      <div class="entryMain">${intro}${landing ? picker : form}</div>
      <div class="entryFoot"><span>${demo ? 'Browser demo · Use fictional details only. No emails are sent.' : 'Private workspace · Access by invitation'}</span>
      ${demo && !landing ? '<a href="#admin">Review demo requests</a>' : ''}</div></div>`
    const target = root.querySelector('form')
    if (!target) return
    target.onsubmit = async (event) => {
      event.preventDefault()
      const save = target.querySelector('button')
      save.disabled = true
      try {
        await submit(Object.fromEntries(new FormData(target)))
        if (token || (demo && !isRequest)) return
        const message = isRequest
          ? demo
            ? 'Saved in this browser. Open the admin demo to review the request.'
            : 'If approved, you’ll receive an invitation by email.'
          : 'If your account is active, a link is on its way. It expires in 15 minutes.'
        const panel = root.querySelector('.entryPanel')
        panel.innerHTML = `<div role="status"><h2>${isRequest ? 'Request submitted' : 'Check your inbox'}</h2><p>${message}</p></div>
        <a class="entryAction" href="${demo ? '#admin' : login}">${demo ? 'Review requests' : 'Back to sign in'} ${arrow}</a>`
      } catch (error) {
        target.querySelector('[role=alert]').textContent = error.message
      } finally {
        save.disabled = false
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
        <label>Work email<input name="email" readonly value="${escape(request.email)}"></label>`
      : fullName + email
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

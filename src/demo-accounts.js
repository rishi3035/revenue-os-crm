// Fictional accounts live beside the offline sample roster. This adapter is
// never served by the private service and never creates a server session.
const demoAccountKey = 'revenueDemoAccounts-v1'
let demoAccount = null
let demoStaff = []
let extraReps = []
const viewerRole = () => demoAccount?.role || roles[role]
const demoActor = () =>
  demoAccount || {
    id: -1,
    role: roles[role],
    team: role === 1 ? depts[profileId] : '',
  }
function demoUsers() {
  try {
    return JSON.parse(localStorage.getItem(demoAccountKey) || '[]')
  } catch {
    return []
  }
}
// Do not recycle IDs. Sales and attendance records can outlive a deleted user.
function refreshDemoStaff() {
  demoStaff = demoUsers()
    .filter((u) => u.staff != null)
    .sort((a, b) => a.staff - b.staff)
  extraReps = demoStaff.filter((u) => u.role === 'Employee')
  people = demoReps()
}
const demoReps = () => [...roster()[0], ...extraReps.map((u) => u.name)]
function storeDemoUsers(users) {
  try {
    localStorage.setItem(demoAccountKey, JSON.stringify(users))
  } catch {
    throw Error('Browser storage is unavailable. Changes could not be saved.')
  }
  refreshDemoStaff()
}
function demoName(name) {
  const value = name.trim()
  if (!/^[\p{L}\p{M}\d .'’-]{1,100}$/u.test(value) || !value)
    throw Error(
      'Enter a name using letters, spaces, digits, apostrophes or hyphens.',
    )
  return value
}
function showEntry() {
  const page = location.hash.slice(1)
  if (!crmAuth.connected && (page === 'admin' || /^demo-[01]$/.test(page))) {
    history.replaceState(null, '', location.pathname + location.search)
    if (page !== 'admin') return login(Number(page.at(-1)))
    login(0)
    demoAccount = { id: 0, role: 'Admin', name: 'Demo administrator' }
    enter(2)
    showAccounts()
    return
  }
  const request = page === 'request'
  const demoLogin =
    !crmAuth.connected &&
    (page === 'demo-login' ||
      (page === 'login' &&
        ['HMW', 'CampusOS'].includes(
          new URLSearchParams(location.search).get('product'),
        )))
  accessUI.entry($('root'), {
    page:
      request ||
      page === 'products' ||
      page === 'login' ||
      page === 'reset' ||
      demoLogin
        ? page
        : 'home',
    mode: crmAuth.connected ? 'firebase' : 'demo',
    submit(data) {
      if (crmAuth.connected || (!request && !demoLogin))
        return crmAuth.submit(page, data)
      const email = data.email.trim().toLowerCase()
      const users = demoUsers()
      const found = users.find((u) => u.email === email)
      if (request) {
        if (found)
          throw Error(
            'This demo email already has an account or pending request.',
          )
        users.push({
          id: Date.now(),
          name: demoName(data.name),
          product: data.workspace === '1' ? 'HMW' : 'CampusOS',
          email,
          state: 'pending',
        })
        storeDemoUsers(users)
        return
      }
      if (found?.state !== 'active')
        throw Error(
          'No active demo account for this email. Request access or check with the demo admin.',
        )
      const workspace = Number(data.workspace)
      history.replaceState(null, '', location.pathname + location.search)
      login(workspace)
      demoAccount = found
      refreshDemoStaff()
      const level = found.role === 'Admin' ? 2 : roles.indexOf(found.role)
      const index =
        level === 0
          ? 10 + extraReps.findIndex((u) => u.id === found.id)
          : level === 1
            ? depts.indexOf(found.team)
            : 0
      enter(level, index)
    },
  })
}
window.addEventListener('hashchange', () => {
  if (
    [
      '',
      '#products',
      '#login',
      '#reset',
      '#demo-login',
      '#request',
      '#admin',
      '#demo-0',
      '#demo-1',
    ].includes(location.hash)
  ) {
    $('modal').close()
    login()
  }
})
window.addEventListener('storage', (event) => {
  if (event.key !== demoAccountKey || !db) return
  if (
    demoAccount?.id &&
    !demoUsers().some((u) => u.id === demoAccount.id && u.state === 'active')
  ) {
    $('modal').close()
    login()
    return
  }
  refreshDemoStaff()
  if (page === 9 && teamMode === 2) draw()
})
function createAccountButton() {
  return role && accountPolicy.rolesFor(demoActor()).length
    ? action(
        'user-plus',
        'Create account',
        'demoAccountForm()',
        'primary accountCreate',
      )
    : ''
}
function showAccounts() {
  if (!role || !db) return
  teamMode = 2
  $('modal').close()
  navigate(9)
}
function demoDirectory() {
  return (
    '<div class="box">' +
    accessUI.directory(demoActor(), demoUsers(), true) +
    '</div>'
  )
}
function demoAccountForm(request) {
  const actor = demoActor()
  if (!db || !role || !accountPolicy.rolesFor(actor).length) return
  if (request && !accountPolicy.allows(actor, 'approve', request)) return
  openForm(
    request ? 'Approve account request' : 'Create account',
    '<p>Use fictional details only. Select Open a demo account on the sign-in page to try this account.</p>' +
      accessUI.accountForm(actor, demoUsers(), request, depts),
    (data) => {
      const users = demoUsers()
      const email = data.email.trim().toLowerCase()
      const user = users.find((u) => u.email === email)
      if (
        request &&
        (user?.id !== request.id ||
          !accountPolicy.allows(actor, 'approve', user))
      )
        return error('This request is no longer pending.')
      if (!request && user)
        return error(
          'This demo email already has an account or pending request.',
        )
      if (!accountPolicy.canCreate(actor, data.role, data.team))
        return error('Choose a permitted role and team.')
      const staff = ['Employee', 'Team lead'].includes(data.role)
      if (staff && !depts.includes(data.team)) return error('Select a team.')
      try {
        const entry = {
          id: request?.id || Date.now(),
          name: demoName(data.name),
          product: request?.product || product,
          email,
          team: staff ? data.team : '',
          role: data.role,
          state: 'active',
          staff: staff
            ? 12 + users.filter((u) => u.staff != null).length
            : null,
        }
        if (user) Object.assign(user, entry)
        else users.push(entry)
        storeDemoUsers(users)
        showAccounts()
        toast(
          'Account created. Sign in with the approved email in this browser.',
        )
      } catch (e) {
        error(e.message)
      }
    },
    request ? 'Approve account' : 'Create account',
  )
  accessUI.bindRole($('editor'))
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-account]')
  if (!button || !db || !role) return
  const users = demoUsers()
  const user = users.find((u) => u.id === Number(button.dataset.id))
  const op = button.dataset.account
  if (!accountPolicy.allows(demoActor(), op, user)) return
  if (op === 'approve') return demoAccountForm(user)
  if (op === 'email') {
    location.href =
      'mailto:' + encodeURIComponent(user.email).replace('%40', '@')
    return
  }
  if (!confirm(button.textContent + ' · ' + user.email + '?')) return
  if (op === 'delete') {
    if (user.staff == null) users.splice(users.indexOf(user), 1)
    else
      Object.assign(user, {
        name: 'Deleted account',
        email: '',
        state: 'deleted',
      })
  } else user.state = op === 'restore' ? 'active' : 'suspended'
  try {
    storeDemoUsers(users)
    draw()
    toast('Demo account updated')
  } catch (e) {
    toast(e.message)
  }
})

// Public web entry. Set window.revenueAuth before boot in a connected build.
// See FIREBASE.md for the Firebase SDK adapter and session contract.
const crmAuth = (() => {
  const provider = window.revenueAuth
  const connected = provider !== undefined
  const errors = {
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/invalid-credential': 'Check your email and password and try again.',
    'auth/invalid-login-credentials':
      'Check your email and password and try again.',
    'auth/user-not-found': 'Check your email and password and try again.',
    'auth/wrong-password': 'Check your email and password and try again.',
    'auth/user-disabled': 'Access is unavailable. Contact your administrator.',
    'auth/too-many-requests': 'Too many attempts. Please try again later.',
    'auth/network-request-failed': 'Check your connection and try again.',
  }
  async function submit(page, data) {
    if (!connected)
      throw Error(
        page === 'reset'
          ? 'Password reset is unavailable in this preview. No email was sent.'
          : 'Employee sign-in is not connected yet. Use a demo account to explore the CRM.',
      )
    const email = data.email.trim()
    try {
      if (page === 'reset') return await provider.resetPassword({ email })
      if (page === 'request')
        return await provider.requestAccess({
          email,
          name: data.name.trim(),
          product: data.workspace === '1' ? 'HMW' : 'CampusOS',
        })
      const product = data.workspace === '1' ? 'HMW' : 'CampusOS'
      // Only a successful backend session may open the protected workspace.
      const session = await provider.signIn({
        email,
        password: data.password,
        product,
      })
      if (session?.authenticated !== true) throw Error()
      location.replace('/workspace?product=' + product)
    } catch (error) {
      if (page === 'reset' && error?.code === 'auth/user-not-found') return
      throw Error(
        errors[error?.code] ||
          'Unable to complete this request. Try again or contact your administrator.',
      )
    }
  }
  return { connected, submit }
})()

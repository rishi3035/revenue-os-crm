"""Check the public preview and the frontend provider contract without a live account."""
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

url = os.environ.get('CRM_URL', 'http://127.0.0.1:4173/').rstrip('/') + '/'
email = 'test@example.org'
placeholder = ' fake password for test only '

with sync_playwright() as runner:
    browser = runner.chromium.launch(
        executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'),
        args=['--no-sandbox', '--disable-gpu'])
    page = browser.new_page(viewport={'width': 360, 'height': 810}, reduced_motion='reduce')
    page.set_default_timeout(15000)
    errors = []
    sent = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda req: sent.append(req.url))

    def click(name):
        page.get_by_text(name, exact=True).first.click()

    def submit():
        page.locator('form [type=submit]').click()

    def fill_login():
        page.locator('[name=email]').fill(email)
        page.locator('[name=password]').fill(placeholder)

    page.goto(url + '#login')
    field = page.locator('[name=password]')
    assert field.get_attribute('type') == 'password'
    assert field.get_attribute('autocomplete') == 'current-password'
    assert page.locator('[name=email]').get_attribute('autocomplete') == 'username'
    assert page.evaluate('document.body.scrollWidth <= innerWidth')
    assert page.locator('[name=workspace]').evaluate('el => el.offsetHeight >= 44')
    assert not page.evaluate("document.querySelector('form').checkValidity()")
    sent.clear()
    fill_login()
    click('Show')
    assert field.get_attribute('type') == 'text'
    click('Hide')
    assert field.get_attribute('type') == 'password'
    submit()
    page.get_by_text('Employee sign-in is not connected', exact=False).wait_for()
    assert field.input_value() == ''
    assert placeholder not in page.evaluate("JSON.stringify([localStorage, sessionStorage])")
    click('Forgot password?')
    page.get_by_role('heading', name='Reset password', exact=True).wait_for()
    assert not field.count()
    page.locator('[name=email]').fill(email)
    submit()
    page.get_by_text('No email was sent.', exact=False).wait_for()
    assert not sent, sent

    page.goto(url+'#demo-login')
    click('Forgot password?')
    page.get_by_role('heading', name='Reset password', exact=True).wait_for()

    # In connected mode the provider must explicitly finish authentication.
    page.add_init_script("""
        window.revenueAuth = {
          async signIn(input) {
            window.received = input
            if (!window.accept) throw { code: 'auth/invalid-credential', message: input.password }
            return {authenticated: window.accept === 'yes'}
          },
          async resetPassword(input) {
            window.resetInput = input
            throw {code:'auth/user-not-found'}
          },
          async requestAccess(input) {window.requestInput = input}
        }
    """)
    page.set_viewport_size({'width': 1366, 'height': 840})
    page.goto(url + 'Dashboard.html')
    assert not page.locator('.topbar, .adminDemo, .choice').count()
    for route in ['#admin', '#demo-0', '#demo-login']:
        page.goto(url + route)
        page.wait_for_url('**/' + route)
        page.get_by_role('heading',name='AIVI for sales teams').wait_for()
        assert not page.locator('.topbar, .adminDemo, .choice, .roster').count()
    page.goto(url + '?product=HMW#login')
    assert page.locator('[name=workspace]').input_value() == '1'
    assert 'demo' not in page.locator('body').inner_text().lower()
    click('Forgot password?')
    page.get_by_role('heading', name='Reset password', exact=True).wait_for()
    page.locator('[name=email]').fill(email)
    submit()
    page.get_by_text('Check your inbox').wait_for()
    assert page.evaluate('window.resetInput') == {'email': email}
    click('Back to sign in')
    field.wait_for()
    click('Request access')
    page.locator('[name=name]').fill('Test Employee')
    page.locator('[name=email]').fill(email)
    submit()
    page.get_by_text('Request submitted').wait_for()
    assert page.evaluate('window.requestInput') == {'email': email, 'name': 'Test Employee', 'product':'HMW'}
    assert page.evaluate('localStorage.getItem("revenueDemoAccounts-v1")') is None
    click('Back to sign in')
    field.wait_for()
    fill_login()
    submit()
    page.get_by_text('Check your email and password', exact=False).wait_for()
    assert field.input_value() == ''
    assert placeholder not in page.locator('body').inner_text()
    assert page.evaluate('window.received') == {'email': email, 'password': placeholder, 'product': 'HMW'}
    page.evaluate("window.accept='pending'")
    fill_login()
    submit()
    page.get_by_text('Unable to complete this request.', exact=False).wait_for()
    assert urlparse(page.url).fragment == 'login'
    page.route('**/workspace?product=HMW', lambda route: route.fulfill(
        content_type='text/html', body='Session established'))
    page.evaluate("window.accept='yes'")
    fill_login()
    submit()
    page.get_by_text('Session established').wait_for()
    assert urlparse(page.url).query == 'product=HMW'
    assert not errors, errors
    print('Preview isolation, sign-in, reset, request access and protected workspace handoff passed.')
    browser.close()

"""Exercise the actual static entry points and a private service with fake delivery."""
import os
from pathlib import Path
import subprocess
import tempfile
from playwright.sync_api import sync_playwright
from google_meet import mock_google

root = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as temp, sync_playwright() as p:
    # The test mailer writes links inside this temporary folder only.
    service = subprocess.Popen(['node', '-e', """
        const {createService} = require('./server/private.cjs')
        const fs = require('node:fs')
        const port = Number(process.env.TEST_PORT || 4389)
        const origin = 'http://127.0.0.1:' + port
        const mail = async (to, subject, body) =>
          fs.writeFileSync(process.env.OUTBOX + '/' + to, body)
        createService({filename:':memory:',origin,mail,admin:'admin@example.org',googleClientID:'test.apps.googleusercontent.com'})
          .listen(port,'127.0.0.1',()=>console.log(origin))
    """], cwd=root, env=dict(os.environ, OUTBOX=temp), stdout=subprocess.PIPE, text=True)
    try:
        host = service.stdout.readline().strip()
        assert host
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
            args=['--no-sandbox','--disable-gpu'])
        errors = []
        def page(width=1340):
            tab = browser.new_page(viewport={'width':width,'height':835}, reduced_motion='reduce')
            tab.on('pageerror',lambda e:errors.append(str(e)))
            tab.set_default_timeout(16000)
            return tab

        def click(tab, name):
            tab.get_by_text(name,exact=True).first.click()

        def details(tab, name, email):
            tab.locator('input[name=name]').fill(name)
            tab.locator('input[name=email]').fill(email)

        def link(tab, email):
            body = (Path(temp)/email).read_text()
            tab.goto(body.splitlines()[2])
            click(tab,'Continue')
            tab.wait_for_url('**/workspace*')
            tab.locator('.board').wait_for()

        def test_create(tab, name, email, roles, role, team, private=True):
            click(tab,'Create account')
            editor = tab.locator('dialog[open]')
            assert editor.locator('[name=role] option').all_text_contents() == roles
            details(editor,name,email)
            editor.locator('[name=role]').select_option(role)
            field = editor.locator('[name=team]')
            if len(roles) == 1:
                assert field.input_value() == team and field.get_attribute('readonly') is not None
            elif team and private:
                field.fill(team)
            elif team:
                field.select_option(team)
            else:
                assert not field.is_visible()
            editor.get_by_role('button',name='Save and send invitation' if private else 'Create account',exact=True).click()
            editor.wait_for(state='hidden')

        admin_roles = ['Employee','Team lead','Executive','Admin']
        exec_roles = admin_roles[:2]
        lead_roles = admin_roles[:1]
        a = page()
        a.goto(host)
        click(a,'Get started')
        click(a,'CampusOS')
        click(a,'Request access')
        details(a,'An Executive','exec@example.org')
        click(a,'Submit request')
        a.get_by_text('Request submitted').wait_for()
        click(a,'Back to sign in')
        click(a,'Forgot password?')
        a.get_by_text('This workspace uses email links.',exact=False).wait_for()
        a.locator('[name=email]').fill('admin@example.org')
        click(a,'Email sign-in link')
        a.get_by_text('Check your inbox').wait_for()
        link(a,'admin@example.org')
        click(a,'Accounts')
        click(a,'Review request')
        assert a.locator('[name=role] option').all_text_contents() == admin_roles
        a.locator('[name=role]').select_option('Executive')
        click(a,'Save and send invitation')
        a.locator('dialog').wait_for(state='hidden')

        ex = page()
        link(ex,'exec@example.org')
        test_create(ex,'A Manager','lead@example.org',exec_roles,'Team lead','North')
        lead = page(375)
        link(lead,'lead@example.org')
        test_create(lead,'A Rep','rep@example.org',lead_roles,'Employee','North')
        click(lead,'Accounts')
        lead.locator('.accountRow').wait_for()
        assert lead.locator('[data-account=delete]').count() == 0
        assert lead.evaluate('document.body.scrollWidth <= innerWidth')
        emp = page()
        link(emp,'rep@example.org')
        assert not emp.get_by_text('Create account').count()
        emp.goto(host+'/users')
        emp.wait_for_url('**/workspace*')
        emp.locator('.board').wait_for()
        click(emp,'+ New lead')
        emp.locator('[name=name]').fill('College')
        emp.locator('[name=phone]').fill('1234567890')
        click(emp,'Save lead')
        emp.locator('[data-lead]').first.drag_to(emp.locator('[data-stage="13"]'))
        click(emp,'In 2 months')
        emp.locator('[name=note]').fill('After the semester')
        click(emp,'Save lead')
        emp.locator('[data-stage="13"] [data-lead]').wait_for()
        click(emp,'Refresh')
        emp.get_by_text('After the semester').wait_for()
        account,calendar,writes = mock_google(emp)
        with emp.expect_response('https://accounts.google.com/gsi/client') as script:
            click(emp,'Meetings')
        script.value.finished()
        click(emp,'Connect Google Calendar')
        emp.get_by_text('Google Calendar · personal@example.org',exact=True).wait_for()
        assert 'rep@example.org' in emp.locator('main').inner_text()
        click(emp,'Pipeline')
        emp.locator('.board').wait_for()
        click(emp,'Meetings')
        emp.get_by_text('Google Calendar · personal@example.org',exact=True).wait_for()
        click(emp,'New demo')
        emp.locator('[name=deal]').select_option(index=1)
        emp.locator('[name=guests]').fill('guest@example.org')
        emp.locator('[name=date]').fill('2036-03-04')
        emp.locator('[name=start]').fill('10:00')
        emp.locator('[name=end]').fill('11:00')
        click(emp,'Create Meet & invite')
        emp.get_by_text('Join Meet',exact=True).wait_for()
        assert len(calendar) == 1 and len(writes) == 1
        emp.once('dialog',lambda d:d.accept())
        click(emp,'Cancel on Google')
        emp.get_by_text('No upcoming bookings.').wait_for()
        assert len(calendar) == 0
        click(emp,'Pipeline')
        emp.locator('.board').wait_for()
        lead.on('dialog',lambda d:d.accept())
        click(lead,'Suspend')
        lead.get_by_text('Restore',exact=True).wait_for()
        click(emp,'Refresh')
        emp.wait_for_url('**/login')
        click(lead,'Restore')
        lead.get_by_text('Suspend',exact=True).wait_for()
        click(lead,'Sign out')
        lead.wait_for_url('**/login')

        demo = os.environ.get('CRM_URL','http://127.0.0.1:4173/').rstrip('/') + '/'
        d = page(390)
        d.goto(demo)
        click(d,'Get started')
        click(d,'HMW')
        click(d,'Request access')
        details(d,'A Request','test@example.org')
        click(d,'Submit request')
        click(d,'Review requests')
        click(d,'Review request')
        click(d,'Approve account')
        d.get_by_text('test@example.org').wait_for()
        assert d.evaluate('document.body.scrollWidth <= innerWidth')
        d.goto(demo+'Dashboard.html')
        test_create(d,'North Lead','leader@example.org',exec_roles,'Team lead','North sales',False)
        d.get_by_text('leader@example.org').wait_for()
        d.goto(demo+'#login')
        click(d,'Open a demo account')
        d.get_by_role('button',name='Open demo',exact=True).wait_for()
        d.locator('[name=email]').fill('leader@example.org')
        d.get_by_role('button',name='Open demo').click()
        test_create(d,'North Employee','employee@example.org',lead_roles,'Employee','North sales',False)
        d.get_by_text('employee@example.org').wait_for()
        assert not d.get_by_text('leader@example.org').count()
        d.get_by_role('button',name='Workspace and profile').click()
        click(d,'Sign out')
        click(d,'Get started')
        click(d,'CampusOS')
        d.get_by_role('button',name='Sign in',exact=True).wait_for()
        d.locator('[name=email]').fill('employee@example.org')
        d.get_by_role('button',name='Sign in').click()
        d.locator('.topbar').wait_for()
        click(d,'Overview')
        assert d.evaluate("profileName()==='North Employee' && role===0 && names().length===1")
        assert not d.get_by_text('Create account').count()
        click(d,'Attendance')
        assert d.evaluate("staffNames()[staffKey()]==='North Employee'")
        assert not errors,errors
        print('Private and demo request, review, sign-in, role permissions, callbacks and suspension passed.')
    finally:
        service.terminate()
        service.wait(timeout=10)

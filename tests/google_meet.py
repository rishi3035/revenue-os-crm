"""No real Google identity, event or invitation is used by this test."""
import os
import json
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright


def mock_google(tab):
    account = ['personal@example.org']
    calendar = {}
    writes = []

    def api(route):
        req = route.request
        parts = urlparse(req.url)
        headers = {'Access-Control-Allow-Origin': '*',
                   'Access-Control-Allow-Headers': 'authorization, content-type, if-match',
                   'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS'}
        if req.method == 'OPTIONS':
            return route.fulfill(status=204, headers=headers)
        assert req.headers.get('authorization') == 'Bearer mock-access-token'
        if parts.path.endswith('/userinfo'):
            return route.fulfill(json={'email':account[0], 'email_verified':True}, headers=headers)
        path = '/calendar/v3/calendars/primary/events'
        key = parts.path.removeprefix(path).strip('/')
        if req.method == 'GET':
            if key not in calendar:
                return route.fulfill(status=404, headers=headers)
            return route.fulfill(json=calendar[key], headers=headers)
        assert parse_qs(parts.query)['sendUpdates'] == ['all']
        if key:
            assert req.headers.get('if-match') == calendar[key]['etag']
        if req.method == 'DELETE':
            del calendar[key]
            writes.append(('DELETE', key))
            return route.fulfill(status=204, headers=headers)
        data = req.post_data_json
        assert parse_qs(parts.query)['conferenceDataVersion'] == ['1']
        writes.append((req.method, data))
        if req.method == 'POST':
            assert data['id'] not in calendar
            key = data['id']
            calendar[key] = {'organizer':{'self':True},'etag':'"v1"'}
            if 'conferenceData' in data:
                calendar[key]['hangoutLink'] = 'https://meet.google.com/abc-defg-hij'
        calendar[key].update(data)
        return route.fulfill(json=calendar[key], headers=headers)

    tab.route('https://www.googleapis.com/**', api)
    tab.route('https://accounts.google.com/**', lambda route: route.fulfill(
        content_type='application/javascript',
        body="""window.google = {accounts:{oauth2:{
        initTokenClient:options=>({requestAccessToken:()=>options.callback({
            access_token:'mock-access-token',scope:options.scope, expires_in:3600})}),
        revoke:(token,callback)=>callback()
        }}}"""))
    return account, calendar, writes


def test():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
                            args=['--no-sandbox','--disable-gpu'])
        t = b.new_page(reduced_motion='reduce',timezone_id='Asia/Kolkata',
                       viewport={'width':390,'height':844})
        t.set_default_timeout(10000)
        errors = []
        t.on('pageerror',lambda e:errors.append(str(e)))
        t.on('dialog',lambda d:d.accept())
        t.add_init_script("""Object.defineProperty(navigator,'clipboard',{
            value:{writeText: async text => {window.copied = text}}})""")
        account,calendar,writes = mock_google(t)
        t.goto(os.environ.get('CRM_URL','http://127.0.0.1:4173/'))
        t.evaluate("login(0);enter(0);navigate(3);goDay('2035-01-01')")
        def hit(label):
            t.get_by_role('button',name=label,exact=True).first.click()

        def fill(key,value):
            t.locator('#editor [name='+key+']').fill(value)

        hit('New demo')
        lead = t.evaluate("db.list.find(l=>l.owner===0 && l.verified).id")
        t.select_option('[name=lead]',str(lead))
        fill('guests','invalid')
        hit('Save booking')
        assert 'valid guest' in t.locator('#err').inner_text()
        fill('guests','tpo@example.org, TPO@example.org; dean@example.org')
        fill('agenda','Public details & questions')
        fill('notes','CONFIDENTIAL')
        fill('start','10:00')
        fill('end','11:00')
        hit('Save booking')
        assert not t.get_by_role('link',name='Open Google Calendar').count()
        assert not t.get_by_text('Block time',exact=True).count()
        assert t.evaluate('db.events.at(-1).guests') == ['tpo@example.org','dean@example.org']
        hit('Copy invitation')
        invitation = t.evaluate("window.copied")
        assert 'Public details & questions' in invitation
        assert 'CONFIDENTIAL' not in invitation and '@example.org' not in invitation
        assert 'authuser=' not in invitation
        assert not writes
        t.keyboard.press('Escape')
        t.evaluate("googleCalendar.configure('test.apps.googleusercontent.com')")
        t.wait_for_function('!!window.google')
        hit('New demo')
        t.select_option('[name=lead]',str(lead))
        college = t.evaluate('id=>db.list[id].name', lead)
        fill('title','Demo for campus')
        fill('start','12:00')
        fill('guests','first@example.org')
        fill('agenda','A public topic')
        fill('notes','Private feedback')
        assert not t.locator('#editor [name=url]').count()
        hit('Connect Google Calendar')
        t.wait_for_function("googleCalendar.current()==='personal@example.org'")
        assert t.locator('[name=title]').input_value() == 'Demo for campus'
        hit('Create Meet & invite')
        t.locator('.invitePreview').wait_for()
        assert 'abc-defg-hij' in t.locator('.invitePreview').inner_text()
        assert len(writes)==1 and writes[0][0]=='POST'
        assert writes[0][1]['transparency']=='opaque'
        hit('Copy invitation')
        shared = t.evaluate('window.copied')
        assert 'https://meet.google.com/abc-defg-hij' in shared
        assert 'first@example.org' not in shared and 'Private feedback' not in shared
        mail = urlparse(t.get_by_role('link',name='Share by email').get_attribute('href'))
        whatsapp = urlparse(t.get_by_role('link',name='Share on WhatsApp').get_attribute('href'))
        assert mail.scheme == 'mailto' and not mail.path
        title = 'AIVI CampusOS Demo: ' + college
        assert shared.startswith(title + '\n\nHello,')
        assert 'placement team' in shared and shared.endswith('Team AIVI')
        assert parse_qs(mail.query) == {'subject':[title], 'body':[shared.split('\n\n',1)[1]]}
        assert whatsapp.hostname == 'wa.me' and parse_qs(whatsapp.query) == {'text':[shared]}
        assert t.evaluate('document.body.scrollWidth<=innerWidth && modal.scrollWidth<=modal.clientWidth+1')
        assert 'Private feedback' not in json.dumps(writes)
        assert writes[0][1]['attendees']==[{'email':'first@example.org'}]
        assert t.evaluate('googleCalendar.sync(db.events.at(-1))') == 'https://meet.google.com/abc-defg-hij'
        assert len(writes) == 1, 'Replaying the same revision must not send another invitation'
        hit('Edit')
        fill('guests','second@example.org')
        hit('Save & notify guests')
        t.locator('.invitePreview').wait_for()
        assert len(calendar)==1 and writes[-1][0]=='PATCH'
        assert writes[-1][1]['attendees']==[{'email':'second@example.org'}]
        assert t.evaluate("""async () => {
            try { await googleCalendar.sync({...db.events.at(-1),revision:1},true) }
            catch (e) { return e.message.includes('newer booking') }
        }""")
        assert len(writes) == 2, 'A stale tab cannot cancel a newer booking'
        assert 'mock-access-token' not in t.evaluate("JSON.stringify(localStorage)")
        t.keyboard.press('Escape')
        account[0]='company@example.org'
        hit('Connected calendar')
        hit('Switch Google account')
        t.wait_for_function("googleCalendar.current()==='company@example.org'")
        t.evaluate('eventInfo(db.events.at(-1).id)')
        hit('Edit')
        hit('Save & notify guests')
        assert 'personal@example.org' in t.locator('#err').inner_text()
        assert len(writes)==2
        t.keyboard.press('Escape')
        account[0]='personal@example.org'
        hit('Connected calendar')
        hit('Switch Google account')
        t.wait_for_function("googleCalendar.current()==='personal@example.org'")
        t.evaluate('eventInfo(db.events.at(-1).id)')
        hit('Remove booking')
        t.wait_for_function('!modal.open')
        assert not calendar and writes[-1][0]=='DELETE'
        assert not errors, errors
        t.evaluate('login(0)')
        assert not t.evaluate('googleCalendar.current()')
        print('Direct Meet creation, guest update, cancellation and account switch passed.')


if __name__ == '__main__':
    test()

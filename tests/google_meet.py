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
        hit('Save & set up Meet')
        assert 'valid guest' in t.locator('#err').inner_text()
        fill('guests','tpo@example.org, TPO@example.org; dean@example.org')
        fill('agenda','Public details & questions')
        fill('notes','CONFIDENTIAL')
        fill('start','10:00')
        fill('end','11:00')
        hit('Save & set up Meet')
        draft = t.get_by_role('link',name='Open Google Calendar').get_attribute('href')
        args = parse_qs(urlparse(draft).query)
        assert args['add']==['tpo@example.org,dean@example.org']
        assert args['dates']==['20350101T043000Z/20350101T053000Z']
        assert 'CONFIDENTIAL' not in draft
        hit('Paste Meet link')
        fill('url','https://meet.google.com/abc-defg-hij?authuser=1')
        hit('Save link')
        assert 'abc-defg-hij' in t.locator('.invitePreview').inner_text()
        hit('Copy invitation')
        invitation = t.evaluate("window.copied")
        assert 'https://meet.google.com/abc-defg-hij' in invitation
        # Chromium may return the IANA alias Asia/Calcutta for Asia/Kolkata.
        assert args['ctz'][0] in ('Asia/Kolkata', 'Asia/Calcutta')
        assert args['ctz'][0] in invitation and 'Public details & questions' in invitation
        assert 'CONFIDENTIAL' not in invitation and '@example.org' not in invitation
        assert 'authuser=' not in invitation
        assert not writes
        t.keyboard.press('Escape')
        t.evaluate("googleCalendar.configure('test.apps.googleusercontent.com')")
        t.wait_for_function('!!window.google')
        hit('Google Calendar')
        hit('Connect Google Calendar')
        t.wait_for_function("googleCalendar.current()==='personal@example.org'")
        hit('New meeting')
        fill('title','Demo for campus')
        fill('start','12:00')
        fill('guests','first@example.org')
        fill('agenda','A public topic')
        fill('notes','Private feedback')
        hit('Create Meet & invite')
        t.locator('.invitePreview').wait_for()
        assert 'abc-defg-hij' in t.locator('.invitePreview').inner_text()
        assert len(writes)==1 and writes[0][0]=='POST'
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
        hit('Remove booking')
        t.wait_for_function('!modal.open')
        assert not calendar and writes[-1][0]=='DELETE'
        hit('Block time')
        fill('start','15:00')
        hit('Block on Google')
        t.wait_for_function('db.events.at(-1).synced===1')
        assert 'conferenceData' not in writes[-1][1] and 'attendees' not in writes[-1][1]
        assert writes[-1][1]['visibility']=='private'
        assert 'mock-access-token' not in t.evaluate("JSON.stringify(localStorage)")
        t.keyboard.press('Escape')
        account[0]='company@example.org'
        hit('Connected calendar')
        hit('Switch Google account')
        t.wait_for_function("googleCalendar.current()==='company@example.org'")
        t.evaluate('eventInfo(db.events.at(-1).id)')
        hit('Edit')
        hit('Update Google block')
        assert 'personal@example.org' in t.locator('#err').inner_text()
        assert len(writes)==4 and not errors, errors
        t.evaluate('login(0)')
        assert not t.evaluate('googleCalendar.current()')
        print('Calendar draft, Meet creation, guest update, cancellation, block and account switch passed.')


if __name__ == '__main__':
    test()

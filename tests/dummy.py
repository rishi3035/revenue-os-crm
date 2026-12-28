"""End-to-end sync across isolated browser clients against server/demo.cjs."""
import os
import subprocess
import tempfile
import time
from pathlib import Path
from urllib.request import urlopen
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as folder:
    port=os.environ.get('TEST_PORT','4392')
    url='http://127.0.0.1:'+port+'/'
    node=subprocess.Popen(['node',str(Path(__file__).resolve().parents[1]/'server/demo.cjs')],
        env=dict(os.environ,PORT=port,ATTENDANCE_DB=folder+'/sample.sqlite'))
    try:
        for attempt in range(40):
            try:
                with urlopen(url,timeout=1) as response:
                    assert response.status==200
                break
            except OSError:
                time.sleep(.15)
        assert node.poll() is None
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
            errors=[]
            def page():
                tab=browser.new_page(reduced_motion='reduce')
                tab.set_default_timeout(15000)
                tab.on('pageerror',lambda e:errors.append(str(e)))
                tab.on('response',lambda r:errors.append((r.url,r.status)) if '/api/' in r.url and not r.ok else None)
                tab.goto(url)
                return tab
            a=page()
            a.evaluate('login(0);enter(0,2)')
            a.wait_for_timeout(1600)
            a.evaluate("navigate(8);contextNote()")
            a.fill('[name=note]','Outreach to admissions')
            a.get_by_text('Save note',exact=True).click()
            with a.expect_response(lambda r:r.request.method=='POST' and '"type":"out"' in r.request.post_data):
                a.evaluate('clockAction()')
            another=page()
            another.evaluate('login(0);enter(2);navigate(8)')
            another.wait_for_function("ledger.days[today()]?.[2]?.end")
            assert another.evaluate("staffRecord(2,today()).sessions[0].note==='Outreach to admissions' && !syncError")
            assert another.evaluate("clockResult(staffRecord(2,today())).active>=1000")
            another.evaluate("login(0);enter(1,1);navigate(8)")
            another.wait_for_timeout(1000)
            assert another.evaluate("!ledger.days[today()]?.[2]")
            assert not errors,errors
            print('Check-in, timer, checkout and context synced to a separate executive browser. Other team excluded.')
            browser.close()
    finally:
        node.terminate()
        node.wait(timeout=8)

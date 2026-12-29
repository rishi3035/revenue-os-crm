"""Timed work counts across a background tab, with no external browsing."""
from playwright.sync_api import sync_playwright
import os

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-gpu'])
    t = b.new_page(viewport={'width':390,'height':844}, reduced_motion='reduce', timezone_id='Asia/Kolkata')
    t.set_default_timeout(12000)
    t.clock.install(time='2027-01-06T08:45:00+05:30')
    t.goto(os.environ.get('CRM_URL','http://localhost:4173/'))
    t.clock.pause_at('2027-01-06T09:00:00+05:30')
    t.evaluate('login(0);enter(0);navigate(8)')
    def hit(name):
        t.get_by_role('button',name=name,exact=True).first.click()
    hit('Work timer')
    t.select_option('[name=kind]','Research')
    hit('Start timer')
    t.evaluate("""Object.defineProperty(document,'hidden',{value:true,configurable:true});
        document.dispatchEvent(new Event('visibilitychange'))""")
    t.clock.fast_forward(600000)
    assert t.evaluate("personalClock().active===600000 && personalClock().state==='Research'")
    t.evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))")
    hit('Work timer')
    hit('End timer')
    t.evaluate("""db.events.push({id:99999,type:1,googleId:'fixture',date:today(),start:'09:00',end:'10:00'})
        trackMeeting(99999);pulse('away')""")
    t.clock.fast_forward(300000)
    assert t.evaluate("personalClock().active===900000 && personalClock().state==='Demo'")
    hit('Check out')
    t.clock.fast_forward(120000)
    assert t.evaluate("personalClock().active===900000 && personalClock().state==='Checked out'")
    hit('View my day')
    assert 'Research' in t.locator('dialog').inner_text() and 'Demo' in t.locator('dialog').inner_text()
    print('Mobile work timer, off-tab credit, Meet join, checkout and day details passed.')

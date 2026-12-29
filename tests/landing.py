"""Verify public entry navigation, responsive layout and motion settings."""
import os
from playwright.sync_api import sync_playwright

url = os.environ.get('CRM_URL', 'http://127.0.0.1:4173/').rstrip('/') + '/'
with sync_playwright() as runner:
    browser = runner.chromium.launch(
        executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'),
        args=['--no-sandbox', '--disable-gpu'])
    page = browser.new_page(viewport={'width': 1360, 'height': 845})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    page.set_default_timeout(60000)
    page.locator('.cover[data-slot="0"]').wait_for()
    page.wait_for_timeout(1550)
    # Exercise real wheel events in both axes without moving the document.
    def wheel(dx,dy,slot):
        page.mouse.wheel(dx,dy)
        page.locator(f'.cover[data-slot="0"][data-story="{slot}"]').wait_for(timeout=3000)
        assert page.evaluate('scrollY')==0
        page.wait_for_timeout(180)
    page.locator('.cover[data-slot="0"]').hover()
    # A single swipe may keep delivering momentum after the slide animation.
    page.evaluate("""async () => {
        const card = document.querySelector('.cover[data-slot="0"]')
        for (const deltaX of [80, 65, 50, 42, 35, 30, 28, 21, 19, 16, 14, 13, 11, 9, 8, 5, 3, 1]) {
            card.dispatchEvent(new WheelEvent('wheel', {deltaX, cancelable:true, bubbles:true}))
            await new Promise(resolve=>setTimeout(resolve,40))
        }
    }""")
    assert page.locator('.cover[data-slot="0"]').get_attribute('data-story')=='1'
    page.wait_for_timeout(300)
    wheel(-110,0,0)
    wheel(110,0,1)
    wheel(-110,0,0)
    page.wait_for_timeout(800)
    wheel(0,110,1)
    wheel(0,-110,0)
    page.wait_for_timeout(800)
    page.get_by_role('button', name='Next feature').click()
    page.locator('.cover[data-slot="0"][aria-label="Meetings"]').click()
    page.locator('.storyDialog[open]').wait_for()
    page.keyboard.press('Escape')
    page.locator('.entryHead').get_by_role('button', name='How it works').click()
    page.wait_for_function('scrollY > 150')
    page.locator('[data-step="1"]').click()
    assert page.locator('.tourCard strong').inner_text()=='Follow up later'
    page.locator('.sceneNext').click()
    assert page.locator('.tourCard strong').inner_text()=='Demo scheduled'
    page.locator('.sceneNext').click()
    page.locator('.nextRecord').click()
    for panel in ['.deskView','.phoneView']:
        assert 'Oakridge Institute' in page.locator(panel).inner_text()
    page.emulate_media(reduced_motion='reduce')
    for role, metric in [('Team lead','Demos booked'),('Executive','Monthly revenue'),('Employee','Daily calls')]:
        page.locator('.roleChoice').get_by_text(role,exact=True).click()
        assert metric in page.locator('#roleExample').inner_text()
    assert page.locator('.productTile').count()==2
    page.locator('.footBase button').click()
    assert page.evaluate('scrollY')==0
    page.locator('[data-index="6"]').click()
    page.locator('.cover[data-slot="0"]').hover()
    page.mouse.wheel(0,200)
    page.wait_for_function('scrollY > 0',timeout=3000)
    for width, name in [(1360, 'CampusOS'), (390, 'HMW')]:
        page.set_viewport_size({'width':width, 'height':845})
        page.goto(url)
        assert page.locator('.opening > h1').count()==1
        assert page.locator('.opening > p').count()==1
        assert not page.locator('.opening :is(a,button,select)').count()
        assert page.locator('.opening h1').evaluate('el=>el.offsetHeight < parseFloat(getComputedStyle(el).lineHeight)*1.2')
        page.locator('.entryHead .inside').click()
        page.get_by_text(name, exact=True).first.click()
        page.wait_for_url('**/?product='+name+'#login')
        assert page.locator('[name=workspace]').input_value()==str(int(name=='HMW'))
        page.get_by_role('link',name='Forgot password?').click()
        page.wait_for_url('**/?product='+name+'#reset')
        page.get_by_role('heading',name='Reset password').wait_for()
        page.get_by_role('link',name='Back to sign in').click()
        page.wait_for_url('**/?product='+name+'#login')
        page.locator('.accessTabs a[href="#request"]').click()
        page.locator('[name=name]').wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('.accessTabs a[href="#login"]').click()
        page.locator('.sample').click()
        page.locator('.roles button').last.click()
        page.locator('.topbar').wait_for()
        assert page.evaluate('product')==name
    assert not errors, errors
    browser.close()
    print('Gallery, access navigation and both sample dashboards passed.')

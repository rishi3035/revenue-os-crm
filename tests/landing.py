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
    page.get_by_role('button', name='Next feature').click()
    page.locator('.cover[data-slot="0"][aria-label="Meetings"]').click()
    page.locator('.storyDialog[open]').wait_for()
    page.keyboard.press('Escape')
    page.get_by_role('button', name='How it works').click()
    page.wait_for_function('scrollY > 150')
    page.emulate_media(reduced_motion='reduce')
    for width, name in [(1360, 'CampusOS'), (390, 'HMW')]:
        page.set_viewport_size({'width':width, 'height':845})
        page.goto(url)
        page.locator('.entryHead .inside').click()
        page.get_by_text(name, exact=True).first.click()
        page.wait_for_url('**/?product='+name+'#login')
        assert page.locator('[name=workspace]').input_value()==str(int(name=='HMW'))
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

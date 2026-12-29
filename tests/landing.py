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
    canvas = page.locator('.sculpt canvas')

    def pixels():
        return canvas.evaluate('el => el.toDataURL()')

    page.wait_for_timeout(1400)
    start = pixels()
    page.wait_for_timeout(350)
    assert start != pixels()
    page.get_by_role('button', name='Pause animation').click()
    page.wait_for_timeout(300)
    frozen = pixels()
    page.locator('nav [data-scroll=workflow]').click()
    page.wait_for_selector('.moment.arrive')
    page.wait_for_timeout(900)
    assert page.evaluate('scrollY > 0')
    assert frozen == pixels()
    page.emulate_media(reduced_motion='reduce')
    page.locator('nav [data-scroll=spaces]').click()
    assert page.locator('#spaces').bounding_box()['y'] < 845
    page.set_viewport_size({'width': 390, 'height': 844})
    page.goto(url)
    page.get_by_role('button', name='Play animation').wait_for()
    for route in ['', 'login', 'request']:
        if route:
            page.locator(f'a[href="#{route}"]:visible').first.click()
            page.wait_for_url('**/#' + route)
            page.locator('form').wait_for()
        assert page.evaluate('document.body.scrollWidth <= innerWidth')
    assert not errors, errors
    browser.close()
    print('Landing motion and mobile navigation passed')

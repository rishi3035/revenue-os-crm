"""Exercise navigation, mobile focus, batched loading and the call log without external data."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
                                args=['--no-sandbox','--disable-gpu'])
    t = browser.new_page(viewport={'width': 1366, 'height': 820}, reduced_motion='reduce')
    errors = []
    t.on('pageerror', lambda error: errors.append(str(error)))
    t.goto(os.environ.get('CRM_URL', 'http://localhost:4173/'))
    for product in (0, 1):
        for role in (0, 1, 2):
            t.evaluate(f'login({product});enter({role})')
            for width in (721, 1021, 1200, 1280, 1366, 1440, 1536):
                t.set_viewport_size({'width': width, 'height': 820})
                t.evaluate('positionSlider()')
                assert t.evaluate("""() => {
                    const bar = document.querySelector('header.topbar')
                    const nav = bar.querySelector('nav.pills')
                    const tabs = nav.querySelectorAll('[data-tab]')
                    const pill = nav.querySelector('.slider').getBoundingClientRect()
                    const active = nav.querySelector('.active').getBoundingClientRect()
                    return nav.offsetWidth && bar.scrollWidth <= bar.clientWidth + 1 &&
                        nav.scrollWidth <= nav.clientWidth + 1 && tabs.length === (role ? 12 : 11) &&
                        !!nav.querySelector('[data-tab="9"]') === !!role &&
                        Math.abs(pill.left-active.left)<1 && Math.abs(pill.width-active.width)<1
                }"""), (product, role, width)
            more = t.locator('.moreTab')
            more.click()
            assert more.get_attribute('aria-expanded') == 'true'
            t.locator('#moreMenu [data-tab="10"]').press('Enter')
            assert t.evaluate("""() => page === 10 && $('moreMenu').hidden &&
                document.activeElement === document.querySelector('.moreTab.active') &&
                document.activeElement.getAttribute('aria-expanded') === 'false'""")
            more.click()
            t.keyboard.press('Escape')
            assert t.locator('#moreMenu').is_hidden()
        t.evaluate('navigate(1)')
        assert t.evaluate("""() => {
            const start = $('stage0'), other = $('stage1')
            const cards = el => el.querySelectorAll('.card').length
            const first = start.querySelector('.card')
            const size = cards(other)
            start.querySelector('.moreRows').click()
            return first.isConnected && cards(other) === size &&
                   cards(start) === results().filter(l => !l.stage).length
        }""")
        t.evaluate("navigate(2)")
        t.locator('#logQuery').fill('No response')
        t.select_option('[aria-label="Date range"]', '2')
        assert t.locator('#logQuery').input_value() == 'No response'
        assert t.evaluate("""() => {
          const before = filterCallRows()
          return before.length > 40 && before.every(c => noteText(c).includes('No response'))
        }""")
        t.locator('[aria-label="Next page"]').click()
        assert t.evaluate('logPage === 1')
        t.locator('#logQuery').fill('not-in-this-workspace')
        assert t.evaluate("logPage===0 && $('logResults').textContent.includes('No matching records')")
        t.set_viewport_size({'width': 640, 'height': 320})
        menu = t.get_by_role('button', name='Open navigation')
        menu.click()
        t.locator('.mobileMenu button').first.focus()
        t.keyboard.press('Escape')
        assert t.evaluate("document.activeElement.getAttribute('aria-label')==='Open navigation'")
        menu.click()
        t.locator('.mobileMenu [data-tab="11"]').click()
        assert t.evaluate("page===11 && document.querySelector('.mobileMenu').hidden")
        menu.click()
        t.set_viewport_size({'width': 1366, 'height': 820})
        t.wait_for_function("document.querySelector('.mobileMenu').hidden")
    assert not errors, errors
    print('Navigation, search, batching and landscape mobile menu verified in both workspaces.')
    browser.close()

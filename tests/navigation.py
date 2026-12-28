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
        t.evaluate(f'login({product});enter(2);navigate(1)')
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

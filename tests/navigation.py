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
    t.evaluate('window.print = () => {window.printedPage = page}')
    for product in (0, 1):
        for role in (0, 1, 2):
            t.evaluate(f'login({product});enter({role})')
            for width in (320, 390, 535, 536, 720, 721, 940, 941, 1021, 1400, 1200, 1280, 1366, 1440, 1536):
                t.set_viewport_size({'width': width, 'height': 820})
                t.evaluate('positionSlider()')
                assert t.evaluate("""() => {
                    const bar = document.querySelector('header.topbar')
                    const nav = bar.querySelector('nav.pills')
                    const tabs = nav.querySelectorAll('[data-tab]')
                    const pill = nav.querySelector('.slider').getBoundingClientRect()
                    const active = nav.querySelector('.active').getBoundingClientRect()
                    return nav.offsetWidth && bar.scrollWidth <= bar.clientWidth + 1 &&
                        (innerWidth <= 720
                          ? nav.scrollWidth > nav.clientWidth && nav.offsetHeight <= 54 &&
                            [...tabs].every(el=>el.offsetTop===tabs[0].offsetTop)
                          : nav.scrollWidth <= nav.clientWidth + 1) && tabs.length === (role ? 12 : 11) &&
                        !bar.querySelector('.moreTab, .mobileMenu') &&
                        [...tabs].every(el=>el.offsetWidth && el.scrollWidth<=el.clientWidth+1) &&
                        Math.abs(pill.top-active.top)<1 &&
                        !!nav.querySelector('[data-tab="9"]') === !!role &&
                        Math.abs(pill.left-active.left)<1 && Math.abs(pill.width-active.width)<1
                }"""), (product, role, width)
            t.set_viewport_size({'width': 360, 'height': 810})
            t.get_by_role('button',name='All sections').click()
            menu = t.locator('.sectionGrid')
            assert menu.locator('button').count() == (12 if role else 11)
            assert menu.get_by_text('Team',exact=True).count() == int(role>0)
            menu.get_by_text('Settings',exact=True).click()
            assert t.evaluate("""() => {
                const nav = document.querySelector('nav.pills')
                const tab = nav.querySelector('.active').getBoundingClientRect()
                return page===11 && !modal.open && tab.right <= nav.getBoundingClientRect().right &&
                    Math.abs(nav.querySelector('.slider').getBoundingClientRect().left-tab.left)<1
            }""")
            t.evaluate('navigate(0)')
            # Each action lives in the section where it applies, including on phones.
            for width in (390, 1366):
                t.set_viewport_size({'width': width, 'height': 810})
                assert t.evaluate("""() => {
                    const removed = '.find, .newBtn, .reviewButton, .printAction, [onclick="searchAll()"], [onclick="window.print()"], [onclick="detail(-1)"]'
                    return !document.querySelector('.topbar :is('+removed+'), .mobileContext :is('+removed+')')
                }""")
                for section in (1, 5):
                    t.evaluate('i => navigate(i)', section)
                    add = 'Add Lead' if product else 'Add College'
                    t.locator('#content').get_by_role('button',name=add,exact=True).click()
                    assert t.locator('#editor [name=name]').is_visible()
                    t.keyboard.press('Escape')
                t.get_by_role('button',name='Search CRM',exact=True).click()
                assert t.locator('#lookup').is_visible()
                t.locator('#lookup').fill('Attendance')
                t.locator('#matches').get_by_role('button',name='Attendance',exact=True).click()
                assert t.evaluate('page===8 && !modal.open')
                review=t.locator('#dailyRoster').get_by_role('button',name='Needs review')
                assert review.count()==int(role>0)
                if role:
                    review.click()
                    assert t.locator('dialog').get_by_text('Attendance review',exact=False).count()
                    t.keyboard.press('Escape')
                if role==2:
                    t.locator('#content .segments').get_by_text('Payroll & targets').click()
                    t.get_by_role('button',name='Print payroll',exact=True).click()
                    assert t.evaluate('window.printedPage===8')
                    t.evaluate('attendanceTab=0')
                t.evaluate('navigate(0)')
                assert t.locator('#content .printAction').count()==int(role==2)
                if role==2:
                    t.get_by_role('button',name='Print overview',exact=True).click()
                    assert t.evaluate('window.printedPage===0')
                t.keyboard.press('Control+k')
                assert t.evaluate("document.activeElement===$('lookup')")
                t.keyboard.press('Escape')
            t.locator('nav [data-tab="10"]').press('Enter')
            assert t.evaluate("""page===10 && document.activeElement === document.querySelector('nav .tab.active')""")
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
        t.locator('nav [data-tab="11"]').click()
        assert t.evaluate("page===11")
        t.set_viewport_size({'width': 1366, 'height': 820})
    assert not errors, errors
    print('Navigation, search, batching and landscape mobile tabs verified in both workspaces.')
    browser.close()

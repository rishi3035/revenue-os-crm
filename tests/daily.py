"""Check the finite focus view, daily results and manager handoff."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'),
                                args=['--no-sandbox', '--disable-gpu'])
    t = browser.new_page(viewport={'width': 360, 'height': 800}, reduced_motion='reduce')
    t.set_default_timeout(12000)
    errors = []
    t.on('pageerror', lambda error: errors.append(str(error)))
    t.goto(os.environ.get('CRM_URL', 'http://127.0.0.1:4173/'))

    def click(name):
        t.get_by_role('button', name=name, exact=True).first.click()

    def check(expression):
        assert t.evaluate(expression), (expression, errors)

    for product in (0, 1):
        t.evaluate(f'login({product});enter(0)')
        # Fix the queue independent of local time and leave one more than fits.
        t.evaluate("""() => {
            for(const l of snapshot().filter(active)) l.due = ''
            const leads = snapshot().filter(l=>active(l) && l.owner===0 && l.verified)
            leads.slice(0,4).forEach((l,i)=>l.due=shift(today(),-1)+'T0'+(i+1)+':00')
            leads[4].due=shift(today(),1)+'T12:00'
            draw()
        }""")
        baseline = t.evaluate('dayCalls(0).length')
        check("document.querySelector('.queueRow.selected b').innerText===document.querySelector('.dailyName button').innerText")
        check("document.querySelector('.dailyActions button').getBoundingClientRect().bottom<innerHeight")
        click('Focus on 3 calls')
        check("focusSet.items.length===3 && document.querySelectorAll('.focusSteps button').length===3")
        check("document.activeElement.textContent.includes('Log callback')")
        click('Exit focus')
        check(f"snapshot().filter(late).length===4 && dayCalls(0).length==={baseline}")
        click('Focus on 3 calls')
        click('Log callback')
        t.keyboard.press('Escape')
        check("!document.querySelector('.finished')")
        for n in range(3):
            click('Log callback')
            t.locator('[data-outcome="1"]').click()
            click('Save call')
            check(f"!modal.open && document.querySelectorAll('.finished').length==={n+1}")
            if n == 0:
                t.evaluate('navigate(1);navigate(4)')
                check("document.querySelector('.focusHead').innerText.includes('1 of 3')")
        check(f"!!document.querySelector('.focusDone') && dayCalls(0).length==={baseline+3} && snapshot().filter(late).length===1")
        check("!document.querySelector('.dailyActions') && !document.getAnimations().length")
        click('Back to Today')
        click('Today’s recap')
        check("modal.querySelector('.recapStats b').innerText===connected(dayCalls(0))+' of '+dayCalls(0).length")
        t.locator('.recapStats button').first.click()
        check("!modal.open && page===2 && rangeLabels[trendRange]==='Today' && callFilter===1")
        for index,expected in [(1, "page===2 && callFilter===2"), (2,"modal.open && !!editor.elements.visitDate"), (3,"modal.open && modal.innerText.includes('Revenue booked today')")]:
            t.evaluate('navigate(0); dailyRecap()')
            t.locator('.recapStats button').nth(index).click()
            check(expected)
            t.evaluate('modal.close()')
        t.evaluate('navigate(4)')
        click('Focus on 1 call')
        t.evaluate('login(h);enter(0,1)')
        check("!focusSet && !document.querySelector('.focusHead')")
        for role in (1,2):
            t.evaluate(f'login({product});enter({role});region=area(db.list[0]);draw()')
            t.locator('.heroControls .recapButton').click()
            check("document.querySelectorAll('.recapRow').length===names().length")
            check("modal.innerText.includes(money(sum(todayWins(snapshot()))))")
            t.locator('.recapRow').first.click()
            check("!modal.open && page===4 && who===0 && region===area(db.list[0])")
            check("document.querySelectorAll('.queueRow').length===snapshot().filter(late).length")
            check("document.documentElement.scrollWidth <= innerWidth && !document.querySelector('[onclick=\"startFocus()\"]')")
            if role==2:
                check("!document.querySelector('.dailyActions .primary[onclick^=callForm]')")
        t.evaluate("login(h);enter(0);region='no matches';draw()")
        check("!document.querySelector('.dailyName') && document.querySelector('.nextCallback').innerText.includes('No callbacks left today')")
        click('Clear location and partner')
        check("!!document.querySelector('.dailyName')")
        print('Focus, recap, filters, empty state and role isolation verified', product)
    assert not errors, errors
    browser.close()

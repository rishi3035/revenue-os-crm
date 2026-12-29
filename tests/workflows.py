"""Exercise attendance, sample payroll, call history and manager edits in both products."""
import os
from playwright.sync_api import sync_playwright

url = os.environ.get('CRM_URL', 'http://localhost:4173/')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox', '--disable-gpu'])
    t = browser.new_page(viewport={'width': 1360, 'height': 875}, reduced_motion='reduce')
    t.set_default_timeout(12000)
    errors = []
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.goto(url)

    def hit(name):
        t.get_by_role('button', name=name, exact=True).first.click()

    def check(js):
        assert t.evaluate(js), (js, errors, t.locator('#modal').inner_text()[-200:])

    def shot(label):
        folder = os.environ.get('CRM_SCREENSHOTS')
        if folder:
            t.screenshot(path=f'{folder}/{label}.png')

    for product in [0, 1]:
        t.evaluate(f'login({product})')
        t.locator('[data-role="0"][data-person="0"]').click()
        hit("Check in")
        check("staffRecord(0,today()).start && Object.keys(ledger.days[today()]).length===1")
        hit('Attendance')
        check("!document.body.innerText.includes('Payroll') && document.querySelectorAll('tbody tr').length===2")
        hit('Check out')
        check("!!staffRecord(0,today()).end")
        row = t.evaluate("staffRecord(0,today())")
        t.reload()
        t.evaluate(f'login({product});enter(0)')
        assert t.evaluate("staffRecord(0,today())") == row
        hit('Overview')
        t.locator('.heroControls .primary').click()
        lead = t.evaluate("db.list.find(l=>l.stage===1&&l.owner===0)")
        t.fill('#callLookup', lead['name'])
        t.locator('#callChoices button').first.click()
        t.select_option('#editor [name=out]', '3' if product else '8')
        t.fill('#editor [name=note]', 'Send the outline <today> & confirm terms.')
        t.locator('.moreCall summary').click()
        t.fill('#editor [name=next]', 'Confirm the time')
        hit('Tomorrow')
        check("editor.elements.stage.value===(h?'2':'8') && callSummary.innerText.includes('Callback')")
        if not product:
            shot('call-form')
        hit('Save call')
        check("!modal.open && db.list[db.logs.at(-1).id].stage===(h?2:8)")
        assert 'Send the outline <today>' in t.locator('.recentGrid').inner_text()
        t.locator('.recentGrid button').first.click()
        assert 'Send the outline <today>' in t.locator('#callThread').inner_text()
        t.keyboard.press('Escape')
        hit('All calls')
        t.fill('#logQuery','Send the outline')
        assert t.locator('#logResults tbody tr').count()==1
        t.evaluate("enter(1)")
        check("!!staffRecord(10,today()).start")
        hit('Attendance')
        assert t.locator('tbody').first.locator('tr').count()==6
        assert t.locator('button',has_text='Payslip').count()==0
        if not product:
            shot('attendance')
        hit('Edit')
        t.fill('#editor [name=note]', 'Adjusted by manager')
        hit('Save attendance')
        check("staffRecord(0,today()).note==='Adjusted by manager'")
        t.evaluate("enter(2)")
        check("Object.keys(ledger.days[today()]).length===2")
        for rng in ['3','4','5','6','2','0']:
            t.select_option('[aria-label="Date range"]',rng)
            check("""trend.data[0].first===dateRange()[0]&&trend.data.at(-1).last===dateRange()[1]&&
            trend.current===sum(snapshot().filter(l=>[6,11].includes(l.stage)&&l.won>=dateRange()[0]&&l.won<=dateRange()[1])) &&
            !document.body.innerText.includes('NaN')""")
        t.select_option('[aria-label="Employee"]','0')
        check("rangeCalls().every(c=>c.rep===0)&&trend.accounts.every(l=>l.owner===0)")
        t.select_option('[aria-label="Employee"]','-1')
        hit('Attendance')
        hit('Payroll & targets')
        t.select_option('[aria-label="Attendance month"]','1')
        check("document.querySelectorAll('tbody tr').length===12 && staffStats(10,1).v+staffStats(11,1).v===sum(monthWins(1,db.list))")
        if not product:
            shot('payroll')
        t.select_option('[aria-label="Staff member"]','10')
        hit('Payslip')
        t.fill('[name=base]', '71000')
        t.fill('[name=bonus]', '1350')
        t.fill('[name=deduction]', '400')
        check("netPay.innerText===money(71950)")
        if not product:
            shot('payslip')
        t.evaluate("()=>{window.print=()=>{window.printed=document.getElementById('payPrint').innerText}}")
        t.emulate_media(media='print')
        t.evaluate('printSlip(10)')
        check("window.printed.includes(money(71950)) && window.printed.includes(staffNames()[10])")
        t.emulate_media(media='screen')
        hit('Save draft')
        t.reload()
        t.evaluate(f'login({product});enter(2)')
        check("staffStats(10,1).net===71950 && !!staffRecord(0,today()).end && rangeCalls().some(c=>c.note.includes('Send the outline'))")
        hit('Pipeline')
        check("boardMode===0 && document.querySelector('.lane').id==='stage7' && document.querySelectorAll('.lane')[1].id==='stage13' && document.querySelectorAll('.lane')[2].id==='stage0'")
        deferred = t.evaluate('snapshot().find(l => l.stage===1 && l.verified && l.owner>=0).id')
        t.evaluate('id => detail(id, 13)',deferred)
        t.fill('#editor [name=due]', '')
        hit('Save changes')
        check("modal.open && err.textContent.includes('future callback')")
        hit('In 2 months')
        t.fill('#editor [name=callbackNote]', 'Call after the next term')
        hit('Save changes')
        check(f"db.list[{deferred}].stage===13 && db.list[{deferred}].due>now() && !stale(db.list[{deferred}])")
        assert 'Call after the next term' in t.locator('#stage13').inner_text()
        if not product:
            shot('pipeline')
        t.locator('#stage0 .card').first.drag_to(t.locator('#stage7 h3'))
        check("modal.open && editor.elements.stage.value==='7'")
        hit('Save changes')
        check("!modal.open && db.list.some(l=>l.owner<0 && l.stage===7)")
        if not product:
            t.evaluate('detail(0,11)')
            check("$('quote').disabled && !editor.checkValidity()")
            t.check('#demoDone')
            t.fill('[name=students]', '400')
            check("$('annualValue').textContent===money(80000) && !editor.elements.annualRate")
            hit('Save changes')
            check("db.list[0].stage===11 && db.list[0].won===today() && !db.list[0].due")
            t.evaluate("db.list[0].won=shift(today(),-2); detail(0,6)")
            hit('Save changes')
            check("db.list[0].stage===6 && db.list[0].won===shift(today(),-2)")
        t.evaluate("enter(0);navigate(3)")
        assert not t.locator('#mini').count()
        if not product:
            shot('calendar')
        hit('Choose a date')
        t.locator('#mini .dateGrid button').nth(12).click()
        check("!modal.open && page===3")
        t.set_viewport_size({'width':375,'height':810})
        t.evaluate('enter(2);navigate(8);attendanceTab=1;draw()')
        check("document.body.scrollWidth<=375")
        if not product:
            shot('mobile-payroll')
        t.set_viewport_size({'width':1360,'height':875})
        print('Verified attendance, payroll, calls, manager edits, calendar and range filters', product)
        assert not errors, errors
    browser.close()

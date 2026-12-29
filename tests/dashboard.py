"""Check the interactive reporting paths against the underlying sales records."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
    t=b.new_page(viewport={'width':1280,'height':800})
    errors=[]
    t.set_default_timeout(25000)
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.goto(os.environ.get('CRM_URL','http://localhost:4173/').rstrip('/')+'/')
    t.evaluate('login(0);enter(2)')
    t.locator('nav .tab').nth(1).evaluate('el => el.click()')
    assert t.evaluate("document.querySelector('.slider').getAnimations().length === 1")
    # A burst of clicks should retarget the same shell, with no animation queue.
    assert t.evaluate("""() => {
        const shell = document.querySelector('nav.pills')
        for (const i of [3, 5, 2, 7]) navigate(i)
        const content = $('content')
        const results = rangeCalls()
        const [start, end] = dateRange()
        const expected = db.logs.filter(c=>inScope(c.rep) && matchesLocation(c) &&
            c.time>=start && c.time.slice(0,10)<=end)
        const expectedRows = pendingRows.items.length
        const first = content.querySelector('tbody tr')
        appendRows()
        const appended = content.querySelectorAll('tbody tr').length
        window.dispatchEvent(new Event('beforeprint'))
        return shell === document.querySelector('nav.pills') &&
            document.querySelector('.mobileMenu .current').dataset.tab === '7' &&
            shell.querySelector('[aria-current=page]').dataset.tab === '7' &&
            document.querySelector('.slider').getAnimations().length <= 1 &&
            content.getAnimations({subtree:true}).length <= 13 &&
            first.isConnected && appended === 80 &&
            content.querySelectorAll('tbody tr').length === expectedRows &&
            expected.length === results.length && new Set(results).size === expected.length &&
            expected.reverse().sort((a,b)=>b.time.localeCompare(a.time)).every((c,i)=>c===results[i])
    }""")
    # An early switch replaces the old surface, including number and meter motion.
    assert t.evaluate("""() => {
        const old = document.querySelector('.metrics')
        navigate(5)
        const card = document.querySelector('.accountCard')
        const first = card.getAnimations()[0]
        const second = document.querySelectorAll('.accountCard')[1].getAnimations()[0]
        return !old.isConnected && first.effect.getTiming().delay < second.effect.getTiming().delay &&
           !!document.querySelector('.accountMetric [data-reading]')
    }""")
    t.locator('.leadTools .segments button').nth(1).click()
    assert t.evaluate('directoryMode===1 && !!document.querySelector("#directory table")')
    assert t.evaluate("""() => {
        navigate(9)
        return document.querySelector('.leaderRow .track i').getAnimations().length === 1
    }""")
    assert t.evaluate("""() => {
        navigate(0)
        return document.querySelector('.curve').getAnimations().length === 1 &&
           document.querySelector('.paceGraph button span').getAnimations().length === 1
    }""")
    t.wait_for_function("!document.querySelector('[data-reading]') && !document.getAnimations().length")
    assert t.evaluate("document.querySelector('.chartTotal .countUp').innerText === money(trend.current)")
    t.emulate_media(reduced_motion='reduce')
    t.evaluate("navigate(1)")
    t.locator('nav .tab').first.click()
    assert t.evaluate("page === 0 && !document.getAnimations().length")
    for product in (0,1):
        t.evaluate(f'login({product});enter(2)')
        for report in (0,1,4):
            for rng in (0,1,2):
                test=t.evaluate("""([monthIndex,r])=>{
                    month=monthIndex;trendRange=r;draw()
                    const {data,prior,accounts,current,previous}=trend
                    const actual=snapshot().filter(l=>[6,11].includes(l.stage)&&l.won)
                    const byDate=(from,to)=>sum(actual.filter(l=>l.won>=from&&l.won<=to))
                    return [
                      current===byDate(data[0].first,reportEnd()),
                      previous===byDate(prior[0].first,prior.at(-1).last),
                      data[0].first===shift(prior.at(-1).last,1),
                      data.length===[30,13,12][r],
                      current===sum(accounts),
                      data.every(pt=>pt.v===byDate(pt.first,pt.last)),
                      document.querySelector('.chartTotal .countUp').textContent===money(current),
                      !document.querySelector('.curve').innerHTML.includes('NaN')
                    ]}""",[report,rng])
                assert all(test), (product,report,rng,test)
        t.get_by_role('button',name='Filters',exact=True).first.click()
        t.select_option('#editor [name=department]','1')
        t.select_option('#editor [name=employee]','4')
        t.get_by_text('Apply filters',exact=True).click()
        assert t.evaluate('who===4 && dept===1 && trend.accounts.every(l=>l.owner===4)')
        t.locator('.points button').nth(4).hover()
        assert t.locator('#pointTip').is_visible()
        t.locator('.points button').nth(4).click()
        assert t.evaluate("modal.open && modal.textContent.includes(money(trend.data[4].v))")
        t.keyboard.press('Escape')
        t.locator('.mixLabels button').last.click()
        assert t.evaluate('modal.open')
        t.keyboard.press('Escape')
        t.evaluate('resetFilters();navigate(9)')
        t.locator('.whoName').first.click()
        assert t.evaluate('who>=0 && page===0')
        t.evaluate('resetFilters();navigate(5)')
        t.locator('.leadTools input').fill('no such account')
        assert t.locator('.accountCard').count()==0
        t.locator('.leadTools input').fill('')
        t.locator('.accountCard button').first.click()
        assert t.evaluate('modal.open')
        t.keyboard.press('Escape')
        t.evaluate('enter(1); navigate(1)')
        t.locator('#stage1 .card').first.drag_to(t.locator('#stage2 h3'))
        assert t.evaluate("modal.open && editor.elements.stage.value==='2'")
        t.keyboard.press('Escape')
        t.set_viewport_size({'width':375,'height':810})
        t.get_by_role('button',name='Open navigation').click()
        t.locator('.mobileMenu button').first.click()
        assert t.evaluate('page===0 && document.body.scrollWidth<=375')
        t.set_viewport_size({'width':1280,'height':800})
        print('Dashboard, team, pipeline and accounts verified for workspace',product)
    assert not errors,errors
    b.close()

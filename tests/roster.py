"""Test the fourteen selectable profiles in each product and storage isolation."""
import os
from playwright.sync_api import sync_playwright

url = os.environ.get('CRM_URL', 'http://localhost:4173/')
with sync_playwright() as runner:
    browser = runner.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
    page = browser.new_page(viewport={'width':1310,'height':850},reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    for product in range(2):
        for role, count in enumerate([10,2,2]):
            for person in range(count):
                page.evaluate(f'login({product})')
                assert page.locator('.roster button').count()==14
                if not role and not person and not product:
                    page.screenshot(path='profiles-preview.png')
                page.locator(f'[data-role="{role}"][data-person="{person}"]').evaluate('el=>el.click()')
                if role!=2: page.locator('#editor > .primary').click()
                result=page.evaluate('''()=>({
                     owner:profileId,role,product:h,name:profileName(), reps:names(),
                     valid:db.list.every(l=>!l.name.includes('undefined')&&l.area&&l.id===db.list[l.id].id),
                     financial:inScope(0)?!!monthWins(1).length:true,
                     held:events().length>0, correct:events().every(e=>inScope(e.rep)),
                     calls:dayCalls(0).length,
                     team:dept, quota:goalPerRep()*names().length,
                     validDates:db.logs.every(c=>c.time.length===16),
                     stored:!!localStorage.getItem(dataKey())
                    })''')
                assert result['role']==role and result['owner']==person and result['product']==product
                assert all(result[k] for k in ['held','calls','correct','valid','financial','stored','validDates']),result
                if role==0:
                    assert result['reps']==[person]
                if role==1:
                    assert result['team']==person and len(result['reps'])==5
                if role==2:
                    assert len(result['reps'])==10
        page.evaluate('enter(0,9);navigate(3);eventForm(0,-1,-1,"2031-09-11","11:00");editor.elements.title.value="Demo"')
        page.locator('#editor button.primary').last.click()
        assert page.evaluate('db.events.at(-1).rep===9 && db.events.at(-1).type===0')
        page.reload()
        page.evaluate(f'login({product});enter(0,9)')
        assert page.evaluate("events().some(e=>e.date==='2031-09-11'&&e.rep===9)")
        print('Verified 14 profiles and a saved booking for',product)
    assert not errors,errors
    print(page.evaluate("Object.values(localStorage).map(s=>s.length)"))
    browser.close()

import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
    t=b.new_page(viewport={'width':1380,'height':855})
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.goto(os.environ.get('CRM_URL','http://localhost:4173/').rstrip('/')+'/Dashboard.html')
    t.evaluate('document.fonts.ready')
    t.wait_for_timeout(1800)
    print(t.evaluate('document.body.innerText.slice(0,520)'))
    assert t.evaluate("page===0 && role===2 && document.querySelector('.chartTotal .countUp').innerText===money(trend.current)")
    t.locator(".points button").nth(8).hover()
    t.screenshot(path="viewport-check.png")
    t.emulate_media(reduced_motion='reduce')
    t.goto(os.environ.get('CRM_URL','http://localhost:4173/').rstrip('/')+'/')
    t.locator('.inside').first.click()
    t.locator('.productLink').first.wait_for()
    assert t.locator('.productLink').count()==2
    for h in [0,1]:
        t.evaluate(f'login({h});enter(1)')
        for w in [1440,1180,1024,912,768,720,390,375,360]:
            t.set_viewport_size({'width':w,'height':820})
            z=t.evaluate('''()=>{draw();return document.documentElement.scrollWidth}''')
            assert z<=w,(h,w,z)
        t.evaluate("navigate(5)")
        print("sparks",t.locator('.spark').count())
        t.locator('.moreRows').first.click()
        assert t.locator('.accountCard').count()==60
    assert not errors,errors
    print("Verified final files")

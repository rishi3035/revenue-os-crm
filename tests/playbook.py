"""Theme, local file, and simulated private feed. No internal sales text or network required."""
import json
import os
from playwright.sync_api import sync_playwright

URL = os.environ.get('CRM_URL', 'http://localhost:4173/')
sample = {
    'pillars': [dict(title_en='Example', desc_en='Feature')],
    'personas': [dict(persona_en='Reader', fear_en='Concern', quote_en='Hello')],
    'elevator': dict(problem_en='Problem A', solution_en='Solution A'),
    'scripts': [dict(title_en='Scene one', acts=[dict(title_en='Greeting', paras_en=['Hello'])])],
    'battlecard': dict(headers_en=['A'], rows=[['Sample']]),
    'categories': [dict(id=1, short_en='First'), dict(id=2, short_en='Second')],
    'qas': [
        dict(catIndex=1, qnum='Q1', q_en='Alpha?', q_hi='Alpha kya hai?', l_en='Meaning', r_en='Reply one'),
        dict(catIndex=2, qnum='Q2', q_en='Beta?', l_en='Definition', r_en='<b>Reply two</b>'),
    ],
}
html = ('<script>window.untrusted=true</script><script type="application/json" id="app-data">'
        + json.dumps(sample) + '</script>')

with sync_playwright() as runner:
    browser = runner.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'),
                                    args=['--no-sandbox', '--disable-gpu'])
    errors = []

    def page():
        t = browser.new_page(reduced_motion='reduce')
        t.set_default_timeout(7000)
        t.on('pageerror', lambda e: errors.append(str(e)))
        return t

    t = page()
    t.goto(URL)
    scene = "getComputedStyle(document.body,'::before').backgroundImage"
    backgrounds = {t.evaluate(scene)}
    t.get_by_role('button', name='Switch to light mode').click()
    t.reload()
    assert t.evaluate("document.body.classList.contains('light')")
    for i, name in enumerate(['employee', 'lead', 'executive']):
        t.evaluate(f'login(0);enter({i})')
        assert t.evaluate('document.body.dataset.terrain') == name
        mime = 'jpeg' if i < 2 else 'webp'
        assert t.evaluate(scene).startswith(f'url("data:image/{mime}')
        if i == 1:
            assert t.evaluate(scene) in backgrounds
        backgrounds.add(t.evaluate(scene))
        t.evaluate('navigate(10)')
        assert t.evaluate("getComputedStyle(document.body).colorScheme==='light'")
    assert len(backgrounds) == 3
    assert t.locator('.bookLink').evaluate_all('els => els.map(a=>a.hash)') == ['#overview','#playbook','#database']
    t.locator('#bookFile').set_input_files(dict(name='sample.html', mimeType='text/html', buffer=html.encode()))
    t.wait_for_selector('#bookDaily')
    assert not t.evaluate('!!window.untrusted')
    t.locator('#bookDaily summary').click()
    first = t.locator('#bookDaily h2').inner_text()
    t.get_by_role('button', name='Next question').click()
    assert t.locator('#bookDaily h2').inner_text() != first
    assert t.locator('#bookDaily details[open]').count() == 0
    t.locator('.bookTabs').get_by_text('Pitchbook').click()
    t.locator('#bookContent summary').first.click()
    assert 'Hello' in t.locator('#bookContent').inner_text()
    t.locator('.bookTabs').get_by_text('Q&A').click()
    t.get_by_label('Question category').select_option('2')
    assert t.locator('#bookResults details').count() == 1
    assert t.locator('#bookResults .bookAnswer b').count() == 0
    assert '<b>Reply two</b>' in t.locator('#bookResults .bookAnswer').text_content()
    t.get_by_label('Question category').select_option('')
    t.get_by_label('Search Q&A').fill('alpha')
    t.locator('#bookResults summary').click()
    t.get_by_label('Playbook language').select_option('hi')
    t.get_by_role('button', name='Switch to dark mode').click()
    assert 'Alpha kya hai?' in t.locator('#bookResults details[open]').inner_text()
    assert t.get_by_label('Search Q&A').input_value() == 'alpha'
    t.set_viewport_size(dict(width=360, height=810))
    for i in range(4):
        t.evaluate(f'campusBook.tab({i})')
        assert t.evaluate('document.body.scrollWidth <= innerWidth')
    assert not t.evaluate("JSON.stringify(localStorage).includes('Reply one')")
    t.evaluate('login(0);enter(1);navigate(10)')
    assert not t.locator('#bookDaily').count()
    t.evaluate('login(1);enter(2);navigate(10)')
    assert t.locator('#script0').count() and not t.locator('#campusBook').count()
    t.close()

    # No real data required to exercise polling, re-entry, and failed updates.
    t = page()
    t.clock.install()
    t.add_init_script("window.revenuePlaybook = '/api/campus-sales'")
    responses = [None, sample, {**sample, 'pillars': [dict(title_en='Updated', desc_en='Feature')]}, {}]

    def respond(route):
        body = responses.pop(0)
        route.fulfill(status=502 if body is None else 200, json=body or {})

    t.route('**/api/campus-sales', respond)
    t.goto(URL)
    t.evaluate('login(0);enter(2);navigate(10)')
    t.wait_for_selector('#bookStatus.danger')
    assert t.locator('.bookLink').count() == 3
    t.locator('#bookRefresh').click()
    t.wait_for_selector('#bookDaily')
    t.clock.fast_forward(301000)
    t.get_by_text('Updated', exact=False).first.wait_for()
    t.evaluate('navigate(0);navigate(10)')
    t.wait_for_selector('#bookStatus.danger')
    assert 'Updated' in t.locator('#bookContent').inner_text()
    assert not responses and not errors, (len(responses), errors)
    browser.close()
    print('Verified all scenes, theme persistence, local import, Q&A, pitch, refresh and stale fallback')

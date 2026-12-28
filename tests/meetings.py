import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
 t=b.new_page(viewport={'width':1280,'height':820},reduced_motion='reduce')
 t.set_default_timeout(12000); errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)))
 t.goto(os.environ.get('CRM_URL','http://localhost:4173/').rstrip('/')+'/')
 def hit(s):t.get_by_role('button',name=s,exact=True).first.click()
 def shot(s):t.screenshot(path='/tmp/'+s+'.png')
 def val(n,x):t.locator('#editor [name='+n+']').fill(x)
 def check(s):assert t.evaluate(s),s
 def select(n,x):t.select_option('#editor [name='+n+']',x)
 try:
  t.locator('.choice').first.click();t.locator('.roles button').first.click();hit('Check in')
  hit('Meetings');hit('Block time')
  shot('block')
  val('date','2027-02-23');val('start','09:10');val('end','10:10')
  t.locator('form .primary').last.click()
  check("!modal.open && db.events.at(-1).title==='Focus time'")
  hit('New meeting');val('title','Weekly demo');val('start','09:45');val('end','10:45')
  hit('Save booking')
  check('modal.open && document.getElementById("err").innerText.includes("busy")')
  val('start','10:10');val('end','11:00')
  val('url','https://meet.google.com/abc-defg-hij')
  hit('Save booking')
  check("!modal.open && db.events.at(-1).title==='Weekly demo'")
  assert t.locator('a[href="https://meet.google.com/abc-defg-hij"]').count()>0
  t.reload();t.evaluate('login(0);enter(1);navigate(3);goDay("2027-02-23")')
  check("db.events.at(-1).title==='Weekly demo'")
  t.locator('.evBody',has_text='Weekly demo').click(); 
  with t.expect_download() as downloading:
   hit("Calendar file (.ics)")
  import pathlib
  ics=pathlib.Path(downloading.value.path()).read_text()
  assert 'SUMMARY:Weekly demo' in ics and 'https://meet.google.com/abc-defg-hij' in ics and 'END:VEVENT' in ics
  print('Calendar file verified')
  hit('Edit');val('title','Department meeting');hit('Save changes')
  check("db.events.at(-1).title==='Department meeting'")
  t.locator('.evBody',has_text='Department meeting').click();t.once("dialog",lambda d:d.accept());hit('Remove booking')
  check("!db.events.some(e=>e.title==='Department meeting')")
  t.evaluate('login(1);enter(0)');check("!db.events.some(e=>e.date==='2027-02-23')")
  t.evaluate('login(0);enter(0)')
  hit('Join demo');val('notes','Follow up tomorrow');hit('Save notes & leave')
  check("db.events.some(e=>e.notes==='Follow up tomorrow')")
  t.locator('.queueRow .primary').first.click();select('out','4');hit('Save call');hit('Choose a time');hit('Save booking')
  check('!modal.open && page===3 && db.events.at(-1).type===1')
  hit('Add College');val('name','Sample Campus');hit('Add to open pool')
  check("!modal.open && db.list.at(-1).name==='Sample Campus'")
  t.locator('.card',has_text='Sample Campus').get_by_role('button').first.click()
  t.locator('#editor .leadActions button').last.click();select('stage','1');hit('Save changes');check("modal.open && document.getElementById('err').innerText.includes('Verify')")
  val('contact','Avery');val('phone','1112223333');t.check('[name=verified]');hit('Save changes')
  check("!modal.open && db.list.at(-1).stage===1 && db.list.at(-1).owner===0")
  hit("Meetings")
  t.set_viewport_size({'width':390,'height':844});shot('mobile');hit('New meeting');shot('mobileform')
  t.keyboard.press('Escape')
  t.evaluate('login(1);enter(2)');shot('mobileexec')
  print("Passed",errors)
 finally:
  print('errors',errors)
  print(t.evaluate('modal.open ? modal.innerText.slice(-500) : document.body.innerText.slice(0,170)'))

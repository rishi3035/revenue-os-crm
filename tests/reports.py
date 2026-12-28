import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
 t=b.new_page(viewport={'width':1200,'height':810},reduced_motion='reduce')
 t.set_default_timeout(4000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(os.environ.get('CRM_URL','http://localhost:4173/').rstrip('/')+'/')
 for h in range(2):
  t.evaluate(f'login({h});enter(2)')
  for dep,rep in [(-1,-1),(1,-1),(0,2)]:
   for month in range(5):
    v=t.evaluate('''([d,i,m])=>{
     dept=d;who=i;month=m;draw()
     document.querySelector('.detailStack details').open=true
     const number=n=>Number(n.innerText.replace(/[^0-9]/g,''))
     const sections=[...document.querySelectorAll('.box')],panel=title=>sections.find(el=>el.querySelector('h2')?.textContent.startsWith(title))
     const totals=(title,index)=>Array.from(panel(title).querySelectorAll('tbody tr')).filter(tr=>tr.cells.length>1).reduce((a,tr)=>a+number(tr.cells[index]),0)
     const signed=number(document.querySelector('.num'))
     const leadSum=totals('Won deals',4),repSum=totals('Employee performance',6)
     const deptSum=i<0?totals('Department comparison',5):leadSum
     return [signed,leadSum,repSum,deptSum]
    }''',[dep,rep,month])
    assert len(set(v))==1,(h,month,dep,rep,v)
  print(h,'all 15 reports reconcile')
  for r in range(3):
   t.evaluate(f'enter({r})')
   for w in [1180,375]:
    t.set_viewport_size({'width':w,'height':805})
    for i in range(12):
     if r==0 and i==9:continue
     z=t.evaluate(f'''()=>{{navigate({i});return document.body.scrollWidth}}''')
     assert z<=w,(w,z,i,h,r)
   print('verified pages',h,r)
  print('storage',t.evaluate('Object.keys(localStorage).map(k=>localStorage.getItem(k).length)'))
 assert not errors,errors
 print('all passed')

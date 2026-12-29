from pathlib import Path
from base64 import b64encode
from json import loads,dumps
import os,re
os.chdir(Path(__file__).parent)
icons=loads(Path('icons.json').read_text())
code='\n'.join(Path(f+'.js').read_text() for f in ['stages','art','permissions','landing','access','auth','demo-accounts','model','ui','leads','fieldwork','daily','sales','campus-feed','playbook','invitations','google-calendar','meetings','insights','studio','calls','clock','attendance','presence','overview'])
names=set(re.findall(r"""['"]([a-z0-9-]+)['"]""",code))&icons.keys()
names.update('calendar-days chart-no-axes-combined panels-top-left video list-checks plus arrow-up-right chevron-right chevron-left users clock-3 calendar-clock arrow-right search layout-dashboard columns-3 list-filter phone-call layers calendar-plus circle-check activity monitor-up clock lock x menu check download chart-pie settings-2 circle-dot chevrons-up-down user-round arrow-up arrow-down trending-up presentation target building globe shield-check bell calendar-range user-round-check phone file-text wallet flag chart-column users-round coffee notebook-pen'.split())
def svg(nodes):
 return ''.join('<'+node+' '+' '.join(k+'="'+str(v)+'"' for k,v in props.items())+'/>' for node,props in nodes)
packed={k:svg(icons[k]) for k in sorted(names) if k in icons}
print('missing',names-set(packed))
style='\n'.join(Path(f+'.css').read_text() for f in ['style','studio','work','clarity','themes','playbook','daily','access','landing'])
for image in Path('backgrounds').glob('*.webp'):
    style=style.replace(image.as_posix(), 'data:image/webp;base64,'+b64encode(image.read_bytes()).decode())
for face in ('line','sans'):
    style=style.replace(face+'.woff2','data:font/woff2;base64,'+b64encode(Path(face+'.woff2').read_bytes()).decode())
font=b64encode(Path('outfit.woff2').read_bytes()).decode()
license='\n'.join(Path(f+'-license.txt').read_text() for f in ['lucide','outfit','geist'])
client_id=os.environ.get('GOOGLE_CLIENT_ID','')
if client_id and not re.fullmatch(r'[-a-zA-Z0-9]+\.apps\.googleusercontent\.com',client_id):
    raise ValueError('Expected the public web client ID, never a client secret')
out=f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AIVI · Revenue workspace</title>
<!-- {license} -->
<style>@font-face{{font-family:Outfit;src:url(data:font/woff2;base64,{font});font-weight:100 900;font-display:swap}}
{style}</style></head>
<body><div id="root"></div><dialog id="modal"></dialog><div id="toast" role="status"></div>
<script>const glyphs={dumps(packed)}
{code}
googleCalendar.configure(window.revenueGoogleClientId || {dumps(client_id)})
if (!googleCalendar.enabled() && location.hostname.endsWith('.vercel.app')) {{
  fetch('/api/calendar-config', {{cache:'no-store'}})
    .then(response => response.ok && response.json())
    .then(config => googleCalendar.configure(config?.clientId))
    .catch(() => {{ /* The CRM remains usable offline. */ }})
}}
boot()
</script></body></html>"""
Path("../docs").mkdir(exist_ok=True)
Path('../docs/index.html').write_text(out)
Path('../docs/Dashboard.html').write_text(out.replace('\nboot()\n</script>', '\nboot(true)\n</script>'))

# Mirror both entry points for GitHub Pages branches served from the root.
for entry in ("index.html", "Dashboard.html"):
    Path("..", entry).write_bytes(Path("../docs", entry).read_bytes())

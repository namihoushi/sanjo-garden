# 运行：python3 tests/robata-scene.py [输出目录]   （需要 playwright 和 chromium）
# 炉端（Claude，2026-12-12）：在正式页里
#   1. 山居图上有炉端这间屋，点它能「进入炉端」，近景背景是 assets/robata.svg；
#   2. 冬天两人在炉端时，近景里两人和猫都在，炉火有火苗、锅上有热气；连子窗里能看到雨雪（clip 在窗内）；
#   3. 冬夜没人时只有埋み火（没有火苗），夏天炉里是平整的灰；
#   4. 回到山居图正常；全程没有页面报错。
# 给了输出目录就把每个时刻的近景截图存下来（看图检查用）。只读：每次全新的浏览器上下文，不保留存档。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="robata"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='进入炉端');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
# put both brothers (and the cat) by the hearth for this test only; nothing is saved
SIT = '''()=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);
  for(const w of ['尊氏','直义'])h.actors[w]={id:'hearth',scene:'robata',status:'active',since:now,until:now+99,intent:'rest'};
  h.garden.cat={action:'sleep',scene:'robata',changed:now};paint();}'''
LOOK = '''()=>{const st=document.querySelector('main > svg'),bg=[...st.querySelectorAll(':scope > image')].find(i=>(i.getAttribute('href')||'').startsWith('assets/'));
  const shown=id=>{const n=document.getElementById(id);return !!n&&getComputedStyle(n).display!=='none'&&+getComputedStyle(n).opacity>0};
  const f=document.getElementById('closeFire'),d=n=>f&&f.querySelector(n)&&f.querySelector(n).style.display!=='none';
  const w=document.querySelector('#sceneWindow rect');
  return {scene:st.dataset.scene,href:bg&&bg.getAttribute('href'),bro:shown('bro'),tada:shown('tada'),cat:shown('cat'),
    fire:f&&+f.getAttribute('opacity'),flame:d('.cf-flame'),steam:d('.cf-steam'),ash:d('.cf-ash'),
    win:w&&[w.getAttribute('x'),w.getAttribute('y'),w.getAttribute('width'),w.getAttribute('height')].join(),
    snowClip:document.getElementById('snow')?.getAttribute('clip-path')||'',kind:garden().weather.kind}}'''

async def visit(b, when, sit, name):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=when)
    await pg.goto(URL); await pg.clock.run_for(3000)
    entered = await pg.evaluate(ENTER)
    if sit: await pg.evaluate(SIT)
    await pg.clock.run_for(2000); await pg.evaluate('paint()')
    info = await pg.evaluate(LOOK)
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await (await pg.query_selector('main > svg')).screenshot(path=os.path.join(OUT, f'robata-{name}.png'))
    await pg.click('.mountain-return button')
    back = await pg.evaluate('!SanjoMountain.indoor() && !document.querySelector(".mountain-shell").hidden')
    await ctx.close()
    return entered, info, back, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        entered, i, back, errs = await visit(b, '2026-12-12T14:00:00+09:00', True, 'winter-afternoon')
        print('  2026-12-12 14:00 冬日午后，两人在炉端：', i)
        check(entered == 'robata' and i['scene'] == 'robata' and i['href'] == 'assets/robata.svg', '从山居图进入炉端近景，背景是 robata.svg')
        check(i['bro'] and i['tada'] and i['cat'], '两人和猫都在近景里')
        check(i['fire'] == 1 and i['flame'] and i['steam'] and not i['ash'], '有人看火：火苗和锅上的热气都在')
        check(i['win'] == '60,62,190,150', '雨雪只落在连子窗里')
        check(back, '「返回山居全图」正常')
        check(not errs, '无页面报错 ' + str(errs))
        # 2027-02-01 is a snow day in the fixed weather (tests/ambient-shizuri.py uses the day after)
        entered, i, back, errs = await visit(b, '2027-02-01T10:00:00+09:00', True, 'snow-day')
        print('  2027-02-01 10:00：', i)
        check(i['kind'] != 'snow' or i['snowClip'] == 'url(#sceneWindow)', '下雪时雪 clip 在窗内（天气 ' + i['kind'] + '）')
        check(not errs, '无页面报错 ' + str(errs))
        entered, i, back, errs = await visit(b, '2026-12-12T22:00:00+09:00', False, 'winter-night')
        print('  2026-12-12 22:00 冬夜，没人：', i)
        check(not i['bro'] and not i['tada'] and not i['flame'] and not i['steam'] and not i['ash'], '冬夜没人：只有埋み火，没有火苗和热气')
        check(not errs, '无页面报错 ' + str(errs))
        entered, i, back, errs = await visit(b, '2027-07-10T14:00:00+09:00', False, 'summer')
        print('  2027-07-10 14:00 夏天：', i)
        check(i['ash'] and not i['flame'], '夏天炉塞ぎ：炉里是平整的灰')
        check(not errs, '无页面报错 ' + str(errs))
        await b.close()
    print('全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

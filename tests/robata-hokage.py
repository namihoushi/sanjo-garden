# 运行：python3 tests/robata-hokage.py [输出目录]   （需要 playwright 和 chromium）
# 炉の火影（Claude，2026-12-16）：炉端近景里炉火的光晕（.cf-glow）在夜色（#shade，multiply）之下，入夜后几乎看不见。
# 现在另加一层 #closeFirePool，screen 混合叠在 #shade 之上（做法同書斎の灯台）。检查
#   1. 冬夜没人的炉端：#closeFirePool 在 #shade 之上、screen 混合，是暗红的埋み火（cfPoolEmber），强度 .5，只落在炉坑一带；
#   2. 冬日午后两人围炉：白天不另加火影（0），原来的火苗、热气照旧；
#   3. 夏夜：炉里是灰，没有火影；
#   4. 离开炉端（夜里的廊下）：火影为 0；全程无页面报错。
#   5. 冬の宵は炉端（#294 之后，2026-12-24 补）：冬夜 19 时不注入作息，兄弟俩按 cast() 自然坐在炉端——
#      近景两人都在、火影是看火时的 cfPoolFire（.8，rx 260），有火苗；山居图上炉端的灯亮（.6×dark），寝所、廊下不亮；
#   6. 同一夜 21 时半进了寝所：炉端回到埋み火（.5），山居图炉端的灯熄。
# 给了输出目录就把近景截图存下来（含去掉火影的对照图，看图检查用）。只读：每次全新的浏览器上下文，不保留存档。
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
SIT = '''()=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);
  for(const w of ['尊氏','直义'])h.actors[w]={id:'hearth',scene:'robata',status:'active',since:now,until:now+99,intent:'rest'};paint();}'''
LOOK = '''()=>{const st=document.querySelector('main > svg'),P=document.getElementById('closeFirePool'),sh=document.getElementById('shade'),
  f=document.getElementById('closeFire'),d=n=>!!f&&!!f.querySelector(n)&&f.querySelector(n).style.display!=='none',kids=[...st.children];
  return {scene:st.dataset.scene,pool:P?+P.getAttribute('opacity'):-1,fill:P?P.getAttribute('fill'):'',rx:P?+P.getAttribute('rx'):0,
    blend:P?P.style.mixBlendMode:'',overShade:!!P&&!!sh&&kids.indexOf(P)>kids.indexOf(sh),shade:sh?+sh.getAttribute('opacity'):-1,
    flame:d('.cf-flame'),steam:d('.cf-steam'),ash:d('.cf-ash'),
    cast:SanjoMountainModel.cast(s,garden()).map(p=>p.zone+'/'+p.pose).join(','),
    people:['bro','tada'].filter(id=>{const e=document.getElementById(id);return !!e&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).opacity!=='0'}).length,
    lamp:(()=>{const cast=SanjoMountainModel.cast(s,garden()),sl=cast.every(p=>p.away||p.pose==='sleep');
      return SanjoMapLight.lampPlan(1,cast,sl)})()}}'''

async def visit(b, t, scene, sit, name):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=t)
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate("()=>{ if (window.SanjoMountain && SanjoMountain.indoor()) document.querySelector('.mountain-return button')?.click(); }")
    entered = await pg.evaluate(ENTER)
    if sit: await pg.evaluate(SIT)
    if scene != 'robata': await pg.evaluate('(sc)=>{SanjoPresentation.openScene(sc);paint();}', scene)
    await pg.clock.run_for(2000); await pg.evaluate('paint()')
    await pg.wait_for_timeout(1700)
    info = await pg.evaluate(LOOK)
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        svg = pg.locator('main > svg')
        await svg.screenshot(path=os.path.join(OUT, f'hokage-{name}.png'))
        await pg.evaluate("()=>{const P=document.getElementById('closeFirePool');if(P){P.style.transition='none';P.setAttribute('opacity',0)}}")
        await svg.screenshot(path=os.path.join(OUT, f'hokage-{name}-before.png'))
    await ctx.close()
    return entered, info, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        e, i, errs = await visit(b, '2026-12-12T22:00:00+09:00', 'robata', False, 'winter-night'); print('  冬夜 22 时，炉端没人：', i)
        check(e == 'robata' and i['scene'] == 'robata', '进入炉端近景')
        check(i['shade'] > .2 and i['overShade'] and i['blend'] == 'screen', f'火影叠在夜色之上，screen 混合（shade {i["shade"]}）')
        check(abs(i['pool'] - .5) < .01 and i['fill'] == 'url(#cfPoolEmber)' and i['rx'] == 150, f'埋み火：暗红、只在炉坑一带，强度 .5（{i["pool"]}）')
        check(not i['flame'] and not i['steam'], '没人看火：没有火苗和热气')
        check(not errs, '无页面报错 ' + str(errs))
        e, i, errs = await visit(b, '2026-12-12T14:00:00+09:00', 'robata', True, 'winter-afternoon'); print('  冬日 14 时，两人围炉：', i)
        check(i['pool'] == 0 and i['flame'] and i['steam'], f'白天不另加火影，火苗和热气照旧（{i["pool"]}）')
        check(not errs, '无页面报错 ' + str(errs))
        e, i, errs = await visit(b, '2027-07-10T22:00:00+09:00', 'robata', False, 'summer-night'); print('  夏夜 22 时：', i)
        check(i['pool'] == 0 and i['ash'], f'夏夜炉里是灰，没有火影（{i["pool"]}）')
        check(not errs, '无页面报错 ' + str(errs))
        e, i, errs = await visit(b, '2026-12-12T22:00:00+09:00', 'veranda', False, 'veranda-night'); print('  冬夜 22 时，廊下：', i)
        check(i['scene'] == 'veranda' and i['pool'] == 0, f'离开炉端后没有火影（{i["pool"]}）')
        check(not errs, '无页面报错 ' + str(errs))
        e, i, errs = await visit(b, '2026-12-24T19:00:00+09:00', 'robata', False, 'winter-evening'); print('  冬の宵 19 时，不注入作息：', i)
        check(i['cast'] == 'robata/sit,robata/sit' and i['people'] == 2, f'兄弟俩按 cast() 坐在炉端，近景两人都在（{i["cast"]}，{i["people"]}）')
        check(abs(i['pool'] - .8) < .01 and i['fill'] == 'url(#cfPoolFire)' and i['rx'] == 260 and i['flame'], f'看火的火影：cfPoolFire，强度 .8，有火苗（{i["pool"]}）')
        L = i['lamp']; check(L['robata'] == .6 and L['bedroom'] == 0 and L['veranda'] == 0, f'山居图：炉端亮，寝所、廊下不亮（{L}）')
        check(not errs, '无页面报错 ' + str(errs))
        e, i, errs = await visit(b, '2026-12-24T21:30:00+09:00', 'robata', False, 'winter-bedtime'); print('  同夜 21 时半：', i)
        check('robata' not in i['cast'] and abs(i['pool'] - .5) < .01 and i['fill'] == 'url(#cfPoolEmber)', f'进了寝所，炉端回到埋み火 .5（{i["cast"]}）')
        check(i['people'] == 0, f'近景炉端没人（{i["people"]}）')
        check(i['lamp']['robata'] == 0, f'山居图炉端的灯熄（{i["lamp"]}）')
        check(not errs, '无页面报错 ' + str(errs))
        await b.close()
    print('robata-hokage：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

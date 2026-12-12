# 运行：python3 tests/scenery-map.py   （需要 playwright 和 chromium）
# 山居图の景物（Claude，2026-12-12）：在正式页里检查
#   1. 景物层紧贴在山居图底图之上，霜雪层（.ml-frost）在它上面，房屋、人物也在它上面；烟和雁在屋顶之上、夜色之下；
#   2. 季节：2026-11-25 楓红、柿只留木守り、薄抽穗；2026-12-12 散り紅葉、木守り、枯れ尾花、冬菜；2027-04-01 山桜开花；
#   3. 炉端有人看火时屋顶冒烟，没人时不冒；雁只在寒露到清明的白天；
#   4. 没有页面报错。只读：每次全新的浏览器上下文，不保留存档。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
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

LOOK = '''() => { const m = document.getElementById('mountainView'), kids = [...m.children], i = n => kids.indexOf(n);
  const g = document.getElementById('mapScenery'), sky = document.getElementById('mapScenerySky');
  const cls = q => g.querySelector(q).getAttribute('class'), shown = n => getComputedStyle(n).display !== 'none';
  return { order: i(m.querySelector('image')) + 1 === i(g) && i(g) < i(m.querySelector('.ml-frost')) && i(g) < i(m.querySelector('#mountainRooms')) &&
             i(m.querySelector('#mountainRoofs')) < i(sky) && i(sky) < i(m.querySelector('#mountainLight')),
    hatake: cls('.sc-hatake'), kaki: cls('.sc-kaki'), susuki: cls('.sc-susuki'),
    momiji: [...g.querySelectorAll('.sc-momiji')].map(n => n.getAttribute('class')), sakura: [...g.querySelectorAll('.sc-sakura')].map(n => n.getAttribute('class')),
    smoke: shown(sky.querySelector('.sc-kemuri')), geese: shown(sky.querySelector('.sc-kari')), kind: garden().weather.kind } }'''
SIT = '''()=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);
  for(const w of ['尊氏','直义'])h.actors[w]={id:'hearth',scene:'robata',status:'active',since:now,until:now+99,intent:'rest'};paint();}'''

async def visit(b, when, sit=False):
    ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=when)
    await pg.goto(URL); await pg.clock.run_for(3000)
    away = await pg.evaluate('''()=>{const h=s.livingHistory;for(const w of ['尊氏','直义'])if(h.actors[w])h.actors[w].scene=h.actors[w].scene==='robata'?'veranda':h.actors[w].scene;paint();}''')
    if sit: await pg.evaluate(SIT)
    await pg.clock.run_for(2000); await pg.evaluate('paint()')
    info = await pg.evaluate(LOOK)
    await ctx.close()
    return info, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        i, e = await visit(b, '2026-11-25T13:00:00+09:00'); print('  2026-11-25', i)
        check(i['order'], '图层顺序：底图 → 景物 → 霜雪 / 房屋人物 → 屋顶 → 烟与雁 → 夜色')
        check('koyo' in i['momiji'][0] and 'kimori' in i['kaki'] and 'ho' in i['susuki'], '十一月下旬：楓红、柿叶落尽只留木守り、薄还是尾花')
        check(not e, '无页面报错 ' + str(e))
        i, e = await visit(b, '2026-12-12T13:00:00+09:00'); print('  2026-12-12', i)
        check('chiri' in i['momiji'][0] and 'kimori' in i['kaki'] and 'kare' in i['susuki'] and 'fuyu' in i['hatake'], '十二月中旬：散り紅葉、木守り、枯れ尾花、冬菜')
        check(not i['smoke'], '炉端没人：不冒烟')
        check(i['geese'] == (i['kind'] not in ('rain', 'snow')), '十二月白天有雁（雨雪天没有）')
        check(not e, '无页面报错 ' + str(e))
        i, e = await visit(b, '2026-12-12T13:00:00+09:00', True)
        check(i['smoke'], '炉端有人看火：屋顶冒烟')
        check(not e, '无页面报错 ' + str(e))
        i, e = await visit(b, '2027-04-01T13:00:00+09:00'); print('  2027-04-01', i)
        check(all('hana' in c for c in i['sakura']), '四月初山桜开花')
        check(not e, '无页面报错 ' + str(e))
        i, e = await visit(b, '2027-07-10T13:00:00+09:00'); print('  2027-07-10', i)
        check(not i['geese'] and not i['smoke'], '夏天没有雁，炉端不冒烟')
        check(not e, '无页面报错 ' + str(e))
        await b.close()
    print('全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

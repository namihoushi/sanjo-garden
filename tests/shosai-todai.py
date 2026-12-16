# 运行：python3 tests/shosai-todai.py [输出目录]   （需要 playwright 和 chromium）
# 書斎の灯台（Claude，2026-12-16）：夜里兄弟在书斋读书写字时，书桌右边的灯台点着，灯光落在书桌和两人脸上。检查
#   1. assets/study.svg 里画了灯台（#todai），灯碟在 589,279；
#   2. 夜里两人在书斋（s.pose='study'）：#closeLamp 全亮，只显示 .cl-study 的火苗；#closeLampPool 叠在 #shade 之上、screen 混合，
#      落在书桌一带（cx 545），强度 .9；
#   3. 白天的书斋：火苗、灯光都不亮；夜里在廊下：灯光不亮；
#   4. 寝所醒着时仍是原来的灯台（.cl-bedroom），灯光较弱（.45）；全程无页面报错。
# 给了输出目录就把近景截图存下来（看图检查用）。只读：每次全新的浏览器上下文，不保留存档。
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

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''
LOOK = '''()=>{const st=document.querySelector('main > svg'),L=document.getElementById('closeLamp'),P=document.getElementById('closeLampPool'),
  shown=c=>{const n=L.querySelector('.cl-'+c);return !!n&&n.style.display!=='none'};
  const kids=[...st.children],sh=document.getElementById('shade');
  return {scene:st.dataset.scene,lamp:+L.getAttribute('opacity'),study:shown('study'),bedroom:shown('bedroom'),
    pool:P?+P.getAttribute('opacity'):-1,cx:P?+P.getAttribute('cx'):null,blend:P?P.style.mixBlendMode:'',
    overShade:!!P&&!!sh&&kids.indexOf(P)>kids.indexOf(sh),shade:sh?+sh.getAttribute('opacity'):-1,
    cast:SanjoMountainModel.cast(s,garden()).map(c=>c.zone+'/'+c.pose)}}'''

async def visit(b, t, scene, setup):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=t)
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate("()=>{ if (window.SanjoMountain && SanjoMountain.indoor()) document.querySelector('.mountain-return button')?.click(); }")
    await pg.evaluate(ENTER)
    await pg.evaluate('''([scene,setup])=>{if(setup==='study'){s.pose='study';s.livingHistory.actors={};}
      SanjoPresentation.openScene(scene);paint();}''', [scene, setup])
    await pg.clock.run_for(2000); await pg.evaluate('paint()')
    await pg.wait_for_timeout(1400)
    info = await pg.evaluate(LOOK)
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'todai-{scene}-{t[11:13]}.png'))
    await ctx.close()
    return info, errs

async def main():
    svg = open(os.path.join(ROOT, 'assets', 'study.svg'), encoding='utf-8').read()
    check('id="todai"' in svg and 'M576 279h26l-5 10h-16Z' in svg, 'study.svg 里有灯台，灯碟在 589,279')
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        i, errs = await visit(b, '2026-12-18T20:00:00+09:00', 'study', 'study'); print('  书斋 20 时：', i)
        check(i['scene'] == 'study' and all(c.startswith('study/') for c in i['cast']), f'两人夜里在书斋（{i["cast"]}）')
        check(i['lamp'] == 1 and i['study'] and not i['bedroom'], f'书斋的灯台点着，只有书斋的火苗（{i["lamp"]}）')
        check(i['shade'] > .2 and i['overShade'] and i['blend'] == 'screen', f'灯光叠在夜色之上，screen 混合（shade {i["shade"]}）')
        check(abs(i['pool'] - .9) < .01 and i['cx'] == 545, f'灯光落在书桌一带，强度 .9（{i["pool"]}，cx {i["cx"]}）')
        check(not errs, '无页面报错 ' + str(errs))
        i, errs = await visit(b, '2026-12-18T14:00:00+09:00', 'study', 'study'); print('  书斋 14 时：', i)
        check(i['scene'] == 'study' and i['lamp'] == 0 and i['pool'] == 0, f'白天的书斋不点灯（{i["lamp"]} / {i["pool"]}）')
        check(not errs, '无页面报错 ' + str(errs))
        i, errs = await visit(b, '2026-12-18T19:30:00+09:00', 'veranda', 'none'); print('  廊下 19:30：', i)
        check(i['scene'] == 'veranda' and i['lamp'] == 0 and i['pool'] == 0, f'夜里在廊下：没有灯台的灯光（{i["lamp"]} / {i["pool"]}）')
        check(not errs, '无页面报错 ' + str(errs))
        i, errs = await visit(b, '2026-12-18T21:30:00+09:00', 'bedroom', 'none'); print('  寝所 21:30：', i)
        check(i['scene'] == 'bedroom' and i['lamp'] == 1 and i['bedroom'] and not i['study'], f'寝所醒着：原来的灯台（{i["lamp"]}）')
        check(abs(i['pool'] - .45) < .01 and i['cx'] == 640, f'寝所的灯光较弱（{i["pool"]}）')
        check(not errs, '无页面报错 ' + str(errs))
        await b.close()
    print('shosai-todai：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

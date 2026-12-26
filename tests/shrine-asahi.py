# 运行：python3 tests/shrine-asahi.py [输出目录]   （需要 playwright 和 chromium）
# 連子窓の朝日（Claude，2026-12-26）：小佛堂近景里，晴天阳光穿过南墙的连子窗，在地板上落下格子光（map-light.js madoHi）。
#   1. 冬至前后晴天 8:30：.cs-hi 有格子、可见，且画在人物之下（closeShrine 在 #bro/#tada 之前）；
#   2. 同日 12:00 也有格子光、离墙更近；夏至正午（高日被檐挡住）、阴天、夜里都没有；
#   3. 无页面报错。只读：全新的浏览器上下文，不保留存档。可选输出目录里存截图。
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

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="shrine"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='进入小佛堂');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
LOOK = '''([iso, kind]) => { const ms = Date.parse(iso);
  garden = () => { const g = Env.at(ms); return kind ? { ...g, weather: { ...g.weather, kind } } : g; }; paint();
  const st = document.querySelector('main > svg'), hi = document.querySelector('#closeShrine .cs-hi'), cs = document.getElementById('closeShrine');
  const kids = [...st.children], g = garden();
  const ys = hi ? [...hi.querySelectorAll('path')].map(p => +p.getAttribute('d').split('L')[0].split(' ')[1]) : [];
  return { scene: st.dataset.scene, has: !!hi, n: hi ? hi.children.length : 0, op: hi ? +hi.getAttribute('opacity') : 0,
    shown: cs ? +cs.getAttribute('opacity') : 0, under: !!cs && ['bro', 'tada'].every(id => kids.indexOf(cs) < kids.indexOf(document.getElementById(id))),
    nearY: ys.length ? Math.min(...ys) : 0, alt: +g.sun.alt.toFixed(1), az: +g.sun.az.toFixed(0) }; }'''

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(2500)
        check(await pg.evaluate(ENTER) == 'shrine', '进入小佛堂近景')
        await pg.wait_for_timeout(500)
        res = {}
        for lab, iso, kind in [('冬8:30', '2026-12-18T08:30:00+09:00', 'clear'), ('冬12:00', '2026-12-18T12:00:00+09:00', 'clear'),
                               ('夏12:00', '2027-06-18T12:00:00+09:00', 'clear'), ('冬9:00阴', '2026-12-18T09:00:00+09:00', 'cloudy'),
                               ('冬21:00', '2026-12-18T21:00:00+09:00', 'clear')]:
            r = await pg.evaluate(LOOK, [iso, kind]); res[lab] = r
            print(f'  {lab}: 日{r["alt"]}°/{r["az"]}° 格子 {r["n"]} 不透明 {r["op"]} 近边 y {r["nearY"]}')
            if OUT:
                os.makedirs(OUT, exist_ok=True); await pg.wait_for_timeout(1700)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'asahi-{lab}.png'))
        w, n = res['冬8:30'], res['冬12:00']
        check(w['scene'] == 'shrine' and w['has'] and w['n'] >= 5 and w['op'] > .2 and w['shown'] == 1, '冬晴 8:30：地板上有格子光')
        check(w['under'], '格子光画在兄弟俩之下')
        check(n['n'] == 20 and n['nearY'] < w['nearY'], '冬晴正午：二十格，离墙更近')
        for lab in ['夏12:00', '冬9:00阴', '冬21:00']:
            check(res[lab]['op'] == 0, f'{lab}：没有格子光')
        check(not errs, '无页面报错 ' + str(errs))
        await b.close()
    print('FAIL' if fails else 'PASS', fails)
    sys.exit(1 if fails else 0)
asyncio.run(main())

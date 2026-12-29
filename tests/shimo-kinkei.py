# 运行：python3 tests/shimo-kinkei.py [输出目录]   （需要 playwright 和 chromium）
# 近景の霜（Claude，2026-12-29）：山居图在晴朗的冬日清晨地面泛白（map-light.js frost()），溪边、松径近景的地面却一直是
# 绿的。现在两处近景的地面（csYukiNiwa-* mask：流水和前景松树除外）加一层薄胡粉和细霜粒，强度 SHIMO × frost()。
# 在真实 Chromium 里检查（一月，两种画风）：
#   1. 前一天晴、今天晴：6 时霜层 .9，太阳升高后渐化（8 时 0–.9 之间），10 时半 0；阴天、雨天、雪后放晴为 0；mask 正确；
#   2. 6 时地面（路左草地）比藏起霜层时亮（≥4%），溪水区域不变（流水不结霜）；
#   3. 无页面报错。给了输出目录就存霜晨截图。
# 只读：全新的浏览器上下文，不写存档。
import asyncio, functools, http.server, os, re, sys, threading
from io import BytesIO
from playwright.async_api import async_playwright
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
FIND = re.search(r"FIND = '''(.*?)'''", open(os.path.join(ROOT, 'tests', 'light-review.py'), encoding='utf8').read(), re.S).group(1)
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

STATE = '''(([ms, room]) => { garden = () => Env.at(ms); paint(); const cs = document.getElementById('closeSun');
  const e = cs.querySelector('.cs-shimo-' + room);
  return { scene: document.querySelector('main > svg').dataset.scene, weather: Env.at(ms).weather.kind,
    shimo: e && e.style.display !== 'none' ? +e.getAttribute('opacity') * +cs.getAttribute('opacity') : -1, mask: e && e.getAttribute('mask') } })'''
SX = 860 / 800
async def shot(pg):
    return Image.open(BytesIO(await pg.locator('main > svg').screenshot())).convert('RGB')
def luma(im, box):
    x0, y0, x1, y1 = [round(v * SX) for v in box]
    px = list(im.convert('L').crop((x0, y0, x1, y1)).tobytes()); return sum(px) / len(px)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            style = '团子' if dango else '绘卷'
            ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
            await ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(URL); await pg.wait_for_timeout(1500)
            await pg.evaluate("()=>{ if (window.SanjoMountain && SanjoMountain.indoor()) document.querySelector('.mountain-return button')?.click(); }")
            await pg.wait_for_timeout(300)
            if dango: await pg.evaluate("document.querySelector('.mountain-zoom button').click()")
            entered = await pg.evaluate('''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');if(!r)return false;
              r.dispatchEvent(new MouseEvent('click',{bubbles:true}));const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);
              if(!b)return false;b.click();return document.body.classList.contains('mountain-indoor')})()''')
            check(entered, f'{style}：进入近景')
            days = {k: await pg.evaluate(FIND, ['2027-01-05', k, 0]) for k in ('frost', 'cloudy', 'rain', 'yukiake')}
            for room, name in (('stream', '溪边'), ('pines', '松径')):
                await pg.evaluate(f'SanjoPresentation.openScene("{room}")')
                f6, f8, f105 = [await pg.evaluate(STATE, [days['frost'] + h * 3600e3, room]) for h in (6, 8, 10.5)]
                others = {k: (await pg.evaluate(STATE, [days[k] + 6 * 3600e3, room]))['shimo'] for k in ('cloudy', 'rain', 'yukiake')}
                check(f6['scene'] == room and f6['weather'] == 'clear' and f6['shimo'] == .9 and 0 < f8['shimo'] < .9 and f105['shimo'] == 0 and
                      all(v == 0 for v in others.values()) and f6['mask'] == f'url(#csYukiNiwa-{room})',
                      f'{style} {name}：霜 6时 {f6["shimo"]} 8时 {f8["shimo"]} 10时半 {f105["shimo"]}；阴/雨/雪后 {list(others.values())}；mask {f6["mask"]}')
                freeze = await pg.add_style_tag(content='*{animation-play-state:paused!important}#rain,#snow,#tada,#bro,#cat{visibility:hidden!important}#closeSun{transition:none!important}')
                await pg.evaluate(STATE, [days['frost'] + 6 * 3600e3, room]); await pg.wait_for_timeout(400)
                on = await shot(pg)
                if OUT: os.makedirs(OUT, exist_ok=True); on.save(os.path.join(OUT, f'shimo-{room}-{"dango" if dango else "emaki"}.png'))
                await pg.evaluate(f"document.querySelector('#closeSun .cs-shimo-{room}').style.visibility='hidden'"); await pg.wait_for_timeout(100)
                off = await shot(pg)
                if OUT: off.save(os.path.join(OUT, f'shimo-{room}-{"dango" if dango else "emaki"}-off.png'))
                await pg.evaluate(f"document.querySelector('#closeSun .cs-shimo-{room}').style.visibility=''")
                if OUT:
                    await pg.evaluate(STATE, [days['frost'] + 8 * 3600e3, room]); await pg.wait_for_timeout(200)
                    (await shot(pg)).save(os.path.join(OUT, f'shimo-{room}-{"dango" if dango else "emaki"}-8.png'))
                await freeze.evaluate('e => e.remove()')
                grass = (120, 290, 220, 320) if room == 'stream' else (40, 320, 110, 350)
                d = luma(on, grass) / luma(off, grass) - 1
                msg = f'{style} {name}：霜晨地面变亮 {d:.3f}'
                ok = d >= .04
                if room == 'stream':
                    water = (600, 300, 700, 330); dw = abs(1 - luma(on, water) / luma(off, water)); ok = ok and dw < .005; msg += f'，溪水 {dw:.4f}'
                check(ok, msg)
            check(not errs, f'{style}：无页面报错 {errs}')
            await ctx.close()
    print('全部通过' if not fails else f'{fails} 项不通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

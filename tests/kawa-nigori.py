# 运行：python3 tests/kawa-nigori.py [输出目录]   （需要 playwright 和 chromium）
# 雨後の濁り川（Claude，2026-12-29）：雨天和雨后第二天，溪边近景的溪水一直和平日一样清。山溪汇整面山坡的雨水，
# 比土路和水洼干得更慢：map-light.js 在溪水上（csMizuwa-stream：三块石头除外）叠一层半透明黄土色（不用 multiply：乘在群青上只会变暗），
# 石头上游（右侧）几道白色水花。雨天全强度，白天夜里都有；雨后放晴约 10 时开始变清、17 时清，阴天晚 4 小时；积雪时不画。
# 在真实 Chromium 里检查（冬日，两种画风）：
#   1. 雨天白天、雨夜：.cs-nigori-stream 为 1；晴、阴、雪天为 0；
#   2. 雨后放晴 8 时 1、13 时在 0 和 1 之间、18 时 0；雨后阴天 18 时 >0、22 时 0；
#   3. 雨后 8 时溪水比把这层藏起来时更偏黄土（R−B 增加 ≥8，且不变暗），三块石头上不变；
#   4. 松径近景不显示这层；
#   5. 无页面报错。
# 只读：全新的浏览器上下文，不写存档。给了输出目录就存截图。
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

STATE = '''(([ms]) => { garden = () => Env.at(ms); paint(); const cs = document.getElementById('closeSun'), e = cs.querySelector('.cs-nigori-stream');
  return { scene: document.querySelector('main > svg').dataset.scene, weather: Env.at(ms).weather.kind,
    op: e.style.display === 'none' ? -1 : +e.getAttribute('opacity') * +cs.getAttribute('opacity') } })'''
SX = 860 / 800
async def shot(pg):
    return Image.open(BytesIO(await pg.locator('main > svg').screenshot())).convert('RGB')
def rb(im, box):
    x0, y0, x1, y1 = [round(v * SX) for v in box]
    px = im.crop((x0, y0, x1, y1)).tobytes(); n = len(px) // 3; return sum(px[3 * i] - px[3 * i + 2] for i in range(n)) / n
def luma(im, box):
    x0, y0, x1, y1 = [round(v * SX) for v in box]
    px = im.convert('L').crop((x0, y0, x1, y1)).tobytes(); return sum(px) / len(px)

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
            days = {k: await pg.evaluate(FIND, ['2027-01-05', k, 0]) for k in ('clear', 'cloudy', 'rain', 'snow', 'ameake', 'ameake-kumori')}
            await pg.evaluate('SanjoPresentation.openScene("stream")')
            at = lambda k, h: pg.evaluate(STATE, [days[k] + h * 3600e3])
            r10, r22 = await at('rain', 10.5), await at('rain', 22)
            others = {k: (await at(k, 10.5))['op'] for k in ('clear', 'cloudy', 'snow')}
            check(r10['scene'] == 'stream' and r10['weather'] == 'rain' and r10['op'] == 1 and r22['op'] == 1 and all(v == 0 for v in others.values()),
                  f'{style} 溪边：雨天 {r10["op"]} 雨夜 {r22["op"]}；晴/阴/雪 {others}')
            c8, c13, c18, k18, k22 = await at('ameake', 8), await at('ameake', 13), await at('ameake', 18), await at('ameake-kumori', 18), await at('ameake-kumori', 22)
            check(c8['weather'] == 'clear' and c8['op'] == 1 and 0 < c13['op'] < 1 and c18['op'] == 0 and k18['weather'] == 'cloudy' and k18['op'] > 0 and k22['op'] == 0,
                  f'{style} 溪边雨后：晴 8时 {c8["op"]} 13时 {c13["op"]} 18时 {c18["op"]}；阴 18时 {k18["op"]} 22时 {k22["op"]}')
            freeze = await pg.add_style_tag(content='*{animation-play-state:paused!important}#closeSun{transition:none!important}#tada,#bro,#cat{visibility:hidden!important}')
            await at('ameake', 8); await pg.wait_for_timeout(400)
            on = await shot(pg)
            await pg.evaluate("document.querySelector('#closeSun .cs-nigori-stream').style.visibility='hidden'"); await pg.wait_for_timeout(100)
            off = await shot(pg)
            await pg.evaluate("document.querySelector('#closeSun .cs-nigori-stream').style.visibility=''")
            water = (600, 340, 700, 380)
            dw = rb(on, water) - rb(off, water); dl = luma(on, water) - luma(off, water)
            stones = [(440, 350, 510, 380), (670, 292, 705, 300), (200, 362, 290, 380)]
            ds = [abs(rb(on, s) - rb(off, s)) for s in stones]
            check(dw >= 8 and dl >= 0 and all(d < 1 for d in ds), f'{style} 溪边雨后 8时：溪水 R−B +{dw:.1f} 亮度 {dl:+.1f}；石头 {[round(d, 2) for d in ds]}')
            if OUT:
                os.makedirs(OUT, exist_ok=True); on.save(os.path.join(OUT, f'nigori-stream-{"dango" if dango else "emaki"}.png'))
                off.save(os.path.join(OUT, f'nigori-off-{"dango" if dango else "emaki"}.png'))
            await freeze.evaluate('e => e.remove()')
            await pg.evaluate('SanjoPresentation.openScene("pines")')
            pn = await at('ameake', 8)
            check(pn['scene'] == 'pines' and pn['op'] == -1, f'{style} 松径：不显示濁り层 {pn["op"]}')
            check(not errs, f'{style}：无页面报错 {errs}')
            await ctx.close()
    print('全部通过' if not fails else f'{fails} 项不通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

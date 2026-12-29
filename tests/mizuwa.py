# 运行：python3 tests/mizuwa.py [输出目录]   （需要 playwright 和 chromium）
# 雨の水輪・濡れ道（Claude，2026-12-28）：雨天溪边近景的水面一直是平的，松径的土路和晴天一样淡。现在 map-light.js
#（MIZUWA）在雨天（kumori().wet，白天夜里都有，和廊下的濡れ縁、雨落ち一样；地上积雪时不画）：
#   溪边：水面上一圈圈小水轮张开又淡去（三块石头遮掉，越近越大）；
#   松径：土路压成湿土色，路上三处浅水洼映出灰天，水洼里也有水轮。
# 在真实 Chromium 里检查（冬日，两种画风）：
#   1. 雨天白天、雨夜：水轮层 .7、湿路层 1；阴天、晴天、雪天为 0；mask 正确；水轮 12 个、水洼 3 个；
#   2. 雨天松径土路比把湿路层藏起来时暗（≥5%），路外草地不变；
#   3. 溪边三块石头上不画水轮（石头区域像素与藏起水轮层时相同）；
#   4. prefers-reduced-motion: reduce 时水轮不动画；
#   5. 无页面报错。
#   6. 雨上がり（2026-12-28 晚）：前日下雨、今天晴或阴时，松径的湿路和水洼留着，晴天约 12 时路干、14 时水洼干，阴天晚 4 小时；没有水轮。
#   7. 水溜まりの照り（2026-12-29）：雨后放晴时每个水洼上一道浅色天光（.cs-nure-teri .85），阴天 0。
#   8. 松の露（2026-12-29）：雨后放晴的早上，近景松树（溪边 1 棵、松径 4 棵）每片针叶团下沿挂几颗小水珠（.cs-tsuyu-*），
#      8 时 1、约 11 时干；阴天、雨天、平常晴天为 0；画在松树那里（水珠层比藏起时亮）。
# 比较像素时藏起人物和猫（2026-12-29：人物走到松径土路的取样区上，曾让第 2 项随时间时过时不过）。
# 只读：全新的浏览器上下文，不写存档。给了输出目录就存雨天截图。
import asyncio, functools, http.server, os, re, sys, threading
from io import BytesIO
from playwright.async_api import async_playwright
from PIL import Image, ImageChops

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
  const op = sel => { const e = cs.querySelector(sel); return e && e.style.display !== 'none' ? +e.getAttribute('opacity') * +cs.getAttribute('opacity') : -1 };
  const mz = cs.querySelector('.cs-mizuwa-' + room), r = mz && mz.querySelector('.cs-mizuwa-ring');
  return { scene: document.querySelector('main > svg').dataset.scene, weather: Env.at(ms).weather.kind, mizuwa: op('.cs-mizuwa-' + room),
    nure: room === 'pines' ? op('.cs-nure-pines') : null, mask: mz && mz.getAttribute('mask'), rings: mz ? mz.querySelectorAll('.cs-mizuwa-ring').length : 0,
    puddles: cs.querySelectorAll('.cs-nure-pines ellipse').length, anim: r ? getComputedStyle(r).animationName : null } })'''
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
            days = {k: await pg.evaluate(FIND, ['2027-01-05', k, 0]) for k in ('clear', 'cloudy', 'rain', 'snow')}
            for room, name in (('stream', '溪边'), ('pines', '松径')):
                await pg.evaluate(f'SanjoPresentation.openScene("{room}")')
                st = {k: await pg.evaluate(STATE, [days[k] + 10.5 * 3600e3, room]) for k in days}
                night = await pg.evaluate(STATE, [days['rain'] + 22 * 3600e3, room])
                r = st['rain']
                ok = (all(v['scene'] == room for v in st.values()) and r['weather'] == 'rain' and r['mizuwa'] == .7 and night['mizuwa'] == .7 and
                      all(st[k]['mizuwa'] == 0 for k in ('clear', 'cloudy', 'snow')) and r['mask'] == f'url(#csMizuwa-{room})')
                if room == 'pines': ok = ok and r['nure'] == 1 and night['nure'] == 1 and all(st[k]['nure'] == 0 for k in ('clear', 'cloudy', 'snow')) and r['puddles'] == 3 and r['rings'] == 3
                else: ok = ok and r['rings'] == 12
                check(ok, f'{style} {name}：水轮 雨{r["mizuwa"]} 雨夜{night["mizuwa"]} 阴{st["cloudy"]["mizuwa"]} 晴{st["clear"]["mizuwa"]} 雪{st["snow"]["mizuwa"]}'
                          f'；湿路 {r["nure"]}；水轮 {r["rings"]} 个；水洼 {r["puddles"]}；mask {r["mask"]}；动画 {r["anim"]}')
                check(r['anim'] == 'csMizuwa', f'{style} {name}：水轮有动画 {r["anim"]}')
                # 比较时停住动画、藏起雨丝
                freeze = await pg.add_style_tag(content='*{animation-play-state:paused!important}#rain,#snow,#tada,#bro,#cat{visibility:hidden!important}.cs-mizuwa-ring{animation:none!important;transform:scale(.8)!important;opacity:1!important}#closeSun{transition:none!important}')
                await pg.evaluate(STATE, [days['rain'] + 10.5 * 3600e3, room]); await pg.wait_for_timeout(400)
                on = await shot(pg)
                if OUT: os.makedirs(OUT, exist_ok=True); on.save(os.path.join(OUT, f'mizuwa-{room}-{"dango" if dango else "emaki"}.png'))
                if room == 'pines':
                    await pg.evaluate("document.querySelector('#closeSun .cs-nure-pines').style.visibility='hidden'"); await pg.wait_for_timeout(100)
                    off = await shot(pg)
                    await pg.evaluate("document.querySelector('#closeSun .cs-nure-pines').style.visibility=''")
                    road, grass = (400, 300, 470, 330), (40, 300, 110, 330)  # 路的中段（避开水洼）；路左边的草地
                    d = 1 - luma(on, road) / luma(off, road); dg = abs(1 - luma(on, grass) / luma(off, grass))
                    check(d >= .05 and dg < .01, f'{style} 松径：雨天土路变暗 {d:.3f}，草地 {dg:.4f}')
                else:
                    await pg.evaluate("document.querySelector('#closeSun .cs-mizuwa-stream').style.visibility='hidden'"); await pg.wait_for_timeout(100)
                    off = await shot(pg)
                    await pg.evaluate("document.querySelector('#closeSun .cs-mizuwa-stream').style.visibility=''")
                    stones = [(430, 330, 520, 380), (660, 290, 720, 300), (200, 360, 300, 380)]  # 宋玉石、右边小石、左边平石（舞台坐标）
                    # 画面里还有别的细小动态（人物、水纹），只数明显变亮的像素（水轮是浅色细线）
                    def bright(bx):
                        a = on.convert('L').crop(tuple(round(v * SX) for v in bx)).tobytes(); c = off.convert('L').crop(tuple(round(v * SX) for v in bx)).tobytes()
                        return sum(1 for x, y in zip(a, c) if x - y > 25)
                    diff = [bright(bx) for bx in stones]; water = bright((560, 250, 800, 440))
                    check(all(x == 0 for x in diff) and water > 200, f'{style} 溪边：石头上无水轮 {diff}；水面水轮像素 {water}')
                await freeze.evaluate('e => e.remove()')
                if room == 'pines':
                    # 雨上がり：前日下雨、今天晴/阴——土路和水洼留着慢慢干，水轮不画
                    ake = {k: await pg.evaluate(FIND, ['2027-01-05', k, 0]) for k in ('ameake', 'ameake-kumori')}
                    MICHI = "+document.querySelector('#closeSun .cs-nure-michi').getAttribute('opacity')"
                    async def at(k, h):
                        s = await pg.evaluate(STATE, [ake[k] + h * 3600e3, room]); s['michi'] = await pg.evaluate(MICHI); return s
                    c7, c11, c15, k15, k19 = await at('ameake', 7), await at('ameake', 11), await at('ameake', 15), await at('ameake-kumori', 15), await at('ameake-kumori', 19)
                    check(c7['weather'] == 'clear' and c7['nure'] == 1 and c7['michi'] == .28 and c7['mizuwa'] == 0 and
                          0 < c11['nure'] < 1 and c11['michi'] < .28 * c11['nure'] and c15['nure'] == 0 and
                          k15['weather'] == 'cloudy' and k15['nure'] > 0 and k15['mizuwa'] == 0 and k19['nure'] == 0,
                          f'{style} 松径雨后：晴 7时 {c7["nure"]}/{c7["michi"]} 11时 {c11["nure"]}/{c11["michi"]} 15时 {c15["nure"]}；阴 15时 {k15["nure"]} 19时 {k19["nure"]}；水轮 {c7["mizuwa"]}')
                    # 水溜まりの照り（2026-12-29）：放晴后水洼上一道浅色天光，阴天不画
                    TERI = "+document.querySelector('#closeSun .cs-nure-teri').getAttribute('opacity')"
                    await at('ameake', 9); t9 = await pg.evaluate(TERI); await at('ameake-kumori', 15); tk = await pg.evaluate(TERI)
                    check(t9 == .85 and tk == 0, f'{style} 松径雨后水洼照り：晴 9时 {t9}；阴 15时 {tk}')
                # 松の露（2026-12-29）：雨后放晴的早上松针下挂水珠，阴天、雨天、平常晴天不画
                ake = {k: await pg.evaluate(FIND, ['2027-01-05', k, 0]) for k in ('ameake', 'ameake-kumori')}
                TSUYU = f"+document.querySelector('#closeSun .cs-tsuyu-{room}').getAttribute('opacity')*+document.getElementById('closeSun').getAttribute('opacity')"
                async def tsuyu(ms):
                    await pg.evaluate(STATE, [ms, room]); return await pg.evaluate(TSUYU)
                tv = [await tsuyu(ake['ameake'] + h * 3600e3) for h in (8, 9.5, 11.5)]
                tk, tr, tc = await tsuyu(ake['ameake-kumori'] + 8 * 3600e3), await tsuyu(days['rain'] + 8 * 3600e3), await tsuyu(days['clear'] + 8 * 3600e3)
                n = await pg.evaluate(f"document.querySelectorAll('#closeSun .cs-tsuyu-{room} ellipse').length")
                check(tv[0] == 1 and 0 < tv[1] < 1 and tv[2] == 0 and tk == 0 and tr == 0 and tc == 0 and n == 9 * (1 if room == 'stream' else 4),
                      f'{style} {name}松の露：晴 8时 {tv[0]} 9时半 {tv[1]} 11时半 {tv[2]}；阴 {tk}；雨 {tr}；平常晴 {tc}；水珠 {n} 颗')
                freeze = await pg.add_style_tag(content='#rain,#snow,#tada,#bro,#cat{visibility:hidden!important}#closeSun{transition:none!important}')
                await pg.evaluate(STATE, [ake['ameake'] + 8 * 3600e3, room]); await pg.wait_for_timeout(300)
                on = await shot(pg)
                await pg.evaluate(f"document.querySelector('#closeSun .cs-tsuyu-{room}').style.visibility='hidden'"); await pg.wait_for_timeout(100)
                off = await shot(pg)
                await pg.evaluate(f"document.querySelector('#closeSun .cs-tsuyu-{room}').style.visibility=''")
                await freeze.evaluate('e => e.remove()')
                lit = sum(1 for x, y in zip(on.convert('L').tobytes(), off.convert('L').tobytes()) if x - y > 40)
                check(lit > 40, f'{style} {name}松の露：水珠亮像素 {lit}')
                if room == 'pines' and OUT:
                        await pg.evaluate(STATE, [ake['ameake'] + 8 * 3600e3, room]); await pg.wait_for_timeout(1500)
                        (await shot(pg)).save(os.path.join(OUT, f'amaato-pines-{"dango" if dango else "emaki"}.png'))
            check(not errs, f'{style}：无页面报错 {errs}')
            await ctx.close()
        # 4. reduced motion
        ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block', reduced_motion='reduce')
        await ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
        pg = await ctx.new_page(); await pg.goto(URL); await pg.wait_for_timeout(1500)
        an = await pg.evaluate("()=>{const r=document.querySelector('#closeSun .cs-mizuwa-ring');return r&&getComputedStyle(r).animationName}")
        check(an == 'none', f'减少动态：水轮不动画 {an}')
        await ctx.close()
    print('全部通过' if not fails else f'{fails} 项不通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

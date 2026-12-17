# 运行：python3 tests/tsuki-hito.py [截图目录]
# 月白・雪明かりは人に被らない（Claude，2026-12-17）：近景的月白层（closeMoonPool）和雪光层（closeYukiPool）叠在夜色之上，
# 以前也叠在人物身上，望夜溪边、松径的人像蒙了一层乳白（黑衣变灰）。现在用 ctHito 把人物剪影挖掉，溪边、松径的月白
# 另挖掉前景松（csTsukiNiwa-*）。这里在望夜（晴）和雪夜实际截图，比较这两层开、关时人物和地面的平均颜色。
import asyncio, functools, http.server, io, os, sys, threading
from PIL import Image, ImageStat
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''
# 望夜：晴、旧历 15 日、22 时；雪夜：下雪的日子 22 时
FIND = '''([kind]) => { let t = Date.parse('2026-12-18T12:00:00+09:00');
  for (let i = 0; i < 800; i++, t += 864e5) { const g = Env.at(t), w = g.weather.kind;
    if (kind === 'full' ? w === 'clear' && g.lunar.day === 15 : w === 'snow') return Date.parse(g.date + 'T22:00:00+09:00'); }
  return null; }'''
BOX = '''(id) => { const st = document.querySelector('main > svg').getBoundingClientRect(), r = document.getElementById(id).getBoundingClientRect();
  return [r.left - st.left, r.top - st.top, r.right - st.left, r.bottom - st.top]; }'''
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)
def mean(im, box):
    return sum(ImageStat.Stat(im.crop(tuple(round(v) for v in box))).mean) / 3
def inner(b):  # the chest of a figure's box: robe only, not the air around the head or between the legs
    w, h = b[2] - b[0], b[3] - b[1]
    return [b[0] + w * .3, b[1] + h * .35, b[2] - w * .3, b[3] - h * .35]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.clock.install(time='2026-12-20T12:00:00+09:00')
        await pg.goto(URL); await pg.clock.run_for(3000)
        await pg.evaluate("()=>{ if (window.SanjoMountain && SanjoMountain.indoor()) document.querySelector('.mountain-return button')?.click(); }")
        await pg.evaluate(ENTER)
        # #closeSun（积雪层所在）也去掉 2 秒渐变：雪夜积雪层更白之后，渐变中途截图会把雪光的差抵消
        await pg.add_style_tag(content='#closeYukiPool,#closeMoonPool,#closeSun{transition:none!important}#tada,#bro{transition:none!important;opacity:1!important}.breath{animation:none!important}')
        full, snow = await pg.evaluate(FIND, ['full']), await pg.evaluate(FIND, ['snow'])
        check(full is not None and snow is not None, '找到望夜和雪夜')
        for kind, ms, pool, rooms in [('望夜', full, 'closeMoonPool', ['stream', 'pines', 'veranda']), ('雪夜', snow, 'closeYukiPool', ['stream', 'pines', 'veranda'])]:
            for room in rooms:
                await pg.evaluate('(r)=>{s.pose="walk";s.livingHistory.actors={};s.away={};SanjoPresentation.openScene(r);}', room)
                await pg.clock.run_for(2500)
                op = await pg.evaluate(f'(ms)=>{{garden=()=>Env.at(ms);paint();return +document.getElementById("{pool}").getAttribute("opacity")}}', ms)
                mask = await pg.evaluate(f'()=>[document.getElementById("{pool}").getAttribute("mask"),document.querySelector("#{pool} > g").getAttribute("mask")]')
                shots = []
                # the game's own paint keeps resetting the opacity attribute, so the layer is switched off by style
                for v in ['', 'hidden']:
                    await pg.evaluate(f'(v)=>document.getElementById("{pool}").style.visibility=v', v)
                    await pg.wait_for_timeout(400)
                    shots.append(Image.open(io.BytesIO(await pg.locator('main > svg').screenshot())).convert('RGB'))
                await pg.evaluate(f'()=>document.getElementById("{pool}").style.visibility=""')
                if OUT:
                    os.makedirs(OUT, exist_ok=True); shots[0].save(os.path.join(OUT, f'{room}-{pool}.png')); shots[1].save(os.path.join(OUT, f'{room}-{pool}-off.png'))
                whole = mean(shots[0], [0, 0, *shots[0].size]) - mean(shots[1], [0, 0, *shots[1].size])
                figs = [max(abs(mean(shots[0], inner(bx)) - mean(shots[1], inner(bx))) for bx in [await pg.evaluate(BOX, i)]) for i in ['tada', 'bro']]
                print(f'  {kind} {room}：层 {op:.2f} 遮罩 {mask}；整幅亮 {whole:.1f}，人物 {figs[0]:.1f} / {figs[1]:.1f}')
                check(op > .05 and whole > .5, f'{kind} {room}：{pool} 有效（整幅亮了 {whole:.1f}）')
                check(mask[1] == 'url(#ctHito)', f'{kind} {room}：层里套 ctHito')
                check(max(figs) < 1.5, f'{kind} {room}：尊氏、直义身上没有叠上这一层（{max(figs):.1f}）')
                if kind == '望夜' and room in ('stream', 'pines'):
                    check(mask[0] == f'url(#csTsukiNiwa-{room})', f'{room}：月白遮罩挖掉前景松')
                    if room == 'stream':  # the pine in front (translate(70 290) scale(2.1)): its trunk, stage ≈ x 56–74, y 223–270
                        k = shots[0].size[0] / 800
                        t = abs(mean(shots[0], [58 * k, 230 * k, 70 * k, 262 * k]) - mean(shots[1], [58 * k, 230 * k, 70 * k, 262 * k]))
                        check(t < 1.5, f'溪边：前景松干上没有月白（{t:.1f}）')
        check(not errs, f'没有页面错误 {errs}')
        await b.close()
    print('tsuki-hito: ' + ('全部通过' if not fails else f'{fails} 项未通过'))
    sys.exit(1 if fails else 0)

asyncio.run(main())

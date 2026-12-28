# 运行：python3 tests/nure-en-yoko.py [输出目录]   （需要 playwright 和 chromium）
# 濡れ縁の横 (Claude, 2026-12-28)：雨天廊下的湿色原来只是外缘（y 300–338）的一条横带；廊下右侧斜开的一边同样被风吹进雨，
# 现在 .cs-wet 沿斜边也有一条渐窄的湿带。检查（绘卷和团子两种画风，2027-01-21 13:00 雨、21:00 雨夜、2027-01-20 13:00 晴）：
#   · 雨天：同一页面里把 .cs-wet 的 opacity 临时设 0 与原样各截一张，斜边内侧（x 505–520, y 405–430）明显变暗、
#     外缘横带（x 200–400, y 312–322）也变暗，内侧地板（x 150–250, y 400–430）完全不变；
#   · 晴天：.cs-wet 的有效不透明度为 0；
#   · 无页面报错。只读，不保留存档。
import asyncio, functools, http.server, io, os, sys, threading
from playwright.async_api import async_playwright
from PIL import Image, ImageChops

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
ENTER = '''(sc)=>{const r=document.querySelector('.mountain-roof[data-cover="'+sc+'"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>/近看|进入/.test(x.textContent));
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()}'''
# 人、猫、雨丝都会动：只留背景图和 closeSun，两张图之间只差 .cs-wet
FREEZE = '''()=>{const st=document.querySelector('main > svg'),cs=document.getElementById('closeSun');
  for(const n of st.children){if(n.tagName==='defs'||n===cs||n.tagName==='image')continue;n.style.visibility='hidden'}}'''

def mean_dark(a, b, sx, sy, box):
    x0, y0, x1, y1 = box
    r = (int(x0 * sx), int(y0 * sy), int(x1 * sx), int(y1 * sy))
    d = ImageChops.subtract(a.crop(r), b.crop(r)).convert('L')
    h = d.histogram(); n = sum(h)
    return sum(i * v for i, v in enumerate(h)) / n

async def run(b, dango, tag, when, rain):
    style = '团子' if dango else '绘卷'
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    # 停住页面时钟：只在 run_for 里前进，截图之间不会有 tick 重画（以前偶尔两张图一样，误报 NG）
    await pg.clock.install(time=when); await pg.clock.pause_at(when.replace(':00:00+', ':00:01+'))
    await pg.goto(URL); await pg.clock.run_for(2000)
    check(await pg.evaluate(ENTER, 'veranda') == 'veranda', f'{style}{tag} 进入廊下')
    await pg.clock.run_for(3000)
    info = await pg.evaluate('''()=>{const cs=document.getElementById('closeSun'),w=cs.querySelector('.cs-wet');
      return {kind:garden().weather.kind,op:+w.getAttribute('opacity')*+cs.getAttribute('opacity'),tag:w.tagName}}''')
    check(info['kind'] == ('rain' if rain else 'clear'), f'{style}{tag} 天气 {info["kind"]}')
    if not rain:
        check(info['op'] == 0, f'{style}{tag} 晴天廊下不湿（{info["op"]}）')
    else:
        check(info['op'] > 0 and info['tag'] == 'path', f'{style}{tag} 雨天 .cs-wet 是 path、有效不透明度 {info["op"]:.2f}')
        await pg.evaluate(FREEZE)
        svg = pg.locator('main > svg')
        wet = Image.open(io.BytesIO(await svg.screenshot(animations='disabled'))).convert('RGB')
        # 用 style 隐藏（不是改 opacity 属性）：页面时钟仍在走，tick 会把 opacity 属性写回去
        await pg.evaluate("()=>{document.querySelector('#closeSun .cs-wet').style.display='none'}")
        dry = Image.open(io.BytesIO(await svg.screenshot(animations='disabled'))).convert('RGB')
        await pg.evaluate("()=>{document.querySelector('#closeSun .cs-wet').style.display=''}")
        sx, sy = wet.size[0] / 800, wet.size[1] / 450
        side = mean_dark(dry, wet, sx, sy, (505, 405, 520, 430))
        edge = mean_dark(dry, wet, sx, sy, (200, 312, 400, 322))
        inner = mean_dark(dry, wet, sx, sy, (150, 400, 250, 430))
        check(side > 8, f'{style}{tag} 斜边内侧变暗（平均 {side:.1f}）')
        check(edge > 8, f'{style}{tag} 外缘横带变暗（平均 {edge:.1f}）')
        check(inner == 0, f'{style}{tag} 内侧地板不变（{inner:.2f}）')
        if OUT:
            os.makedirs(OUT, exist_ok=True)
            wet.save(os.path.join(OUT, f'nure-{"d" if dango else "e"}-{tag}.png'))
    check(not errs, f'{style}{tag} 无页面报错 ' + ';'.join(errs[:2]))
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for dango in (False, True):
            await run(b, dango, ' 雨昼', '2027-01-21T13:00:00+09:00', True)
            await run(b, dango, ' 雨夜', '2027-01-21T21:00:00+09:00', True)
            await run(b, dango, ' 晴昼', '2027-01-20T13:00:00+09:00', False)
        await b.close()
    print('ALL OK' if not fails else f'{fails} NG')
    sys.exit(1 if fails else 0)
asyncio.run(main())

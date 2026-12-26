# 运行：python3 tests/mado-hoogaku.py [输出目录]   （需要 playwright 和 chromium）
# 窓の方角（Claude，2026-12-26）：炉端、小佛堂的连子窗在南墙，只看得见东南偏东到西南偏南（MADO.az 110°–200°）。
# 晴天冬至前后 7:40：朝日在窗里（横向在窗框 60–250 之内，露在簾下沿以下、山脊以上）；
# 晴天夏至前后 5:30：太阳在东北偏东，整个在墙后（原来的换算会把它画在窗里）。
# 廊下的日月不受影响（仍按 index.html 原来的全天换算；廊下的天空从 x 270 起，所以左边夹在 270）。无页面报错。给了输出目录就存两张截图。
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

FIND = '''([from, hh, mm]) => { let t = Date.parse(from + 'T12:00:00+09:00');
  for (let i = 0; i < 60; i++, t += 864e5) { const g = Env.at(t); if (g.weather.kind === 'clear') return Date.parse(g.date + 'T00:00:00+09:00') + (hh * 60 + mm) * 60e3; }
  return null; }'''
ENTER = '''(room)=>{const r=document.querySelector('.mountain-roof[data-cover="'+room+'"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent.startsWith('进入'));
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()}'''
SUN = '''(ms) => { garden = () => Env.at(ms); paint(); paint(); const st = document.querySelector('main > svg'), s = st.querySelector('#sun'), g = garden();
  return { scene: st.dataset.scene, x: +s.getAttribute('cx'), y: +s.getAttribute('cy'), r: +s.getAttribute('r'), op: +(s.getAttribute('opacity') ?? 1),
    clip: s.getAttribute('clip-path'), az: g.sun.az, alt: g.sun.alt, date: g.date }; }'''

async def shot(pg, path):
    r = await pg.evaluate("()=>{const b=document.querySelector('main > svg').getBoundingClientRect();return [b.x,b.y,b.width,b.height]}")
    await pg.screenshot(path=path, clip={'x': r[0], 'y': r[1], 'width': r[2], 'height': r[3]})

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        ctx = await b.new_context(viewport={'width': 820, 'height': 1000}, service_workers='block')
        await ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("()=>{ if (window.SanjoMountain && SanjoMountain.indoor()) document.querySelector('.mountain-return button')?.click(); }")
        await pg.wait_for_timeout(300)
        await pg.add_style_tag(content='*{transition:none!important;animation:none!important}')
        winter = await pg.evaluate(FIND, ['2026-12-18', 7, 40])
        summer = await pg.evaluate(FIND, ['2027-06-17', 5, 30])
        check(winter is not None and summer is not None, '找到冬至、夏至前后的晴天')
        for room, name in [('robata', '炉端'), ('shrine', '小佛堂')]:
            await pg.evaluate("()=>{ if (SanjoMountain.indoor()) document.querySelector('.mountain-return button')?.click(); }")
            await pg.wait_for_timeout(400)
            check(await pg.evaluate(ENTER, room) == room, f'进入{name}近景')
            await pg.wait_for_timeout(600)
            w = await pg.evaluate(SUN, winter); await pg.wait_for_timeout(300)
            print(f'  {name} 冬 {w["date"]} 7:40：方位 {w["az"]:.0f}° 高 {w["alt"]:.1f}° → x {w["x"]:.0f} y {w["y"]:.0f}')
            check(w['scene'] == room and w['op'] == 1 and w['clip'] == 'url(#madoSkySun)', f'{name}：冬日朝阳画出并剪在窗里山脊上方')
            check(60 < w['x'] < 250 and w['y'] + w['r'] > 108, f'{name}：冬至前后的朝日在南窗里，露在簾下')
            if OUT:
                os.makedirs(OUT, exist_ok=True)
                await shot(pg, os.path.join(OUT, f'mado-hoogaku-{room}-fuyu.png'))
            s = await pg.evaluate(SUN, summer); await pg.wait_for_timeout(300)
            print(f'  {name} 夏 {s["date"]} 5:30：方位 {s["az"]:.0f}° 高 {s["alt"]:.1f}° → x {s["x"]:.0f}')
            old = max(70, min(760, 400 + (s['az'] - 180) * 2.6))
            check(s['x'] + s['r'] < 60, f'{name}：夏至前后东北偏东的朝日整个在墙后（x {s["x"]:.0f}；原来是 {old:.0f}，在窗里）')
            if OUT: await shot(pg, os.path.join(OUT, f'mado-hoogaku-{room}-natsu.png'))
        await pg.evaluate('SanjoPresentation.openScene("veranda")')
        v = await pg.evaluate(SUN, winter)
        check(v['scene'] == 'veranda' and abs(v['x'] - max(270, min(760, 400 + (v['az'] - 180) * 2.6))) < .5 and v['clip'] is None, f'廊下的日轮仍按原来的换算（x {v["x"]:.0f}），不剪裁')
        check(not errs, f'无页面报错 {errs}')
        await b.close()
    print('mado-hoogaku:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

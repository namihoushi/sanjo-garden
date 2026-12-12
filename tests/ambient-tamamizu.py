# 运行：python3 tests/ambient-tamamizu.py   （需要 playwright 和 chromium）
# 雪の玉水（軒の雫，Claude）：在正式页用假时钟走一段时间，确认
#   1. 雪后放晴的正午（2027-02-02，前一天下雪）进入廊下近景，屋檐偶尔滴水，稀疏、时疏时密；
#   2. 点一下开始环境音之后 30 秒内不滴；
#   3. 同一时刻留在山居图上（不进近景）一滴也没有；没有积雪的晴天（2026-12-12）廊下也没有；环境音关掉时也没有；
#   4. 没有页面报错。
# 只读：每次全新的浏览器上下文，不保留存档。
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

# 固定种子的 Math.random。一滴水 = 一段很短的噪声（start(t, offset) 两个参数，stop 在 0.1 秒内）；
# 垂り雪的噪声段都长于 0.3 秒，环境底噪是 start() 无参数，所以按长度区分，记下 Date.now()
INIT = '''(() => { let s = 777; Math.random = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  window.__drops = []; const P = AudioBufferSourceNode.prototype, st = P.start, sp = P.stop;
  P.start = function (...a) { if (a.length === 2) this.__t0 = a[0]; return st.apply(this, a); };
  P.stop = function (t) { if (this.__t0 !== undefined && t - this.__t0 < 0.1) __drops.push(Date.now()); return sp.apply(this, arguments); }; })()'''
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');if(!r)return false;
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);
  if(!b)return false;b.click();return document.body.classList.contains('mountain-indoor')})()'''

async def run(p, start, minutes, room=True, on=True):
    b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}),
                                args=['--autoplay-policy=no-user-gesture-required'])
    ctx = await b.new_context(viewport={'width': 820, 'height': 1000}, service_workers='block')
    if not on: await ctx.add_init_script("localStorage.setItem('sanjo-ambient','off')")
    await ctx.add_init_script(INIT)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=start)
    await pg.goto(URL)
    entered = await pg.evaluate(ENTER) if room else False
    await pg.mouse.click(5, 5)
    t0 = await pg.evaluate('Date.now()')
    info = await pg.evaluate('''() => { const g = garden(), prev = Env._internal.weather(Date.parse(g.date + 'T12:00:00+09:00') - 864e5).kind;
      return { kind: g.weather.kind, alt: g.sun.alt, yane: SanjoMapLight.yane(g, prev), room: SanjoMountain.indoor() } }''')
    for _ in range(int(minutes * 12)): await pg.clock.run_for(5000)
    drops = [(t - t0) / 1e3 for t in await pg.evaluate('__drops')]
    await b.close()
    return drops, errs, info, entered

async def main():
    async with async_playwright() as p:
        drops, errs, info, entered = await run(p, '2027-02-02T12:00:00+09:00', 20)
        print(f'  2027-02-02 12:00 天气 {info["kind"]}，太阳高度 {info["alt"]:.1f}°，屋顶雪 {info["yane"]}，房间 {info["room"]!r}')
        check(entered and info['room'] == 'veranda', '进入廊下近景')
        check(info['kind'] == 'clear' and info['yane'] > 0.3, '雪后放晴的正午，屋顶上还有雪')
        per = [sum(1 for d in drops if m * 60 <= d < (m + 1) * 60) for m in range(20)]
        print('  每分钟滴数：' + ' '.join(map(str, per)))
        check(len(drops) >= 60, f'20 分钟里滴了 {len(drops)} 滴')
        check(len(drops) / (20 * 60) < 0.4, f'平均每秒 {len(drops) / 1200:.2f} 滴（稀疏）')
        check(max(per) >= 2 * max(1, min(per)), f'时疏时密：最多一分钟 {max(per)} 滴，最少 {min(per)} 滴')
        check(not drops or drops[0] >= 29.5, f'点击开始后 30 秒内不滴（第一滴排在 {drops[0] if drops else "-"} 秒）')
        check(not errs, f'没有页面报错 {errs[:2]}')
        drops, errs, info, _ = await run(p, '2027-02-02T12:00:00+09:00', 10, room=False)
        check(len(drops) == 0 and not info['room'], f'同一时刻留在山居图上：一滴也没有（{len(drops)}）')
        check(not errs, f'没有页面报错 {errs[:2]}')
        drops, errs, info, entered = await run(p, '2026-12-12T12:00:00+09:00', 10)
        check(entered and len(drops) == 0, f'没有积雪的晴天（{info["kind"]}，屋顶雪 {info["yane"]}），廊下 10 分钟一滴也没有（{len(drops)}）')
        check(not errs, f'没有页面报错 {errs[:2]}')
        drops, errs, _, entered = await run(p, '2027-02-02T12:00:00+09:00', 10, on=False)
        check(entered and len(drops) == 0, f'环境音关掉时一滴也没有（{len(drops)}）')
        check(not errs, f'没有页面报错 {errs[:2]}')

asyncio.run(main())
srv.shutdown()
print('全部通过' if not fails else f'{fails} 项未通过'); sys.exit(1 if fails else 0)

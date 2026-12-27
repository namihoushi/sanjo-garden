# 运行：python3 tests/matsukaze-room.py [截图目录]   （需要 playwright 和 chromium）
# 松径近景的环境音（Claude，2026-12-27）：松径近景画的是松下露天的小路，环境音要和画面一致——
#   1. 雨天（2027-04-10 14:00）进入松径：不当作屋里，雨声不隔（0.18），人在松下，松风最厚（pine=1）；
#   2. 同一时刻松径没有屋檐，环境音开着走 3 分钟，一滴「軒の雨垂れ」也没有；对照：廊下（檐下）照常有；
#   3. 雪天（2027-02-11 正午）松径的风声比廊下厚，画面上松枝积雪；
#   4. 小佛堂近景是堂内（画面上是佛堂里面）：仍当作屋里，雨声隔住；
#   5. 全程无页面报错。
# 每次全新浏览器上下文，不保留存档。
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

# 同 ambient-amadare.py：一滴水 = start(t, offset) 两个参数、0.1 秒内 stop 的噪声段
INIT = '''(() => { let s = 777; Math.random = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  window.__drops = []; const P = AudioBufferSourceNode.prototype, st = P.start, sp = P.stop;
  P.start = function (...a) { if (a.length === 2) this.__t0 = a[0]; return st.apply(this, a); };
  P.stop = function (t) { if (this.__t0 !== undefined && t - this.__t0 < 0.1) __drops.push(Date.now()); return sp.apply(this, arguments); }; })()'''
PICK = '''(id)=>{const c=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label')===id);
  if(!c)return false;c.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(b=>/近看|进入/.test(b.textContent));
  if(!b)return false;b.click();return document.body.classList.contains('mountain-indoor')}'''
INFO = '''()=>({room:SanjoMountain.indoor(),kind:garden().weather.kind,t:SanjoAmbient.target()})'''

async def visit(p, start, label, minutes=0, shot=None):
    b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
    await ctx.add_init_script(INIT)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=start)
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    entered = await pg.evaluate(PICK, label)
    await pg.clock.run_for(500); await pg.wait_for_timeout(150)
    info = await pg.evaluate(INFO)
    if shot and OUT: await pg.screenshot(path=os.path.join(OUT, shot))
    drops = 0
    if minutes:
        await pg.mouse.click(5, 5)
        for _ in range(int(minutes * 12)): await pg.clock.run_for(5000)
        drops = len(await pg.evaluate('__drops'))
    await b.close()
    return entered, info, drops, errs

async def main():
    if OUT: os.makedirs(OUT, exist_ok=True)
    allerrs = []
    async with async_playwright() as p:
        print('1–2. 雨天午后 松径 / 廊下')
        e, i, d, errs = await visit(p, '2027-04-10T14:00:00+09:00', '松径', 3, 'matsu-ame.png'); allerrs += errs
        t = i['t']
        check(e and i['room'] == 'pines' and i['kind'] == 'rain', f'进入松径近景，雨天（{i["room"]}, {i["kind"]}）')
        check(t['indoor'] is False and abs(t['rain'] - 0.18) < 1e-9, f'松径在屋外：雨声不隔（{t["rain"]}）')
        check(t['pine'] == 1, f'松风最厚（pine={t["pine"]}）')
        check(d == 0, f'松径没有屋檐：3 分钟一滴雨垂れ也没有（{d}）')
        e, i, d, errs = await visit(p, '2027-04-10T14:00:00+09:00', '廊下', 3); allerrs += errs
        check(e and i['room'] == 'veranda' and d > 30, f'对照：同一时刻廊下檐下照常滴（{d} 滴 / 2.5 分钟）')
        print('3. 雪天正午 松径 / 廊下')
        e, i, _, errs = await visit(p, '2027-02-11T12:00:00+09:00', '松径', 0, 'matsu-yuki.png'); allerrs += errs
        e2, i2, _, errs = await visit(p, '2027-02-11T12:00:00+09:00', '廊下'); allerrs += errs
        check(e and e2 and i['kind'] == 'snow', f'雪天（{i["kind"]}）')
        check(i['t']['wind'] > i2['t']['wind'] * 1.5, f'松径风声比廊下厚（{i["t"]["wind"]:.4f} > {i2["t"]["wind"]:.4f}）')
        print('4. 雨天 小佛堂')
        e, i, _, errs = await visit(p, '2027-04-10T14:00:00+09:00', '小佛堂'); allerrs += errs
        check(e and i['room'] == 'shrine' and i['t']['indoor'] is True and abs(i['t']['rain'] - 0.072) < 1e-9, f'小佛堂是堂内：雨声隔住（{i["t"]["rain"]}）')
    check(not allerrs, f'无页面报错（{allerrs[:2]}）')
    print('matsukaze-room: ' + ('全部通过' if not fails else f'{fails} 项失败'))
    sys.exit(1 if fails else 0)

asyncio.run(main())

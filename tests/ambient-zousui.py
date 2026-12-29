# 运行：python3 tests/ambient-zousui.py   （需要 playwright 和 chromium）
# 雨後の増水（Claude，2026-12-29）：溪边近景下雨、雨后第二天溪水变浑（kawa-nigori.py），这里确认溪声也跟着同一个钟：
#   1. 平常晴天，溪边近景的溪声层是 0.12；
#   2. 雨后晴天 8 时（画面上濁り满）溪声是 0.12×1.5 = 0.18；18 时（已清）退回 0.12；
#   3. 没有页面报错。
# 做法：记录所有 AudioParam.setTargetAtTime 的目标值（溪声层是唯一会取 0.12 / 0.18 的层：雨后、晴天都没有雨声层）。
# 只读：每次全新的浏览器上下文，不保留存档。
import asyncio, functools, http.server, os, re, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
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

INIT = '''(() => { window.__tv = []; const P = AudioParam.prototype, f = P.setTargetAtTime;
  P.setTargetAtTime = function (v, ...a) { __tv.push(+v.toFixed(4)); return f.call(this, v, ...a); }; })()'''

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}),
                                    args=['--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
        await ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
        await ctx.add_init_script(INIT)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.clock.install(time='2027-01-05T09:00:00+09:00')
        await pg.goto(URL); await pg.clock.run_for(1500)
        days = {k: await pg.evaluate(FIND, ['2027-01-05', k, 0]) for k in ('clear', 'ameake')}
        check(all(days.values()), f'找到平常晴天和雨后晴天：{days}')
        await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
        # 和 kawa-kinmi.py 一样：山居图点「溪边」→「到溪边近看」
        entered = await pg.evaluate('''()=>{const c=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label')==='溪边');
          c.dispatchEvent(new MouseEvent('click',{bubbles:true}));
          [...document.querySelectorAll('.mountain-context button')].find(b=>/近看/.test(b.textContent)).click();
          return SanjoMountain.indoor()}''')
        check(entered == 'stream', f'进入溪边近景（{entered}）')
        await pg.mouse.click(5, 5)                      # the tap that starts the sound
        async def water(k, h):
            ms = days[k] + h * 3600e3
            await pg.evaluate('''([ms]) => { garden = () => Env.at(ms); window.__tv = []; }''', [ms])
            await pg.clock.run_for(5200)                # one ambient update (every 5 s)
            info = await pg.evaluate('''([ms]) => ({ room: SanjoMountain.indoor(), kind: Env.at(ms).weather.kind, tv: __tv })''', [ms])
            return info
        c = await water('clear', 10)
        check(c['room'] == 'stream' and c['kind'] == 'clear' and 0.12 in c['tv'] and 0.18 not in c['tv'], f'平常晴天溪边：溪声 0.12（{sorted(set(c["tv"]))}）')
        a8 = await water('ameake', 8)
        check(a8['kind'] == 'clear' and 0.18 in a8['tv'] and 0.12 not in a8['tv'], f'雨后晴天 8 时：溪声 0.18（{sorted(set(a8["tv"]))}）')
        a13 = await water('ameake', 13)
        mid = [v for v in a13['tv'] if 0.12 < v < 0.18]
        check(len(mid) > 0, f'雨后 13 时：退水途中 {mid}')
        a18 = await water('ameake', 18)
        check(0.12 in a18['tv'] and 0.18 not in a18['tv'], f'雨后 18 时：退回 0.12（{sorted(set(a18["tv"]))}）')
        check(not errs, f'无页面报错 {errs[:3]}')
        await b.close()
    print('ALL OK' if not fails else f'{fails} NG'); sys.exit(1 if fails else 0)

asyncio.run(main())

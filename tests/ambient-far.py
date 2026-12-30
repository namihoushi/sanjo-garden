# 运行：python3 tests/ambient-far.py   （需要 playwright 和 chromium）
# 四季の遠音（Claude）：在正式页用假时钟走过一个冬夜，确认
#   1. 点一下开始环境音之后，8 分钟内不会叫（不跟着点击出现）；
#   2. 之后偶尔有千鳥的声音（每 5 秒一次 update()，Math.random 固定种子，结果可重复）；
#   3. 环境音关掉时，同样的一夜一声也没有；
#   4. 五种声音都能在浏览器里合成，没有页面报错。
# 只读：每次全新的浏览器上下文，不保留存档。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
START = '2026-12-12T22:00:00+09:00'   # 晴れた冬の夜：千鳥だけが候补
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

# 固定种子的 Math.random；记录每个振荡器的起始频率，2900 Hz 是千鳥的第一音
INIT = '''(() => { let s = 12345; Math.random = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  window.__far = []; const set = AudioParam.prototype.setValueAtTime;
  AudioParam.prototype.setValueAtTime = function (v, t) { if (v === 2900) __far.push(Date.now()); return set.call(this, v, t); }; })()'''

async def night(p, on):
    b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}),
                                args=['--autoplay-policy=no-user-gesture-required'])
    ctx = await b.new_context(viewport={'width': 820, 'height': 1000}, service_workers='block')
    if not on: await ctx.add_init_script("localStorage.setItem('sanjo-ambient','off')")
    await ctx.add_init_script(INIT)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=START)
    await pg.goto(URL)
    await pg.mouse.click(5, 5)
    t0 = await pg.evaluate('Date.now()')
    for _ in range(180 * 12): await pg.clock.run_for(5000)     # 3 小时
    calls = [(t - t0) / 60e3 for t in sorted(set(await pg.evaluate('__far')))]   # 一声千鳥有三个音
    synth = None
    if on:
        synth = await pg.evaluate('''() => { for (const n of ['uguisu','hototogisu','shika','chidori','sasanaki']) SanjoAmbient.farVoice(n); return true; }''')
    await b.close()
    return calls, errs, synth

async def main():
    async with async_playwright() as p:
        calls, errs, synth = await night(p, True)
        print('  千鳥（分钟）：' + ', '.join(f'{c:.1f}' for c in calls))
        check(len(calls) >= 2, f'环境音开着，冬夜 3 小时里千鳥叫了 {len(calls)} 次')
        check(len(calls) <= 12, '不超过 12 次（低频）')
        check(not calls or calls[0] >= 8, '点击开始后 8 分钟内不叫')
        check(all(b - a >= 8 for a, b in zip(calls, calls[1:])), '两声之间至少 8 分钟')
        check(synth is True and not errs, f'五种声音都能合成，没有页面报错 {errs[:2]}')
        calls, errs, _ = await night(p, False)
        check(len(calls) == 0, f'环境音关掉时一声也没有（{len(calls)}）')
        check(not errs, f'没有页面报错 {errs[:2]}')

asyncio.run(main())
srv.shutdown()
print('全部通过' if not fails else f'{fails} 项未通过'); sys.exit(1 if fails else 0)

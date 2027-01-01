# 运行：python3 tests/ambient-shizuri.py   （需要 playwright 和 chromium）
# 垂り雪（しずり，Claude）：在正式页用假时钟走过几个钟头，确认
#   1. 雪后放晴的上午（2027-02-02，前一天下雪），山居图上的松有雪，偶尔听到松枝落雪；
#   2. 点一下开始环境音之后 4 分钟内不响，两次之间至少 4 分钟，次数低频；
#   3. 没有积雪的晴天（2026-12-12）一次也没有；环境音关掉时也一次没有；
#   4. 打开廊下近景时，松枝落雪比山居图全景近一点（音量更大，但不超过 0.07），次数照旧低频；
#   5. 没有页面报错。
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

# 固定种子的 Math.random；しずり的噪声段用 start(t, offset) 两个参数起播（环境底噪是 start() 无参数），记下时间
INIT = '''(() => { let s = 4242; Math.random = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  window.__sh = []; const st = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (a.length === 2) __sh.push(Date.now()); return st.apply(this, a); };
  window.__vol = []; const pd = Object.getOwnPropertyDescriptor(AudioParam.prototype, 'value');   // しずり的整体音量 0.03–0.08
  Object.defineProperty(AudioParam.prototype, 'value', { get: pd.get, set(v) { if (v >= 0.025 && v <= 0.08 || v === 2400) __vol.push([v, Date.now()]); pd.set.call(this, v); } }); })()'''
# 同一范围里还有别的音（笹鳴的远音 0.03、玉水の雫 等），所以也记下しずり第一段滤波的 2400 Hz，只算紧挨在它前面设下的音量
# 和 ambient-tamamizu.py 一样，点山居图上廊下的屋顶，再点「近看」进入近景
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');if(!r)return false;
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);
  if(!b)return false;b.click();return document.body.classList.contains('mountain-indoor')})()'''

async def run(p, start, hours, on=True, room=None):
    b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}),
                                args=['--autoplay-policy=no-user-gesture-required'])
    ctx = await b.new_context(viewport={'width': 820, 'height': 1000}, service_workers='block')
    if not on: await ctx.add_init_script("localStorage.setItem('sanjo-ambient','off')")
    await ctx.add_init_script(INIT)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=start)
    await pg.goto(URL)
    entered = await pg.evaluate(ENTER) if room else None
    await pg.mouse.click(5, 5)
    t0 = await pg.evaluate('Date.now()')
    info = await pg.evaluate('''() => { const g = garden(); return { kind: g.weather.kind, room: SanjoMountain.indoor(),
      pine: +getComputedStyle(document.querySelector('.ml-matsu') || document.body).opacity } }''')
    for _ in range(int(hours * 720)): await pg.clock.run_for(5000)
    raw = sorted(await pg.evaluate('__sh'))
    calls = []
    for t in raw:                       # 一次しずり有三段噪声，2 秒内算一次
        if not calls or t - calls[-1] > 2000: calls.append(t)
    vol = await pg.evaluate('__vol')
    # しずり() 先设整体音量，紧接着第一段 burst 设 2400 Hz：取每个 2400 前面紧挨着的那个音量（同一时刻）
    info['vols'] = [vol[i - 1][0] for i in range(1, len(vol)) if vol[i][0] == 2400 and vol[i - 1][0] <= 0.08 and vol[i - 1][1] == vol[i][1]]
    info['entered'] = entered
    await b.close()
    return [(t - t0) / 60e3 for t in calls], errs, info

async def main():
    async with async_playwright() as p:
        calls, errs, info = await run(p, '2027-02-02T08:00:00+09:00', 5)
        print(f'  2027-02-02 天气 {info["kind"]}，松雪层不透明度 {info["pine"]}')
        print('  しずり（分钟）：' + ', '.join(f'{c:.1f}' for c in calls))
        check(info['kind'] == 'clear' and info['pine'] > 0.3, '雪后放晴的上午，山居图上的松有雪')
        check(len(calls) >= 3, f'5 小时里落雪声 {len(calls)} 次')
        check(len(calls) <= 30, '不超过 30 次（低频）')
        check(not calls or calls[0] >= 4, '点击开始后 4 分钟内不响')
        check(all(b - a >= 4 for a, b in zip(calls, calls[1:])), '两次之间至少 4 分钟')
        check(not errs, f'没有页面报错 {errs[:2]}')
        far = info['vols']
        calls, errs, info = await run(p, '2027-02-02T08:00:00+09:00', 3, room='veranda')
        check(info['entered'] and info['room'] == 'veranda', f'进入廊下近景（{info["room"]!r}）')
        near = info['vols']
        print(f'  廊下近景：落雪声 {len(near)} 次，音量 ' + ', '.join(f'{v:.4f}' for v in near) + f'（全景 {max(far) if far else "-"}）')
        check(2 <= len(near) <= 20, f'廊下近景 3 小时里落雪声 {len(near)} 次（低频）')
        check(near and far and min(near) > max(far) and max(near) <= 0.07, '廊下近景的落雪声比山居图全景近一点，最大不超过 0.07')
        check(not errs, f'没有页面报错 {errs[:2]}')
        calls, errs, info = await run(p, '2026-12-12T08:00:00+09:00', 3)
        check(len(calls) == 0, f'没有积雪的晴天（{info["kind"]}）3 小时一次也没有（{len(calls)}）')
        check(not errs, f'没有页面报错 {errs[:2]}')
        calls, errs, _ = await run(p, '2027-02-02T08:00:00+09:00', 3, on=False)
        check(len(calls) == 0, f'环境音关掉时一次也没有（{len(calls)}）')
        check(not errs, f'没有页面报错 {errs[:2]}')

asyncio.run(main())
srv.shutdown()
print('全部通过' if not fails else f'{fails} 项未通过'); sys.exit(1 if fails else 0)

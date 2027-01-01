# 运行：python3 tests/ambient-semi.py   （需要 playwright 和 chromium）
# 蝉時雨とひぐらし（Claude，2027-01-01）：在正式页用假时钟确认
#   1. 2027-08-06（晴）正午，点一下开始环境音、进懸樋近景：target() 的蝉声层 > 0，并且真的作为增益目标送到了音频图上；
#      ひぐらし为 0，一声也没有；
#   2. 同一天日落后十分钟：蝉时雨 0，ひぐらし > 0，一分钟里叫了几声（4.3–5.4 kHz 的短音列）；
#   3. 一月正午：两者都是 0；
#   4. 环境音关掉时，黄昏一声也没有；全程无页面报错。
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

# 记录 setTargetAtTime 的目标值（各层的音量）和 4.3–5.4 kHz 的 setValueAtTime（ひぐらし每一音的起始频率）
INIT = '''(() => { let s = 777; Math.random = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  window.__targets = []; window.__kana = [];
  const tg = AudioParam.prototype.setTargetAtTime, sv = AudioParam.prototype.setValueAtTime;
  AudioParam.prototype.setTargetAtTime = function (v, t, c) { __targets.push(v); return tg.call(this, v, t, c); };
  AudioParam.prototype.setValueAtTime = function (v, t) { if (v >= 4300 && v <= 5450) __kana.push(Date.now()); return sv.call(this, v, t); }; })()'''
PICK = '''(id)=>{const c=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label')===id);
  c.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  [...document.querySelectorAll('.mountain-context button')].find(b=>/近看/.test(b.textContent)).click();}'''

async def visit(p, start, on=True, minutes=1):
    b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}),
                                args=['--autoplay-policy=no-user-gesture-required'])
    ctx = await b.new_context(viewport={'width': 1000, 'height': 900}, service_workers='block')
    if not on: await ctx.add_init_script("localStorage.setItem('sanjo-ambient','off')")
    await ctx.add_init_script(INIT)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=start)
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    await pg.mouse.click(5, 5)
    await pg.evaluate(PICK, '懸樋'); await pg.clock.run_for(1000)
    await pg.evaluate('window.__kana=[]')
    for _ in range(minutes * 12): await pg.clock.run_for(5000)
    t = await pg.evaluate('({...SanjoAmbient.target(), room: SanjoMountain.indoor(), w: garden().weather.kind, period: garden().period})')
    targets = await pg.evaluate('__targets'); kana = await pg.evaluate('__kana')
    await b.close()
    return t, targets, len(kana), errs

async def main():
    async with async_playwright() as p:
        t, targets, kana, errs = await visit(p, '2027-08-06T12:30:00+09:00')
        check(t['room'] == 'kakei' and t['w'] == 'clear' and t['period'] == 'noon', f"八月正午在懸樋（{t['room']}, {t['w']}, {t['period']}）")
        check(t['semi'] > 0.02, f"蝉时雨层 {t['semi']}")
        check(any(abs(v - t['semi']) < 1e-9 for v in targets), '这个音量真的送到了音频图上（setTargetAtTime）')
        check(t['higurashi'] == 0 and kana == 0, f'正午没有ひぐらし（{t["higurashi"]}，{kana} 音）')
        check(not errs, f'无页面报错 {errs[:2]}')
        t, targets, kana, errs = await visit(p, '2027-08-06T18:55:00+09:00', minutes=2)
        check(t['period'] == 'dusk' and t['semi'] == 0, f"日落后：{t['period']}，蝉时雨 {t['semi']}")
        check(t['higurashi'] > 0.03, f"ひぐらし层 {t['higurashi']}")
        check(kana >= 20, f'两分钟里ひぐらし叫了（{kana} 个音）')
        check(not errs, f'无页面报错 {errs[:2]}')
        t, _, kana, errs = await visit(p, '2027-01-21T12:30:00+09:00')
        check(t['semi'] == 0 and t['higurashi'] == 0 and kana == 0, f"一月正午两者都没有（{t['semi']}, {t['higurashi']}, {kana}）")
        check(not errs, f'无页面报错 {errs[:2]}')
        t, _, kana, errs = await visit(p, '2027-08-06T18:55:00+09:00', on=False, minutes=2)
        check(kana == 0, f'环境音关掉时黄昏一声也没有（{kana}）')
        check(not errs, f'无页面报错 {errs[:2]}')

asyncio.run(main())
srv.shutdown()
print('ambient-semi:', 'OK' if not fails else f'{fails} failed'); sys.exit(1 if fails else 0)

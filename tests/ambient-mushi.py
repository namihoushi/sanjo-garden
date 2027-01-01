# 运行：python3 tests/ambient-mushi.py   （需要 playwright 和 chromium）
# 秋の虫（Claude，2027-01-01）：在正式页用假时钟确认秋夜的三种虫声
#   1. 2027-09-10（晴）夜里，点一下开始环境音、进廊下：鈴虫、松虫两层 > 0，蟋蟀刚起；这些音量真的作为增益目标送到了
#      音频图上；两分钟里松虫（4.7–5.2 kHz，三音一组）和蟋蟀（3.5–3.9 kHz）都叫了；
#   2. 2027-11-11（晴）夜里：鈴虫、松虫都是 0，只有蟋蟀，而且比九月叫得慢（相邻两声的间隔更长）；
#   3. 九月正午：三层都是 0，一声也没有；
#   4. 环境音关掉时，九月夜里一声也没有；全程无页面报错。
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

# 记录 setTargetAtTime 的目标值（各层的音量），和每个振荡器的频率、排定的发声时刻（音频时钟）和排定它的页面时刻（假时钟）。
# 假时钟跑得比音频时钟快，所以「一声」按排定它的页面时刻来分：同一声里的几个音是同一次回调一起排下的。
INIT = '''(() => { let s = 777; Math.random = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  window.__targets = []; window.__osc = [];
  const tg = AudioParam.prototype.setTargetAtTime, st = OscillatorNode.prototype.start;
  AudioParam.prototype.setTargetAtTime = function (v, t, c) { __targets.push(v); return tg.call(this, v, t, c); };
  OscillatorNode.prototype.start = function (when) { __osc.push([this.frequency.value, when || 0, Date.now()]); return st.apply(this, arguments); }; })()'''
PICK = '''(id)=>{const c=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label')===id);
  c.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  [...document.querySelectorAll('.mountain-context button')].find(b=>/近看|进入/.test(b.textContent)).click();}'''

def calls(osc, lo, hi):
    # 一声 = 同一页面时刻排下的、频率在 [lo, hi] 内的几个音；返回每一声里各音的发声时刻（音频时钟，升序）
    by = {}
    for f, when, now in osc:
        if lo <= f <= hi: by.setdefault(now, []).append(when)
    return [sorted(v) for k, v in sorted(by.items())]

async def visit(p, start, on=True, minutes=2):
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
    await pg.evaluate(PICK, '廊下'); await pg.clock.run_for(1000)
    for _ in range(minutes * 12): await pg.clock.run_for(5000)   # 音量渐起（setTargetAtTime 的时间常数是音频时钟的 2 s）
    await pg.wait_for_timeout(6000)
    await pg.evaluate('window.__osc=[]')
    for _ in range(minutes * 12): await pg.clock.run_for(5000)
    t = await pg.evaluate('({...SanjoAmbient.target(), room: SanjoMountain.indoor(), w: garden().weather.kind, period: garden().period})')
    targets = await pg.evaluate('__targets'); osc = await pg.evaluate('__osc')
    await b.close()
    return t, targets, osc, errs

async def main():
    async with async_playwright() as p:
        t, targets, osc, errs = await visit(p, '2027-09-10T21:00:00+09:00')
        check(t['room'] == 'veranda' and t['w'] == 'clear' and t['period'] == 'night', f"九月夜里在廊下（{t['room']}, {t['w']}, {t['period']}）")
        check(t['insects'] > 0.05 and t['matsumushi'] > 0.04 and 0 < t['korogi'] < 0.04, f"鈴虫 {t['insects']}，松虫 {t['matsumushi']}，蟋蟀 {t['korogi']}（刚起）")
        check(all(any(abs(v - t[k]) < 1e-9 for v in targets) for k in ('insects', 'matsumushi', 'korogi')), '三层的音量都真的送到了音频图上（setTargetAtTime）')
        matsu = calls(osc, 4700, 5210); koro = calls(osc, 3500, 3900)
        check(len(matsu) >= 5, f'两分钟里松虫叫了 {len(matsu)} 声')
        check(len(koro) >= 3, f'两分钟里蟋蟀叫了 {len(koro)} 声')
        sepGap = [b - a for c in koro for a, b in zip(c, c[1:])]
        check(not errs, f'无页面报错 {errs[:2]}')
        t, _, osc, errs = await visit(p, '2027-11-11T21:00:00+09:00')
        check(t['w'] == 'clear' and t['insects'] == 0 and t['matsumushi'] == 0 and t['korogi'] > 0.02, f"十一月夜里只有蟋蟀（{t['insects']}, {t['matsumushi']}, {t['korogi']}）")
        koro = calls(osc, 3500, 3900); novGap = [b - a for c in koro for a, b in zip(c, c[1:])]
        check(len(koro) >= 3 and not calls(osc, 4700, 5210), f'两分钟里蟋蟀叫了 {len(koro)} 声，没有松虫')
        if sepGap and novGap:
            check(min(novGap) > max(sepGap), f'十一月叫得慢：相邻两音 {min(novGap):.3f}–{max(novGap):.3f} s，九月 {min(sepGap):.3f}–{max(sepGap):.3f} s')
        else: check(False, '九月和十一月都听到了成串的蟋蟀')
        check(not errs, f'无页面报错 {errs[:2]}')
        t, _, osc, errs = await visit(p, '2027-09-10T12:30:00+09:00', minutes=1)
        check(t['insects'] == 0 and t['matsumushi'] == 0 and t['korogi'] == 0 and not calls(osc, 3500, 5210),
              f"九月正午没有秋虫（{t['insects']}, {t['matsumushi']}, {t['korogi']}）")
        check(not errs, f'无页面报错 {errs[:2]}')
        t, _, osc, errs = await visit(p, '2027-09-10T21:00:00+09:00', on=False, minutes=1)
        check(not calls(osc, 3500, 5210), f'环境音关掉时九月夜里一声也没有（{len(osc)} 个振荡器）')
        check(not errs, f'无页面报错 {errs[:2]}')

asyncio.run(main())
srv.shutdown()
print('ambient-mushi:', 'OK' if not fails else f'{fails} failed'); sys.exit(1 if fails else 0)

# 运行：python3 tests/cat-here.py   （需要 playwright 和 chromium）
# 「猫在场」对话的门槛与画面一致（Claude）：
#   带 needs:'cat-here' 的对话，只有在画面上真的画着猫时才可以出现；画着猫时也不应被挡住。
#   在正式页用 Playwright 假时钟快进（冬日上午、夏日午后；全景与近看书斋、廊下），
#   每 30 秒对照一次 SanjoChat.fits(…) 和 #cat 的实际不透明度。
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

PROBE = '''() => { const c = SanjoChat.ctx(), el = document.getElementById('cat');
  const drawn = !!el && el.style.opacity === '1';
  return SanjoChatTopics.filter(t => t.when?.needs === 'cat-here' && (!t.when.scenes || t.when.scenes.includes(c.scene)))
    .map(t => ({ id: t.id, scene: c.scene, fits: SanjoChat.fits(t, c, true), drawn })); }'''
CASES = [('2026-12-08T10:00:00+09:00', None), ('2026-12-08T10:00:00+09:00', 'study'),
         ('2026-12-08T10:00:00+09:00', 'veranda'), ('2026-06-10T15:00:00+09:00', 'study')]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        n = present = 0; bad = []; errs = []
        for start, room in CASES:
            ctx = await b.new_context(viewport={'width': 820, 'height': 1000}, service_workers='block')
            pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.clock.install(time=start); await pg.goto(URL); await pg.clock.run_for(3000)
            if room: await pg.evaluate(f"SanjoPresentation.openScene('{room}')")
            for i in range(120):
                await pg.clock.run_for(30000)
                for r in await pg.evaluate(PROBE):
                    n += 1; present += r['drawn']
                    if r['fits'] != r['drawn']: bad.append((start, room or '全景', i, r))
            await ctx.close()
        await b.close()
        check(n > 0 and 0 < present < n, f'取样 {n} 次，其中画着猫 {present} 次（两种情况都覆盖到）')
        check(not bad, f'对话门槛与画面一致（不一致 {len(bad)} 次）' + (f'：{bad[:2]}' if bad else ''))
        check(not errs, f'无页面报错 {errs[:2]}')

asyncio.run(main())
srv.shutdown()
print('全部通过' if not fails else f'{fails} 项未通过'); sys.exit(1 if fails else 0)

# 运行：python3 tests/chat-visibility.py   （需要 playwright 和 chromium）
# 哥弟对话可见性（Claude）：在正式页用 Playwright 假时钟快进，让对话按自然门槛出现（不调用 SanjoChat.force）。
#   1. 山居图全景：60 分钟内应有兄弟台词。
#   2. 近看兄弟所在的房间：同样应有台词（此前 browsing() 会让对话整个停掉）。
#   3. 近看兄弟都不在的房间：不应有兄弟对话。
#   4. 首次台词在打开页面后约 30 秒内出现（兄弟在一起时）。
# 只读：每次全新的浏览器上下文，不保留存档。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
START = '2026-12-08T10:00:00+09:00'   # 晴天上午，两人多半在廊下
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

WATCH = '''() => { window.__lines = []; const t0 = Date.now(); const b = document.getElementById('dialog').nextElementSibling;
  new MutationObserver(() => { const t = b.textContent.trim(); const m = /^(尊氏|直義) ·/.exec(t);
    if (m && __lines.at(-1)?.text !== t) __lines.push({ text: t, sec: (Date.now() - t0) / 1000,
      scene: SanjoChat.ctx().scene, actors: Object.values(s.livingHistory?.actors || {}).map(a => a.scene) }); })
  .observe(b, { childList: true, subtree: true, characterData: true }); }'''

async def run(p, room, minutes):
    b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
    ctx = await b.new_context(viewport={'width': 820, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=START)
    await pg.goto(URL)
    await pg.evaluate(WATCH)
    if room == 'with':     # 兄弟此刻所在的房间
        room = await pg.evaluate("Object.values(s.livingHistory.actors)[0].scene")
    elif room == 'away':   # 两人都不在的、有近景的房间
        room = await pg.evaluate("(()=>{const here=Object.values(s.livingHistory.actors).map(a=>a.scene);return ['bedroom','study','shrine','veranda'].find(r=>!here.includes(r))})()")
    if room: await pg.evaluate(f"SanjoPresentation.openScene('{room}')")
    for _ in range(minutes * 12): await pg.clock.run_for(5000)
    lines = await pg.evaluate('__lines')
    await b.close()
    return room, lines, errs

async def main():
    async with async_playwright() as p:
        _, lines, errs = await run(p, '', 60)
        check(len(lines) >= 10, f'全景 60 分钟：兄弟台词 {len(lines)} 行')
        together = [l for l in lines if l['sec'] < 120]
        check(not together or together[0]['sec'] <= 45, f'打开页面后首句台词（含场景开场白）在 {lines[0]["sec"] if lines else "-"} 秒出现（≤45 秒）')
        check(not errs, f'全景无页面报错 {errs[:2]}')
        room, lines, errs = await run(p, 'with', 60)
        check(len(lines) >= 10, f'近看兄弟所在的「{room}」60 分钟：兄弟台词 {len(lines)} 行')
        check(all(l['scene'] == room and all(a == room for a in l['actors']) for l in lines), '近看时的台词都发生在这个房间、两人都在场')
        check(not errs, f'近看无页面报错 {errs[:2]}')
        room, lines, errs = await run(p, 'away', 20)
        stray = [l for l in lines if not all(a == room for a in l['actors'])]
        check(not stray, f'近看兄弟不在的「{room}」20 分钟：没有不在场的对话（{len(stray)} 行）')

asyncio.run(main())
srv.shutdown()
print('全部通过' if not fails else f'{fails} 项未通过'); sys.exit(1 if fails else 0)

# 运行：python3 tests/chat-visibility.py   （需要 playwright 和 chromium）
# 哥弟对话可见性（Claude）：在正式页用 Playwright 假时钟快进，让对话按自然门槛出现（不调用 SanjoChat.force）。
#   1. 山居图全景：60 分钟内应有兄弟台词。
#   2. 近看兄弟所在的房间：同样应有台词（此前 browsing() 会让对话整个停掉）。
#   3. 近看兄弟都不在的房间：不应有兄弟对话。
#   4. 首次台词在打开页面后约 30 秒内出现（兄弟在一起时）。
# 只读：每次全新的浏览器上下文，不保留存档。
# 随机性：页面里的 Math.random 换成带种子的 mulberry32。每次运行打印种子；未通过时用 SEED=<种子> 重放同一局。
import asyncio, functools, http.server, os, random, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
START = '2026-12-08T10:00:00+09:00'   # 晴天上午，两人多半在廊下
SEED = int(os.environ.get('SEED') or random.randrange(1, 2**31))
print(f'SEED={SEED}')
fails = 0
def check(cond, label, detail=None):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)
    if not cond and detail:
        for d in detail[:6]: print('       ', d)

SEEDED = '''(seed) => { let a = seed >>> 0; Math.random = function () {
  a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }'''

WATCH = '''() => { window.__lines = []; const t0 = Date.now(); const b = document.getElementById('dialog').nextElementSibling;
  new MutationObserver(() => { const t = b.textContent.trim(); const m = /^(尊氏|直義) ·/.exec(t);
    if (m && __lines.at(-1)?.text !== t) __lines.push({ text: t, sec: (Date.now() - t0) / 1000,
      scene: SanjoChat.ctx().scene, actors: Object.values(s.livingHistory?.actors || {}).map(a => a.scene) }); })
  .observe(b, { childList: true, subtree: true, characterData: true }); }'''

async def run(p, room, minutes, seed):
    b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
    ctx = await b.new_context(viewport={'width': 820, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.add_init_script(f'({SEEDED})({seed})')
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
        _, lines, errs = await run(p, '', 60, SEED)
        check(len(lines) >= 10, f'全景 60 分钟：兄弟台词 {len(lines)} 行')
        together = [l for l in lines if l['sec'] < 120]
        check(not together or together[0]['sec'] <= 45, f'打开页面后首句台词（含场景开场白）在 {lines[0]["sec"] if lines else "-"} 秒出现（≤45 秒）', lines[:3])
        check(not errs, f'全景无页面报错 {errs[:2]}')
        room, lines, errs = await run(p, 'with', 60, SEED + 1)
        check(len(lines) >= 10, f'近看兄弟所在的「{room}」60 分钟：兄弟台词 {len(lines)} 行')
        off = [l for l in lines if not (l['scene'] == room and all(a == room for a in l['actors']))]
        check(not off, f'近看时的台词都发生在这个房间、两人都在场（不符 {len(off)} 行）', off)
        check(not errs, f'近看无页面报错 {errs[:2]}')
        room, lines, errs = await run(p, 'away', 20, SEED + 2)
        stray = [l for l in lines if not all(a == room for a in l['actors'])]
        check(not stray, f'近看兄弟不在的「{room}」20 分钟：没有不在场的对话（{len(stray)} 行）', stray)

asyncio.run(main())
srv.shutdown()
print('全部通过' if not fails else f'{fails} 项未通过（重放：SEED={SEED} python3 tests/chat-visibility.py）'); sys.exit(1 if fails else 0)

# 运行：python3 tests/chat-pacing.py [小时数，默认 8]   （需要 playwright 和 chromium）
# 哥弟对话的节奏（Claude）：全新存档，正式页，假时钟从早上 9 点连续挂机，不调用 SanjoChat.force。
# 总监反馈的是「挂着却看不到对话」，所以看的不是总量，而是分布：
#   1. 每 30 分钟里都应有兄弟台词（两人都在小院、且在一起的时段）。
#   2. 两人在一起时，最长的无台词空白不超过 20 分钟。
#   3. 第一个小时不应把话说完：头一小时的台词不超过全程的 35%。
# 只读：每次全新的浏览器上下文，不保留存档。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
HOURS = int(sys.argv[1]) if len(sys.argv) > 1 else 8
STARTS = ['2026-12-08T09:00:00+09:00', '2027-05-12T09:00:00+09:00']
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

WATCH = '''() => { window.__lines = []; window.__gaps = []; const t0 = Date.now(); const b = document.getElementById('dialog').nextElementSibling;
  new MutationObserver(() => { const t = b.textContent.trim();
    if (/^(尊氏|直義) ·/.test(t) && __lines.at(-1)?.text !== t) __lines.push({ text: t, sec: (Date.now() - t0) / 1000 }); })
  .observe(b, { childList: true, subtree: true, characterData: true });
  // 每分钟记一次：两人此刻是否「在一起、在小院」（不在一起时沉默是正常的）
  window.__together = []; setInterval(() => { let ok = false; try { const c = SanjoChat.ctx();
    const a = Object.values(s.livingHistory?.actors || {});
    ok = !Object.keys(s.away || {}).length && !s.story && !(s.pose === 'sleep' && garden().period === 'night')
      && (!SanjoLife.visible(s) || a.every(x => x.scene === c.scene)); } catch (e) {}
    __together.push({ sec: (Date.now() - t0) / 1000, ok }); }, 60000); }'''

async def run(p, start):
    b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
    ctx = await b.new_context(viewport={'width': 820, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=start)
    await pg.goto(URL)
    await pg.evaluate(WATCH)
    for _ in range(HOURS * 720): await pg.clock.run_for(5000)
    lines, together = await pg.evaluate('[__lines, __together]')
    await b.close()
    return lines, together, errs

async def main():
    async with async_playwright() as p:
        for start in STARTS:
            print(f'{start[:10]} 起挂机 {HOURS} 小时')
            lines, together, errs = await run(p, start)
            secs = [l['sec'] for l in lines]
            buckets = [sum(1 for t in secs if i * 1800 <= t < (i + 1) * 1800) for i in range(HOURS * 2)]
            tog = {int(x['sec'] // 60): x['ok'] for x in together}
            # 两人在一起的每个 30 分钟段（至少 20 分钟在一起）
            seg_ok = [sum(1 for m in range(i * 30, i * 30 + 30) if tog.get(m)) >= 20 for i in range(HOURS * 2)]
            print('  每 30 分钟台词行数：', buckets)
            print('  两人在一起的段落：  ', ''.join('■' if x else '·' for x in seg_ok))
            empty = [i for i, (n, ok) in enumerate(zip(buckets, seg_ok)) if ok and n == 0]
            check(not empty, f'两人在一起的 30 分钟段都有台词（空段 {empty}）')
            gap, last = 0, 0
            for m in range(HOURS * 60):
                if any(m * 60 <= t < m * 60 + 60 for t in secs) or not tog.get(m): last = m
                else: gap = max(gap, m - last)
            check(gap <= 20, f"两人在一起时最长无台词空白 {gap} 分钟（≤20）")
            first = sum(buckets[:2]); check(not secs or first <= 0.35 * len(secs), f'头一小时 {first} / 全程 {len(secs)} 行（≤35%）')
            from collections import Counter
            top = Counter(l['text'] for l in lines).most_common(1)
            print(f'  不同的台词 {len(set(l["text"] for l in lines))} 句；重复最多的一句出现 {top[0][1] if top else 0} 次')
            check(not errs, f'无页面报错 {errs[:2]}')

asyncio.run(main())
srv.shutdown()
print('全部通过' if not fails else f'{fails} 项未通过'); sys.exit(1 if fails else 0)

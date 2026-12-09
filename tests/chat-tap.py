# 运行：python3 tests/chat-tap.py   （需要 playwright 和 chromium）
# 轻触兄弟（Claude）：模拟 iPhone 12（390px、触屏），用真的 tap（不直接调用 SanjoChat.poke），检查：
#   1. 山居图 + 纯观赏：轻触尊氏、直义，1 秒内出现一句看得到的台词（字幕）；正在说话时轻触会推进到下一句。
#   2. 傍晚近景（19:30 廊下，living history 已暂停）：轻触近景里的人物，同上（原对话框或字幕看得到）。
#   3. 两个标签页：前一页切到后台，新的一页成为主标签页，轻触有台词；旧页回到前台不抢；
#      再把新页切到后台、旧页回到前台，旧页重新成为主标签页，轻触有台词。
#   4. 只读的标签页（另一页在前台占着）：轻触时显示「此页暂时只读」提示，而不是毫无反应。
# 只读：每次全新的浏览器上下文，阻止 Service Worker，不保留存档。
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

# 玩家此刻看得到的兄弟台词：字幕显示着且在视口内，或者原对话框完整在视口内
SEEN = '''(() => { const b = document.getElementById('dialog').nextElementSibling, sub = document.getElementById('sanjoLiveSubtitle');
  const inView = el => { if (!el) return false; const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return r.width > 10 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  const t = b && !b.querySelector('button') ? b.textContent.trim() : '';
  if (!/^(尊氏|直義|直义) · /.test(t)) return '';
  return (sub && !sub.hidden && inView(sub)) || inView(b) ? t : ''; })()'''
# 山居图上的人物点：aria-label 是「尊氏 · 在廊下」「慧源 · 在廊下」这样的
BRO = 'circle.mountain-target[aria-label^="尊氏"]'
TADA = 'circle.mountain-target[aria-label^="慧源"], circle.mountain-target[aria-label^="直義"], circle.mountain-target[aria-label^="直义"]'
FEEDBACK = "document.getElementById('sanjoPokeFeedback')?.textContent || ''"
HIDE = "Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"
SHOW = "Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"

async def ready(pg):
    for _ in range(60):
        await pg.clock.run_for(500)
        if await pg.evaluate("typeof isLeader!=='undefined' && isLeader && !!s.livingHistory"): return True
    return False

async def tap_and_see(pg, selector, label):
    """轻触 selector，1 秒内要出现一句和轻触前不同、看得到的台词。"""
    before = await pg.evaluate(SEEN)
    el = pg.locator(selector).first
    if not await el.count():
        check(False, f'{label}：找不到可以轻触的人物 {selector}'); return ''
    await el.tap(force=True)
    after = ''
    for _ in range(10):
        await pg.clock.run_for(100)
        after = await pg.evaluate(SEEN)
        if after and after != before: break
    fb = await pg.evaluate(FEEDBACK)
    check(bool(after) and after != before, f'{label}：1 秒内出现新台词 {after[:24]!r}' + (f'（提示：{fb}）' if fb else ''))
    return after

async def wait_free(pg):
    # 等到没人在说话，这样第一次轻触是「开口」，第二次是「推进」
    for _ in range(40):
        if not await pg.evaluate("document.getElementById('dialog').nextElementSibling.textContent.trim()"): return
        await pg.clock.run_for(5000)

async def context(p, start):
    b = await p.chromium.launch()
    ctx = await b.new_context(**p.devices['iPhone 12'], service_workers='block')
    await ctx.clock.install(time=start)
    return b, ctx

async def main():
    async with async_playwright() as p:
        # 1. 山居图 + 纯观赏
        b, ctx = await context(p, '2026-12-10T10:00:00+09:00')
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); check(await ready(pg), '山居图：成为主标签页')
        await pg.click('.mountain-zoom button[aria-label="纯观赏"]')
        together = await pg.evaluate("(()=>{const a=Object.values(s.livingHistory.actors);return a.length===2&&a[0].scene===a[1].scene})()")
        if not together:
            print('  （10:00 两人不在一处，跳过山居图轻触）')
        else:
            await wait_free(pg)
            first = await tap_and_see(pg, BRO, '山居图纯观赏 轻触尊氏（开口）')
            second = await tap_and_see(pg, TADA, '山居图纯观赏 轻触直义（推进）')
            check(await pg.evaluate("document.body.classList.contains('map-watch')"), '轻触之后仍在纯观赏')
        check(not errs, f'山居图无页面报错 {errs[:2]}')
        await b.close()

        # 2. 傍晚近景
        b, ctx = await context(p, '2026-12-10T19:30:00+09:00')
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await ready(pg)
        room = await pg.evaluate("(()=>{const occ=SanjoMountainModel.cast(s,garden());return ['veranda','study','bedroom'].find(r=>['bro','tada'].every(id=>occ.some(q=>q.id===id&&q.zone===r)))||''})()")
        if not room:
            print('  （19:30 两人不在同一个有近景的房间，跳过近景轻触）')
        else:
            await pg.evaluate(f"""(()=>{{const r=document.querySelector('.mountain-roof[data-cover="{room}"]');r.dispatchEvent(new MouseEvent('click',{{bubbles:true}}));
              const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b&&b.click()}})()""")
            await pg.clock.run_for(500)
            check(await pg.evaluate("document.body.classList.contains('mountain-indoor')"), f'进入 {room} 近景')
            await wait_free(pg)
            await tap_and_see(pg, '[aria-label="与尊氏搭话"]', f'{room} 近景 19:30 轻触尊氏（开口）')
            await tap_and_see(pg, '[aria-label="与直义搭话"]', f'{room} 近景 19:30 轻触直义（推进）')
        check(not errs, f'近景无页面报错 {errs[:2]}')
        await b.close()

        # 3、4. 两个标签页
        b, ctx = await context(p, '2026-12-10T19:30:00+09:00')
        A = await ctx.new_page(); errs = []; A.on('pageerror', lambda e: errs.append('A:' + str(e)))
        await A.goto(URL); await ready(A)
        B = await ctx.new_page(); B.on('pageerror', lambda e: errs.append('B:' + str(e)))
        await B.goto(URL)
        for _ in range(6): await A.clock.run_for(500)
        # 4. A 在前台占着，B 只读：轻触要有提示
        check(not await B.evaluate('isLeader'), 'A 在前台时，B 是只读的跟随页')
        await B.click('.mountain-zoom button[aria-label="纯观赏"]')
        tgt = BRO
        await B.locator(tgt).first.tap(force=True); await B.clock.run_for(200)
        fb = await B.evaluate(FEEDBACK)
        check('只读' in fb, f'只读页轻触有提示 {fb!r}')
        # 3. A 切到后台 → B 接手
        await A.evaluate(HIDE)
        for _ in range(30):
            await B.clock.run_for(500)
            if await B.evaluate('isLeader && !readOnly'): break
        check(await B.evaluate('isLeader && !readOnly'), 'A 切到后台后，B 成为主标签页')
        await B.clock.run_for(2400)
        await wait_free(B)
        await tap_and_see(B, tgt, 'B 接手后轻触尊氏')
        await A.evaluate(SHOW)
        for _ in range(12): await A.clock.run_for(500)
        check(await B.evaluate('isLeader') and not await A.evaluate('isLeader'), 'A 回到前台不抢，B 仍是主标签页')
        await B.evaluate(HIDE)
        for _ in range(30):
            await A.clock.run_for(500)
            if await A.evaluate('isLeader && !readOnly'): break
        check(await A.evaluate('isLeader && !readOnly'), 'B 切到后台后，A 重新成为主标签页')
        await A.click('.mountain-zoom button[aria-label="纯观赏"]')
        await wait_free(A)
        await tap_and_see(A, tgt, 'A 重新接手后轻触尊氏')
        check(not errs, f'两个标签页无页面报错 {errs[:2]}')
        await b.close()

asyncio.run(main())
srv.shutdown()
print('全部通过' if not fails else f'{fails} 项未通过'); sys.exit(1 if fails else 0)

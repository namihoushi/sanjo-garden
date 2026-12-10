# 运行：python3 tests/story-resume.py   （需要 playwright 和 chromium）
# 长剧情不再卡住（Claude）：总监在 iPhone 上连续三天停在「茶碗的回礼 · 2 / 3」。
# 原因：剧情只在页面停在前台、跨过整 15 分钟时才推进；超过 90 秒的补算（切出去再回来、重开页面）从不推进剧情。
# 这里用 iPhone 12 模拟、假时钟，从「第 2 段」的存档开始，检查：
#   1. 关掉页面 20 分钟后重开：剧情自然走完（第 3 段、两人的日记都在），之后兄弟恢复闲聊。
#   2. 只看几分钟就切到后台（5 分钟前台 / 10 分钟后台，反复）：剧情也会走完。
#   3. 重开 1 分钟内（还没跨过 15 分钟）在纯观赏里轻触兄弟：立刻翻到第 3 段，字幕里看得到；3 秒内连点只翻一段。
#   4. 只读的跟随页轻触不会推进剧情。
#   5. 剧情已经结束、只剩「· 3 / 3」挂着的存档（总监 14:48 截图）：重开后 2 分钟内收尾，自主日常恢复；
#      轻触兄弟立刻收尾并开口。
# 不清空存档：每次都在同一个浏览器上下文里沿用存档。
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

STUCK = ("s.story={title:'茶碗的回礼',index:2};s.storyCaption='茶碗的回礼 · 2 / 3';"
         "s.scene=['「わしのと似ておるな」','哥哥端详半天。直义忍着笑，说特意挑了最像的。'];paint();save()")
STATE = "({story:s.story&&s.story.index, cap:s.storyCaption, line:s.scene[1], diary:s.diaries.filter(d=>d.title==='茶碗的回礼').length})"
HIDE = "Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"
SHOW = "Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"
SUB = "(()=>{const e=document.getElementById('sanjoLiveSubtitle');if(!e||e.hidden)return '';const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight?e.textContent:''})()"
BRO = 'circle.mountain-target[aria-label^="尊氏"]'

async def open_page(ctx, errs, tag):
    pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(tag + ':' + str(e)))
    await pg.goto(URL)
    for _ in range(20):
        await pg.clock.run_for(500)
        if await pg.evaluate("typeof isLeader!=='undefined' && isLeader && !!s.livingHistory"): break
    return pg

async def stuck_save(p, start):
    b = await p.chromium.launch()
    ctx = await b.new_context(**p.devices['iPhone 12'], service_workers='block')
    await ctx.clock.install(time=start)
    errs = []
    pg = await open_page(ctx, errs, 'seed')
    await pg.evaluate(STUCK)
    await pg.close()
    return b, ctx, errs

async def main():
    async with async_playwright() as p:
        # 1. 关掉 20 分钟后重开
        b, ctx, errs = await stuck_save(p, '2026-12-10T10:05:00+09:00')
        await ctx.clock.run_for(20 * 60 * 1000)
        pg = await open_page(ctx, errs, 'reopen')
        st = await pg.evaluate(STATE)
        check(st['story'] is None and '笑出了声' in st['line'], f'1. 关掉 20 分钟后重开：剧情走完，停在第 3 段 {st["line"][:16]!r}')
        check(st['diary'] == 2, f'1. 两人都写了《茶碗的回礼》的日记（{st["diary"]} 篇）')
        await pg.click('.mountain-zoom button[aria-label="纯观赏"]')
        talked = 0
        for _ in range(120):
            await pg.clock.run_for(5000)
            if await pg.evaluate("/^(尊氏|直義|直义) · /.test(document.getElementById('dialog').nextElementSibling.textContent)"): talked += 1
        check(talked > 0, f'1. 之后 10 分钟里兄弟恢复闲聊（{talked} 次取样在说话）')
        check(not errs, f'1. 无页面报错 {errs[:2]}')
        await b.close()

        # 2. 每次只看 5 分钟
        b, ctx, errs = await stuck_save(p, '2026-12-10T10:01:00+09:00')
        pg = await open_page(ctx, errs, 'short')
        rounds = 0
        while rounds < 4 and await pg.evaluate('!!s.story'):
            await pg.clock.run_for(5 * 60 * 1000)   # 前台 5 分钟（10:01–10:06 之间不跨整 15 分）
            await pg.evaluate(HIDE); await pg.clock.run_for(10 * 60 * 1000); await pg.evaluate(SHOW)
            await pg.clock.run_for(1500); rounds += 1
        st = await pg.evaluate(STATE)
        check(st['story'] is None and st['diary'] == 2, f'2. 每次只看 5 分钟、切出去 10 分钟：第 {rounds} 轮后剧情走完')
        check(not errs, f'2. 无页面报错 {errs[:2]}')
        await b.close()

        # 3、4. 轻触推进
        b, ctx, errs = await stuck_save(p, '2026-12-10T10:01:00+09:00')
        await ctx.clock.run_for(60 * 1000)
        pg = await open_page(ctx, errs, 'tap')
        st = await pg.evaluate(STATE)
        check(st['story'] == 2, '3. 重开 1 分钟（没跨过 15 分）时剧情还在第 2 段')
        await pg.click('.mountain-zoom button[aria-label="纯观赏"]')
        await pg.clock.run_for(500)
        sub = await pg.evaluate(SUB)
        check('茶碗的回礼' in sub and '端详' in sub, f'3. 纯观赏的字幕里看得到第 2 段 {sub[:30]!r}')
        # 4. 只读的跟随页：轻触不推进
        B = await ctx.new_page(); B.on('pageerror', lambda e: errs.append('B:' + str(e)))
        await B.goto(URL); await B.clock.run_for(3000)
        await B.click('.mountain-zoom button[aria-label="纯观赏"]')
        await B.locator(BRO).first.tap(force=True); await B.clock.run_for(300)
        check(await pg.evaluate('s.story&&s.story.index') == 2 and not await B.evaluate('isLeader'), '4. 只读页轻触不推进剧情')
        await B.close(); await pg.clock.run_for(1000)
        await pg.locator(BRO).first.tap(force=True); await pg.clock.run_for(300)
        await pg.locator(BRO).first.tap(force=True); await pg.clock.run_for(300)
        st = await pg.evaluate(STATE); sub = await pg.evaluate(SUB)
        check(st['story'] is None and '笑出了声' in st['line'], '3. 轻触兄弟：立刻翻到第 3 段（剧情结束）')
        check('3 / 3' in sub and '笑出了声' in sub, f'3. 字幕里看得到第 3 段 {sub[:30]!r}')
        check(st['diary'] == 2, '3. 两人的日记都写了')
        check(not errs, f'3. 无页面报错 {errs[:2]}')
        await b.close()

        # 3b. 连点只翻一段：从第 1 段开始
        b, ctx, errs = await stuck_save(p, '2026-12-10T10:01:00+09:00')
        pg = await open_page(ctx, errs, 'double')
        await pg.evaluate("s.story={title:'茶碗的回礼',index:1};s.storyCaption='茶碗的回礼 · 1 / 3';paint();save()")
        await pg.clock.run_for(3500)
        await pg.locator(BRO).first.tap(force=True); await pg.clock.run_for(200)
        await pg.locator(BRO).first.tap(force=True); await pg.clock.run_for(200)
        check(await pg.evaluate('s.story&&s.story.index') == 2, '3. 3 秒内连点两下，只翻一段')
        check(not errs, f'3. 无页面报错 {errs[:2]}')
        await b.close()

        await ended(p)

async def ended(p):
    ENDED = ("s.story=null;s.storyCaption='茶碗的回礼 · 3 / 3';"
             "s.scene=['「これでお揃いです」','两人用各自的怪茶碗喝茶。直义终于笑出了声。'];paint();save()")
    # 5a. 等它自己收尾
    b, ctx, errs = await stuck_save(p, '2026-12-10T07:48:00+09:00')
    pg = await open_page(ctx, errs, 'ended')
    await pg.evaluate(ENDED); await pg.close()
    await ctx.clock.run_for(60 * 1000)
    pg = await open_page(ctx, errs, 'ended2')
    check(await pg.evaluate('s.storyCaption') == '茶碗的回礼 · 3 / 3', '5. 重开时结尾还在（先让人看到）')
    await pg.clock.run_for(60 * 1000)
    check(bool(await pg.evaluate('s.storyCaption')), '5. 1 分钟时结尾还在')
    await pg.clock.run_for(75 * 1000)
    st = await pg.evaluate("({cap:s.storyCaption, title:document.getElementById('storyTitle').textContent, auto:!s.story&&!s.storyCaption&&!Object.keys(s.away||{}).length})")
    check(st['cap'] == '' and st['title'] == '' and st['auto'], f'5. 2 分钟后收尾：标题清掉，自主日常恢复 {st}')
    check(not errs, f'5. 无页面报错 {errs[:2]}')
    await b.close()
    # 5b. 轻触立刻收尾并开口
    b, ctx, errs = await stuck_save(p, '2026-12-10T10:01:00+09:00')
    pg = await open_page(ctx, errs, 'ended-tap')
    await pg.evaluate(ENDED)
    await pg.clock.run_for(1000)
    before = await pg.evaluate("document.getElementById('dialog').nextElementSibling.textContent")
    await pg.locator(BRO).first.tap(force=True)
    await pg.clock.run_for(500)
    st = await pg.evaluate("({cap:s.storyCaption, box:document.getElementById('dialog').nextElementSibling.textContent, fb:document.getElementById('sanjoPokeFeedback')?.textContent||''})")
    check(st['cap'] == '', '5. 轻触兄弟：结尾立刻收掉')
    check(st['box'] != before and st['box'].startswith(('尊氏', '直義', '直义')), f"5. 轻触兄弟：接着开口 {st['box'][:20]!r} {st['fb']}")
    check(not errs, f'5. 无页面报错 {errs[:2]}')
    await b.close()

asyncio.run(main())
srv.shutdown()
print('全部通过' if not fails else f'{fails} 项未通过'); sys.exit(1 if fails else 0)

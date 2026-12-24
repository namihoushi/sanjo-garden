# 运行：python3 tests/robata-mekubase.py [输出目录]   （需要 playwright 和 chromium）
# 炉端の目配せ・実景（Claude，2026-12-24）：#312 / #315 的真实浏览器回归。
# #312 在实时房间里被 `!isBrowsing()` 挡住（夜里 life actor 是 interrupted），单元测试全绿但画面里看不到；
# #315 改为 `hearthSeats&&!talker()`。这里在真实 Chromium 里确认玩家真的看得到，并守住抑制条件：
# 2026-12-24（雨夜）19:35:40 起，从山居图「进入炉端」，两人同侧（尊氏 574、直义第三席 704），逐秒走 70 秒，
# 包一层 SanjoQuiet.hearthPeerGlance 记下每秒的 cue（只读，不改返回值）：
#   1. 实时房间里 hearthPeerGlance 真的被调用，并且至少有一秒 cue 被画出来（#312 的问题是一次也没有）；
#   2. 画面与 cue 一致：绘卷里尊氏回头 = head 图层镜像 scale(-1 1)，直义回应 = 朝原方向的 4° 小倾；
#      团子里 = [data-peer-look]；没有 cue 的那一秒不画；同时互看最多 1 秒；
#   3. 说话抑制：字幕出现「尊氏 · / 直義 ·」后 6 秒内不互看（这段时间里 talker() 让开；
#      这一夜 19:35:43–49 正好有一段炉端对话，所以尊氏原定 52–56 的回头只露出最后一秒，这是设计如此）；
#   4. 静态浏览对照：进入后再 openScene('robata')（旧「观看场所」接口），70 秒里不调用、不互看；
#   5. 全程无页面报错。
# 只读：每次全新的浏览器上下文，不保留存档。给了输出目录就存首次互看时的截图。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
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

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="robata"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='进入炉端');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
WRAP = """()=>{window.__cue={};const f=SanjoQuiet.hearthPeerGlance;
  SanjoQuiet.hearthPeerGlance=(pp,sec)=>{const r=f(pp,sec);window.__cue=r||{};window.__called=(window.__called||0)+1;return r}}"""
# 实际画出来的头部朝向：绘卷看 head 图层（尊氏镜像、直义 4° 小倾），团子看 data-peer-look
STATE = r'''(dango)=>{const look=id=>{const e=document.getElementById(id);if(!e||getComputedStyle(e).opacity==='0')return false;
    if(dango){const d=e.querySelector('.dango');return !!(d&&d.querySelector('[data-peer-look]'))}
    const h=[...e.querySelectorAll('[data-layer="head"]')].find(n=>!n.closest('.dango')),t=h&&h.getAttribute('transform')||'';
    return /scale\(-1 1\)/.test(t)||/^rotate\(-?4 /.test(t)};
  const d=document.getElementById('dialog'),tx=((d.nextElementSibling&&d.nextElementSibling.textContent)||d.textContent).trim();
  const cue=window.__cue||{};window.__cue={};
  return {bro:look('bro'),tada:look('tada'),cue:Object.keys(cue),called:window.__called||0,
    talk:/^(尊氏|直義|直义)\s*·/.test(tx)?tx.slice(0,12):''}}'''

async def visit(b, dango, static):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2026-12-24T19:35:40+09:00')
    await pg.goto(URL); await pg.clock.run_for(2000)
    if dango: await pg.evaluate("document.querySelector('.mountain-zoom button').click()")
    entered = await pg.evaluate(ENTER)
    if static: await pg.evaluate("()=>{SanjoPresentation.openScene('robata');paint()}")
    await pg.evaluate(WRAP)
    rows = []; last = ''; quiet_from = -99
    for i in range(70):   # 第 i 秒 ≈ 19:35:43 + i
        await pg.clock.run_for(1000)
        await pg.evaluate("()=>{if(s.pose!=='rest'){s.pose='rest';paint()}}")
        st = await pg.evaluate(STATE, dango)
        if st['talk'] and st['talk'] != last: quiet_from = i
        last = st['talk'] or last
        st['talking'] = i - quiet_from < 6
        if OUT and not static and (st['bro'] or st['tada']) and not any(r['bro'] or r['tada'] for r in rows):
            os.makedirs(OUT, exist_ok=True); await pg.wait_for_timeout(300)
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'mekubase-{"dango" if dango else "emaki"}.png'))
        rows.append(st)
    await ctx.close()
    return entered, rows, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            style = '团子' if dango else '绘卷'
            e, rows, errs = await visit(b, dango, False)
            seen = {w: [i for i, r in enumerate(rows) if r[w]] for w in ('bro', 'tada')}
            cue = {w: [i for i, r in enumerate(rows) if w in r['cue']] for w in ('bro', 'tada')}
            talk = [i for i, r in enumerate(rows) if r['talking']]
            print(f'  {style}·山居图进入：画出 {seen}，cue {cue}，说话 {talk[:1]}…{talk[-1:]}')
            check(e == 'robata' and rows[-1]['called'] > 0 and (seen['bro'] or seen['tada']),
                  f'{style}：实时房间里调用了 hearthPeerGlance（{rows[-1]["called"]} 次），玩家看得到目配せ')
            check(seen == cue, f'{style}：画面与 cue 逐秒一致')
            check(sum(r['bro'] and r['tada'] for r in rows) <= 1, f'{style}：两人同时互看最多 1 秒')
            if talk: check(not [i for i in talk if rows[i]['bro'] or rows[i]['tada']], f'{style}：字幕说话后 6 秒内不互看')
            else: print(f'  -- {style}：这 70 秒里没人说话，说话抑制跳过')
            check(not errs, f'{style}：无页面报错 {errs}')
            e, rows, errs = await visit(b, dango, True)
            n = sum(r['bro'] or r['tada'] for r in rows)
            check(e == 'robata' and n == 0 and rows[-1]['called'] == 0,
                  f'{style}·静态浏览（openScene）：70 秒里不调用（{rows[-1]["called"]}）、不互看（{n}）')
            check(not errs, f'{style}·静态浏览：无页面报错 {errs}')
        await b.close()
    print('robata-mekubase：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

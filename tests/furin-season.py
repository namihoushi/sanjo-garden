# 运行：python3 tests/furin-season.py [输出目录]   （需要 playwright 和 chromium）
# 風鈴の季節（Claude，2026-12-25）：#341 的真实浏览器验收。
# #341（GPT）让廊下的风铃（polish.js 的 bellShape）和 ambient「风铃响了一声」共用 index.html 的 windChimeSeason(info)：
# 夏＋立秋・処暑・白露显示，秋分起不显示。这里在真实 Chromium 里、从山居图点廊下 →「到廊下近看」进入真实近景：
#   1. 2026 年 05-01（春）、07-15、08-06（大暑）、08-08（立秋）、09-20（白露）、09-24（秋分）、10-15（寒露）各中午：
#      风铃显示与否符合节气边界，显示时在画面里有实际大小；
#   2. 同一时刻 ambientRows 第三槽：风铃显示 ⇔ 文本是「よい音ですね」（听得见就看得见）；
#   3. 旧页面兼容：windChimeSeason 不存在时 polish 退回只认夏季（08-06 显示，08-08 不显示）；
#   4. 团子画风下 08-08 / 09-24 同样符合；
#   5. 全程无页面报错。
# 只读：每次全新的浏览器上下文，不保留存档，不改 Math.random。
# 负对照（手工）：把 windChimeSeason 改回只认 info.name==='夏'，08-08、09-20 两项会失败。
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

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='到廊下近看');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
STATE = '''()=>{const g=garden(),bl=document.getElementById('bellShape'),r=bl.getBoundingClientRect(),cs=getComputedStyle(bl);
  return {season:g.season.name+'/'+g.season.sekki,scene:document.querySelector('main > svg').dataset.scene,
    shown:cs.display!=='none'&&cs.visibility!=='hidden'&&r.width>10&&r.height>30,row:ambientRows(12)[2][0]}}'''
LEGACY = '''()=>{windChimeSeason=undefined;paint();const bl=document.getElementById('bellShape');return getComputedStyle(bl).display!=='none'}'''

CASES = [('2026-05-01', False), ('2026-07-15', True), ('2026-08-06', True), ('2026-08-08', True),
         ('2026-09-20', True), ('2026-09-24', False), ('2026-10-15', False)]
LEGACY_CASES = {'2026-08-06': True, '2026-08-08': False}

async def visit(b, date, dango):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=f'{date}T12:00:00+09:00')
    await pg.goto(URL); await pg.clock.run_for(2000)
    if dango: await pg.evaluate("document.querySelector('.mountain-zoom button').click()")
    entered = await pg.evaluate(ENTER)
    await pg.clock.run_for(2000); await pg.wait_for_timeout(400)
    st = await pg.evaluate(STATE)
    return ctx, pg, errs, entered, st

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        runs = [(d, want, False) for d, want in CASES] + [(d, want, True) for d, want in CASES if d in ('2026-08-08', '2026-09-24')]
        for date, want, dango in runs:
            style = '团子' if dango else '绘卷'
            ctx, pg, errs, entered, st = await visit(b, date, dango)
            print(f'{style} {date}：{st}')
            check(entered == 'veranda' and st['scene'] == 'veranda', f'{style} {date}：进入廊下近景')
            check(st['shown'] == want, f'{style} {date}（{st["season"]}）：风铃{"显示" if want else "不显示"}')
            check(st['shown'] == (st['row'] == '「よい音ですね」'), f'{style} {date}：风铃文本与画面一致 {st["row"]}')
            if OUT and want and not dango:
                os.makedirs(OUT, exist_ok=True)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'furin-{date}.png'))
            if not dango and date in LEGACY_CASES:
                legacy = await pg.evaluate(LEGACY)
                check(legacy == LEGACY_CASES[date], f'旧页面兼容 {date}：无 windChimeSeason 时只认夏季 → {"显示" if legacy else "不显示"}')
            check(not errs, f'{style} {date}：无页面报错 {errs[:2]}')
            await ctx.close()
        await b.close()
    print('furin-season：' + ('全部通过' if not fails else f'{fails} 项失败'))
    sys.exit(1 if fails else 0)

asyncio.run(main())

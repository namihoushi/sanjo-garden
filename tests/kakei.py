# 运行：python3 tests/kakei.py [输出目录]   （需要 playwright 和 chromium）
# 懸樋と閼伽棚（Claude，2026-12-31）：在正式页里从山居图走进新近景。两种画风、四个季节各开一次：
#   1. 山居图上有「懸樋」热点，点开说明里有「到懸樋近看」；
#   2. 近看后背景是 assets/kakei.svg，房间名「懸樋」，閼伽棚上的花是那个季节的（room-scroll.js akadana）；
#   3. 「返回山居全图」能回去；全程无页面报错。
# 给了输出目录就把每个近景截图存下来（看图检查画面用）。不保留存档（每次全新浏览器上下文）。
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

PICK = '''(id)=>{const c=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label')===id);
  if(!c)return null;c.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return [...document.querySelectorAll('.mountain-context button')].map(b=>b.textContent);}'''
GO = '''()=>{[...document.querySelectorAll('.mountain-context button')].find(b=>/近看/.test(b.textContent)).click();}'''
STATE = '''()=>{const st=document.querySelector('main > svg'),bg=[...st.querySelectorAll(':scope > image')].find(i=>(i.getAttribute('href')||'').startsWith('assets/'));
  return {scene:st.dataset.scene,bg:bg&&bg.getAttribute('href'),label:document.querySelector('.mountain-return span')?.textContent,
    flowers:document.querySelector('#roomPrint [data-akadana]')?.dataset.akadana||null,indoor:SanjoMountain.indoor()}}'''
CASES = [('2027-04-12T10:00:00+09:00', 'yamabuki'), ('2027-07-20T15:00:00+09:00', 'kikyo'),
         ('2027-11-03T14:00:00+09:00', 'kiku'), ('2027-01-21T13:00:00+09:00', 'tsubaki')]

async def run(b, dango, start, want):
    tag = ('团子' if dango else '绘卷') + ' ' + start[:10]
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=start)
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    buttons = await pg.evaluate(PICK, '懸樋')
    check(buttons is not None and '到懸樋近看' in buttons, f'{tag} 山居图热点「懸樋」，说明里有「到懸樋近看」（{buttons}）')
    if buttons and '到懸樋近看' in buttons:
        await pg.evaluate(GO); await pg.clock.run_for(1500); await pg.wait_for_timeout(300)
        st = await pg.evaluate(STATE)
        check(st['scene'] == 'kakei' and st['indoor'] == 'kakei' and st['bg'] == 'assets/kakei.svg', f'{tag} 近景是 assets/kakei.svg（{st}）')
        check(st['label'] == '懸樋', f'{tag} 房间名「懸樋」')
        check(st['flowers'] == want, f'{tag} 閼伽棚の花：{st["flowers"]}（应为 {want}）')
        if OUT:
            os.makedirs(OUT, exist_ok=True)
            await (await pg.query_selector('main > svg')).screenshot(path=os.path.join(OUT, f'kakei-{"dango" if dango else "emaki"}-{start[:10]}.png'))
        await pg.evaluate("()=>document.querySelector('.mountain-return button').click()"); await pg.clock.run_for(500)
        check(await pg.evaluate('SanjoMountain.indoor()') == '', f'{tag} 返回山居全图')
    check(not errs, f'{tag} 无页面报错 {errs[:2]}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            for start, want in CASES: await run(b, dango, start, want)
        await b.close()
    print('kakei:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

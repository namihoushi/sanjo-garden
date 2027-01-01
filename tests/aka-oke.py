# 运行：python3 tests/aka-oke.py [输出目录]   （需要 playwright 和 chromium）
# 一只閼伽桶（Claude，2027-01-01）：从 2027-04-03 06:00 的全新存档走进懸樋近景，让时钟自己走，等到有人真的拿起閼伽桶
# （stage-model akaBucket，#573 的门禁不变）。两种画风各看一次：
#   1. 拿着桶的时候，閼伽棚上的桶（room-scroll.js AKA_OKE）隐去；放下以后又回到棚上；
#   2. 绘卷画风：手里的桶和棚上的桶在屏幕上一样大（宽度差不到 15%），low 时桶挂在身侧、低于腰，raised 时捧到胸前；
#   3. 全程无页面报错。
# 给了输出目录就存 low/raised 截图。不保留存档（每次全新浏览器上下文）。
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
  c.dispatchEvent(new MouseEvent('click',{bubbles:true}));}'''
GO = '''()=>{[...document.querySelectorAll('.mountain-context button')].find(b=>/近看/.test(b.textContent)).click();}'''
STATE = '''()=>{const held=document.querySelector('[data-aka-bucket]'),shelf=document.querySelector('#roomPrint [data-akadana-oke]');
  const box=n=>{if(!n)return null;const r=n.getBoundingClientRect();return [r.left,r.top,r.width,r.height]};
  const pail=held&&held.querySelector('g[transform*="scale(1.5)"]');
  const actor=held&&held.closest('#bro,#tada');
  return {phase:held?.dataset.akaBucket||null,who:actor?.id||null,shelf:shelf?getComputedStyle(shelf).display:'missing',
    shelfBox:box(shelf),pail:box(pail),actor:box(actor)}}'''

async def run(b, dango):
    tag = '团子' if dango else '绘卷'
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-04-03T06:00:00+09:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    await pg.evaluate(PICK, '懸樋'); await pg.evaluate(GO); await pg.clock.run_for(1500)
    st = await pg.evaluate(STATE)
    check(st['shelf'] != 'none' and st['shelf'] != 'missing' and st['phase'] is None, f'{tag} 没人拿的时候桶在棚上（{st["shelf"]}）')
    shelf_w = st['shelfBox'][2] if st['shelfBox'] else None
    seen = {}
    for _ in range(4 * 3600 // 2):
        await pg.clock.run_for(2000)
        st = await pg.evaluate(STATE)
        if st['phase'] and st['phase'] not in seen:
            seen[st['phase']] = st
            check(st['shelf'] == 'none', f'{tag} {st["who"]} {st["phase"]}：棚上的桶隐去')
            if not dango and st['pail'] and shelf_w:
                p, a = st['pail'], st['actor']
                check(abs(p[2] / shelf_w - 1) < .15, f'{tag} 手里的桶和棚上的一样大（{p[2]:.0f} / {shelf_w:.0f} px）')
                mid = p[1] + p[3] / 2
                if st['phase'] == 'low': check(mid > a[1] + a[3] * .6, f'{tag} low：桶挂在身侧、低于腰')
                else: check(mid < a[1] + a[3] * .55, f'{tag} raised：桶捧到胸前')
            if OUT:
                os.makedirs(OUT, exist_ok=True)
                await (await pg.query_selector('main > svg')).screenshot(path=os.path.join(OUT, f'aka-oke-{"dango" if dango else "emaki"}-{st["phase"]}.png'))
        if len(seen) == 2 and not st['phase']:
            check(st['shelf'] != 'none', f'{tag} 放下以后桶回到棚上')
            break
    check(len(seen) == 2, f'{tag} 看到了 low 和 raised（{list(seen)}）')
    check(not errs, f'{tag} 无页面报错 {errs[:2]}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True): await run(b, dango)
        await b.close()
    print('aka-oke:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

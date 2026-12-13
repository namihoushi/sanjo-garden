# 运行：python3 tests/sougyoku-shiki-scene.py [输出目录]   （需要 playwright 和 chromium）
# 书匣《漱玉四季》（Claude，2026-12-13）：在正式页里
#   1. 书匣里《生辰之贈》后面紧跟着「漱玉四季」，横长四季绘真的载入了（naturalWidth > 0），四季说明齐全；
#   2. 窄屏（390 宽）时画卷可以横向滚动，并且一打开停在最右（春），像绘卷从右往左看；
#   3. 不写存档（没有新增相关键）；全程无页面报错。
# 给了输出目录就把这一册截图存下来（看图检查用）。每次全新的浏览器上下文。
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

BOOK = '''()=>{const v=document.getElementById('sougyokuShiki'),box=document.getElementById('gardenCollection'),s=v&&v.querySelector('.sk-scroll'),i=v&&v.querySelector('img');
  return {inBox:!!v&&v.parentNode===box,prev:v&&v.previousElementSibling&&v.previousElementSibling.id,summary:v&&v.querySelector('summary').textContent,
    img:i&&[i.getAttribute('src'),i.naturalWidth],dts:v?[...v.querySelectorAll('dt')].map(d=>d.textContent):[],
    sw:s&&s.scrollWidth,cw:s&&s.clientWidth,left:s&&s.scrollLeft,imgRight:i&&Math.round(i.getBoundingClientRect().right),scrollRight:s&&Math.round(s.getBoundingClientRect().right),
    keys:Object.keys(localStorage).filter(k=>/shiki|sougyoku/i.test(k))}}'''

async def run(b, width, shot):
    ctx = await b.new_context(viewport={'width': width, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2026-12-13T10:00:00+09:00')
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate("document.querySelector('#sougyokuShiki img').loading='eager';document.getElementById('gardenCollection').open=true;document.getElementById('sougyokuShiki').open=true")
    await pg.wait_for_function("(()=>{const i=document.querySelector('#sougyokuShiki img');return i.complete&&i.naturalWidth>0})()", timeout=8000)
    await pg.evaluate("document.getElementById('sougyokuShiki').scrollIntoView()")
    bk = await pg.evaluate(BOOK)
    print(f'  [{width}]', bk)
    check(bk['inBox'] and bk['summary'] == '漱玉四季', f'[{width}] 书匣里有《漱玉四季》')
    check(bk['prev'] == 'seishinZou', f'[{width}] 紧跟在《生辰之贈》后面')
    check(bk['img'] and bk['img'][1] > 0, f'[{width}] 四季绘载入了')
    check(bk['dts'] == ['春 · 山桜', '夏 · 杜若', '秋 · 紅葉', '冬 · 雪'], f'[{width}] 四季说明齐全')
    if width < 640:
        check(bk['sw'] > bk['cw'], f'[{width}] 窄屏可以横向滚动')
        check(abs(bk['imgRight'] - bk['scrollRight']) <= 2, f'[{width}] 一打开停在最右（春）')
    check(not bk['keys'], f'[{width}] 没有新增存档键')
    check(not errs, f'[{width}] 无页面报错 ' + str(errs))
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await (await pg.query_selector('#sougyokuShiki')).screenshot(path=os.path.join(OUT, shot))
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        await run(b, 1100, 'sougyoku-shiki.png')
        await run(b, 390, 'sougyoku-shiki-narrow.png')
        await b.close()
    print('全部通过' if not fails else f'{fails} 项失败')
    sys.exit(1 if fails else 0)

asyncio.run(main())

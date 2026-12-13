# 运行：python3 tests/seishin-zou-scene.py [输出目录]   （需要 playwright 和 chromium）
# 书匣《生辰之贈》（Claude，2026-12-13）：在正式页里
#   1. 书匣里有「漱玉赠答　生辰之贈」，四张色紙图都真的载入了（naturalWidth > 0），短评照录；
#   2. 溪边近看漱玉，说明下面同时有「漱玉 · 书信（实验）」和「漱玉 · 山中赠答」，后者打开书匣并翻到这一册；
#   3. 不写存档：前后 localStorage 的键和值不变（除了本来就会按时写的存档以外，这一册不新增键）；全程无页面报错。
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

ENTER = '''(()=>{const t=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label').startsWith('溪边'));
  if(!t)return 'no-target';t.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='到溪边近看');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
BOOK = '''()=>{const v=document.getElementById('seishinZou'),box=document.getElementById('gardenCollection');
  return {inBox:!!v&&v.parentNode===box,summary:v&&v.querySelector('summary').textContent,
    imgs:[...v.querySelectorAll('img')].map(i=>[i.getAttribute('src'),i.naturalWidth]),
    notes:[...v.querySelectorAll('q')].map(q=>q.textContent),open:v.open,boxOpen:box.open,
    keys:Object.keys(localStorage).filter(k=>/seishin|zou/i.test(k))}}'''
INSPECT = '''(()=>{const t=document.querySelector('[aria-label="近看漱玉"]');if(!t)return null;
  t.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const note=document.getElementById('inspectionNote');
  const letters=!!note.querySelector('.sg-letters'),zou=note.querySelector('.sg-zou');
  if(zou)zou.click();return {letters,zou:!!zou,label:zou&&zou.textContent}})()'''

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.clock.install(time='2026-12-13T10:00:00+09:00')
        await pg.goto(URL); await pg.clock.run_for(3000)
        await pg.evaluate("document.querySelectorAll('#seishinZou img').forEach(i=>i.loading='eager')")
        await pg.evaluate("document.getElementById('gardenCollection').open=true;document.getElementById('seishinZou').open=true")
        await pg.wait_for_function("[...document.querySelectorAll('#seishinZou img')].every(i=>i.complete&&i.naturalWidth>0)", timeout=8000)
        bk = await pg.evaluate(BOOK)
        print('  书匣：', bk['summary'], bk['imgs'])
        check(bk['inBox'] and '生辰之贈' in bk['summary'], '书匣里有《生辰之贈》')
        check(len(bk['imgs']) == 4 and all(w > 0 for _, w in bk['imgs']), '四张色紙都载入了')
        check('愿此后落笔，皆为己所欲书。' in bk['notes'] and '三条殿读书时，终于有一只不会压住书页的猫。' in bk['notes'], '短评照录')
        if OUT:
            os.makedirs(OUT, exist_ok=True)
            await (await pg.query_selector('#seishinZou')).screenshot(path=os.path.join(OUT, 'seishin-zou.png'))
        # close it again, then reach it from the stone
        await pg.evaluate("document.getElementById('gardenCollection').open=false;document.getElementById('seishinZou').open=false")
        entered = await pg.evaluate(ENTER)
        await pg.clock.run_for(2000); await pg.evaluate('paint()')
        ins = await pg.evaluate(INSPECT)
        bk2 = await pg.evaluate(BOOK)
        check(entered == 'stream', '到溪边近看')
        check(ins and ins['letters'] and ins['zou'], '近看漱玉：书信和山中赠答两个按钮都在 ' + str(ins))
        check(bk2['open'] and bk2['boxOpen'], '「漱玉 · 山中赠答」打开书匣并翻到《生辰之贈》')
        check(not bk2['keys'], '没有新增存档键')
        check(not errs, '无页面报错 ' + str(errs))
        await ctx.close(); await b.close()
    print('全部通过' if not fails else f'{fails} 项失败')
    sys.exit(1 if fails else 0)

asyncio.run(main())

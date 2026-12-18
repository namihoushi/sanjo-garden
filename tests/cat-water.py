# 运行：python3 tests/cat-water.py [输出目录]   （需要 playwright 和 chromium）
# 猫の水（Claude，2026-12-18）：共同生活小景 cat-water 当天发生后，廊下近景的廊缘画一只素烧土器（かわらけ）盛清水。
#   1. 没有记录、只有前一天的记录、或只有《无人之茶》third-bowl 的记录时，不画；
#   2. 当天有 cat-water 记录时画一只，猫在睡、在看、在人旁边都一样（任猫自行来去）；
#   3. 换到书斋就不画；不新增 localStorage 键；全程无页面报错。
# 给了输出目录就把廊下近景截图存下来（看图检查用）。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''
SET = '''([act,rows,scene])=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;
  const actor=id=>({id,scene:'veranda',status:'active',since:h.cursor,until:h.cursor+2});
  h.actors={'尊氏':actor('rest'),'直义':actor('reading')};h.garden.cat={scene:'veranda',action:act};
  h.recent=h.recent.filter(e=>!['cat-water','third-bowl'].includes(e.id));
  const today=garden().date, prev=new Date(Date.parse(today)-864e5).toISOString().slice(0,10);
  for(const [id,when] of rows)h.recent.push({date:when==='today'?today:prev,id,text:'',done:false});
  SanjoPresentation.openScene(scene);paint();
  return document.querySelectorAll('#catWater [data-kawarake]').length}'''
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        pg = await b.new_page(viewport={'width': 950, 'height': 1040}, service_workers='block'); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.clock.install(time='2026-12-18T14:00:00+09:00')
        await pg.goto(URL); await pg.clock.run_for(1600); await pg.evaluate(ENTER)
        keys0 = await pg.evaluate('Object.keys(localStorage).sort()')
        n = lambda act, rows, scene='veranda': pg.evaluate(SET, [act, rows, scene])
        check(await n('sleep', []) == 0, '没有记录时不画')
        check(await n('sleep', [['cat-water', 'prev']]) == 0, '只有前一天的记录时不画')
        check(await n('sleep', [['third-bowl', 'today']]) == 0, '《无人之茶》third-bowl 不算')
        for act in ['sleep', 'watch', 'near']:
            check(await n(act, [['cat-water', 'today']]) == 1, f'当天有 cat-water：猫 {act} 时画一只土器')
            if OUT:
                os.makedirs(OUT, exist_ok=True); await pg.wait_for_timeout(800)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'cat-water-{act}.png'))
        check(await n('sleep', [['cat-water', 'today']], 'study') == 0, '书斋不画')
        await pg.clock.run_for(2000)
        keys1 = await pg.evaluate('Object.keys(localStorage).sort()')
        check(set(keys1) <= set(keys0) | {k for k in keys1 if k.startswith('sanjo')}, '不新增存档键')
        check(not errs, '无页面报错' + (('：' + errs[0]) if errs else ''))
        await b.close()
asyncio.run(main())
print('cat-water: ' + ('全部通过' if not fails else f'{fails} 项未通过'))
sys.exit(1 if fails else 0)

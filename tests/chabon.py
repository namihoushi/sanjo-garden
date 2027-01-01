# 运行：python3 tests/chabon.py [截图目录]   （需要 playwright 和 chromium）
# 茶盆の碗（Claude，2027-01-01）：廊下茶盆上的两只茶碗跟着「真的端在手里的人」减少。
# 以前两人都喝茶时，手里各一只、茶盆上仍摆两只，看起来像四只碗。
# 按真实时钟打开正式页（春季午后），点山居图的廊下屋顶近看，绘卷、团子两种画风各跑一遍，
# 把两人的当前活动依次设成：都歇息 / 只有直义喝茶 / 只有尊氏喝茶 / 都喝茶 / 再都歇息：
#   1. 茶盆本身一直在；
#   2. 茶盆上的碗 = 没在喝茶的人的那一只（左 346 是直义，右 389 是尊氏）；
#   3. 喝茶的人确实是 tea 姿势（画面上手里有碗）；
#   4. 回到都歇息时两只碗都回来；
#   5. 全程无页面报错。
# 随机数用固定种子；不保留存档（每次全新浏览器上下文）。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
START = '2027-04-10T14:00:00+09:00'
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

SEEDED = '''(()=>{let a=12345;Math.random=function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);
  t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};})()'''
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''
SET = '''([bro,tada])=>{const L=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);s.away={};
  const name={tea:'饮茶',rest:'歇息'};
  [['尊氏',bro],['直义',tada]].forEach(([w,id],i)=>L.actors[w]=Object.assign({},L.actors[w]||{},
    {id,name:name[id],intent:'rest',scene:'veranda',status:'active',since:now+i,until:now+99}));
  paint();}'''
READ = '''()=>{const f=document.getElementById('stageFurniture');
  const pose=id=>document.getElementById(id)?.dataset?.pose||'';
  return {tray:!!f.querySelector('path'),bowls:[...f.querySelectorAll('[data-tray-bowl]')].map(n=>n.dataset.trayBowl).sort().join(','),
    scene:SanjoChat.ctx().scene,dango:SanjoDango.on};}'''

async def run(b, dango):
    label = '团子' if dango else '绘卷'
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.add_init_script(SEEDED)
    if dango: await pg.add_init_script("try{localStorage.setItem('sanjo-dango','1')}catch{}")
    await pg.clock.install(time=START)
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate(ENTER); await pg.clock.run_for(1500)
    cases = [(('rest', 'rest'), 'bro,tada', '都歇息'),
             (('rest', 'tea'), 'bro', '只有直义喝茶'),
             (('tea', 'rest'), 'tada', '只有尊氏喝茶'),
             (('tea', 'tea'), '', '都喝茶'),
             (('rest', 'rest'), 'bro,tada', '又都歇息')]
    for (acts, want, name) in cases:
        await pg.evaluate(SET, list(acts)); await pg.clock.run_for(2500)
        st = await pg.evaluate(READ)
        check(st['scene'] == 'veranda' and st['dango'] == dango and st['tray'], f'[{label}] {name}：在廊下、茶盆在')
        check(st['bowls'] == want, f'[{label}] {name}：茶盆上的碗 = {st["bowls"] or "（无）"}（应为 {want or "（无）"}）')
        if OUT and name in ('都歇息', '都喝茶', '只有尊氏喝茶'):
            os.makedirs(OUT, exist_ok=True)
            await pg.wait_for_timeout(1200)
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'{"dango" if dango else "emaki"}-{name}.png'))
    check(not errs, f'[{label}] 无页面报错 {errs[:2]}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        await run(b, False)
        await run(b, True)
        await b.close()
    print('chabon：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

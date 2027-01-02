# 运行：python3 tests/en-no-uchi.py [截图目录]   （需要 playwright 和 chromium）
# 縁の内（Claude，2027-01-02）：廊下近坐的猫（near）不把尾巴伸出廊缘。
# 廊下地板右侧是斜的廊缘（viewBox 约 (484,307)→(549,433)），坐猫的尾巴在锚点右侧约 39。
# 以前猫坐在尊氏（右座）身旁 x+56 时，尾巴越过廊缘、伸到雨里。现在右座改为稍靠前、靠内 (x+44, y+24)，
# 直义身旁（左座）不变 (x+56, y+14)。绘卷、团子两种画风都检查：锚点位置、尾巴不越过廊缘、#cat 仍是 near、无页面报错。
import asyncio, functools, http.server, os, re, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
START = '2027-04-10T10:29:40+09:00'
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''
SET = '''(who)=>{const L=s.livingHistory,now=L.cursor;s.away={};s.story=null;s.storyCaption='';L.invitation=null;
  ['尊氏','直义'].forEach(w=>L.actors[w]=Object.assign({},L.actors[w]||{},
    {id:'rest',name:'歇息',intent:'rest',scene:'veranda',status:'active',since:now,until:now+2}));
  L.garden.cat={action:'near',scene:'veranda',changed:now};
  L.quiet=Object.assign({},L.quiet||{},{cat:{id:who,scene:'veranda',changed:now}});
  L.recent=(L.recent||[]).filter(e=>e.id!=='winter-sun');paint();}'''
READ = '''()=>{const t=e=>{const m=/translate\\(([-\\d.]+) ([-\\d.]+)\\)/.exec(document.getElementById(e).querySelector('.figure-ground').getAttribute('transform'));return [+m[1],+m[2]]};
  return {cat:t('cat'),bro:t('bro'),tada:t('tada'),action:document.getElementById('cat').dataset.action||''}}'''
edge = lambda y: 484 + (y - 307) * .516

async def run(b, dango, who):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    if dango: await pg.add_init_script("try{localStorage.setItem('sanjo-dango','1')}catch{}")
    await pg.clock.install(time=START)
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate(ENTER); await pg.clock.run_for(20000)
    await pg.evaluate(SET, who)
    await pg.clock.run_for(1500); await pg.evaluate('paint()'); await pg.wait_for_timeout(900)
    st = await pg.evaluate(READ)
    style = 'dango' if dango else 'emaki'
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'en-no-uchi-{style}-{who}.png'))
    print(style, who, st)
    cx, cy = st['cat']; px, py = st[who]
    want = (44, 24) if who == 'bro' else (56, 14)
    check(st['action'] == 'near', f'{style} {who}: #cat 是 near')
    check(abs(cx - px - want[0]) < .6 and abs(cy - py - want[1]) < .6, f'{style} {who}: 锚点 = 人物 + {want}（实测 {cx-px:.0f},{cy-py:.0f}）')
    check(cx + 39 <= edge(cy) - 4 + .6, f'{style} {who}: 尾巴在廊缘以内（尾端 {cx+39:.0f} ≤ 廊缘 {edge(cy):.0f}）')
    check(not errs, f'{style} {who}: 无页面报错 {errs[:1]}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for dango in (False, True):
            for who in ('tada', 'bro'):
                await run(b, dango, who)
        await b.close()
    print('FAIL' if fails else 'PASS', fails)
    sys.exit(1 if fails else 0)
asyncio.run(main())

# 运行：python3 tests/neko-nobi.py [输出目录]   （需要 playwright 和 chromium）
# 伸びはその場で（Claude，2026-12-26，复核 #378 猫の伸び）：猫在廊下挨着某人（near）之后，若真实作息让它在同一房间伸懒腰，
# 画面上就在原地伸，不再在 0.74 s 里从尊氏膝旁滑过他的膝前、茶盘，滑到房间默认点（366,393）。
# 只是显示：按真实伸腰的那一格（garden.cat.changed）记住刚才的位置；直接载入就是伸腰（没有前一帧 near）、
# 或伸完以后的下一个动作，都照旧用房间的锚点。绘卷和团子两种画风，尊氏和直义两种访问对象。无页面报错。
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
GO = '''()=>{[...document.querySelectorAll('.mountain-context button')].find(b=>/近看|进入/.test(b.textContent)).click();}'''
# 两人都在廊下独立休息；猫 near 时 quiet.cat 指向访问对象，伸腰是访问结束后（changed+2）的真实动作。
SET = '''([who,act,dt])=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;delete h.invitation;
  const a=()=>({id:'rest',scene:'veranda',status:'active',since:h.cursor-1,until:h.cursor+20,intent:'rest'});
  h.actors={'尊氏':a(),'直义':a()};h.quiet=h.quiet||{};h.quiet.seats=h.quiet.seats||{};
  if(window.__c0==null)window.__c0=h.cursor;
  if(act==='near')h.quiet.cat={id:who,scene:'veranda',changed:window.__c0};else delete h.quiet.cat;
  h.garden.cat={scene:'veranda',action:act,changed:window.__c0+dt};
  paint();const g=document.getElementById('cat'),gr=g.querySelector('g');
  return {act:g.dataset.action,tf:[...g.querySelectorAll('[transform]')][0].getAttribute('transform')}}'''
# 只看承载位置的那个 ground 组自己的动画（团子的伸腰本身另有 CSS 动作，不算滑动）。
RUNNING = '''()=>document.getElementById('cat').querySelector('[transform]').getAnimations().filter(a=>a.playState==='running').length'''

async def page(b, dango):
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2026-10-20T10:10:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    await pg.evaluate(PICK, '廊下'); await pg.evaluate(GO); await pg.clock.run_for(1000)
    return ctx, pg, errs

async def visit(b, dango, who):
    tag = ('团子' if dango else '绘卷') + '·' + ('尊氏' if who == 'bro' else '直义')
    ctx, pg, errs = await page(b, dango)
    near = await pg.evaluate(SET, [who, 'near', 0]); await pg.wait_for_timeout(900)
    check(near['act'] == 'near', f'{tag} 猫挨着访问对象：{near["tf"]}')
    st = await pg.evaluate(SET, [who, 'stretch', 2])
    check(st['act'] == 'stretch', f'{tag} 访问结束后伸腰')
    check(st['tf'] == near['tf'], f'{tag} 伸腰留在原地：{st["tf"]}')
    check(await pg.evaluate(RUNNING) == 0, f'{tag} 伸腰时没有滑动动画')
    await pg.clock.run_for(400); await pg.wait_for_timeout(200)
    again = await pg.evaluate(SET, [who, 'stretch', 2])
    check(again['tf'] == near['tf'], f'{tag} 同一格里重绘仍在原地')
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.screenshot(path=os.path.join(OUT, f'neko-nobi-{"dango" if dango else "emaki"}-{who}.png'),
                            clip={'x': 300, 'y': 480, 'width': 600, 'height': 220})
    nxt = await pg.evaluate(SET, [who, 'watch', 3])
    check(nxt['tf'] != near['tf'], f'{tag} 伸完的下一个动作照旧用房间锚点：{nxt["tf"]}')
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def fresh(b, dango):
    tag = ('团子' if dango else '绘卷') + '·直接伸腰'
    ctx, pg, errs = await page(b, dango)
    st = await pg.evaluate(SET, ['bro', 'stretch', 2])
    check(st['tf'].startswith('translate(366 393)'), f'{tag} 没有前一帧 near，用房间锚点：{st["tf"]}')
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for dango in (0, 1):
            for who in ('bro', 'tada'): await visit(b, dango, who)
            await fresh(b, dango)
        await b.close()
    print('neko-nobi:', 'PASS' if not fails else f'{fails} FAIL')
    sys.exit(1 if fails else 0)
asyncio.run(main())

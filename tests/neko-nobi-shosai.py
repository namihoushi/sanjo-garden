# 运行：python3 tests/neko-nobi-shosai.py [输出目录]   （需要 playwright 和 chromium）
# 書斎の伸び（Claude，2026-12-30，验收 #518 猫の伸び）：书斋里 watch 满两格后，猫独立选择 stretch 并留在书斋时，
# 画面上在矮几右下同一个位置伸腰，不滑动、不翻转；两人作息在书斋（读书/画地藏）和都在小佛堂各一组，绘卷、团子两种画风。无页面报错。
# 注：这里从山居图「近看」进入，是浏览视图，人物本身不一定画出；这一组只确认猫的锚点不受两人作息影响。
# 只读：每组都是全新的浏览器上下文，测试手段直接设定猫的状态，不写存档。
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
# 书斋组：直义读书、尊氏画地藏都在书斋；佛堂组：两人都在小佛堂。猫 watch 在 c0，stretch 在 c0+2（#518 的条件）。
SET = '''([act,dt,people])=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;delete h.invitation;
  const cur=Math.floor(simMs()/900000);h.cursor=cur;if(window.__c0==null)window.__c0=cur;
  const a=(id,scene)=>({id,scene,status:'active',intent:scene==='study'?'project':'rest',since:cur-1,until:cur+20});
  h.actors=people?{'直义':a('reading','study'),'尊氏':a('jizo','study')}:{'直义':a('sutra','shrine'),'尊氏':a('jizo','shrine')};
  if(h.quiet)delete h.quiet.cat;
  h.garden.cat={scene:'study',action:act,changed:window.__c0+dt};
  paint();const g=document.getElementById('cat');
  return g?{act:g.dataset.action,tf:[...g.querySelectorAll('[transform]')][0].getAttribute('transform')}:null}'''
RUNNING = '''()=>document.getElementById('cat').querySelector('[transform]').getAnimations().filter(a=>a.playState==='running').length'''

async def run(b, dango, people):
    tag = ('团子' if dango else '绘卷') + ('·两人作息在书斋' if people else '·两人在佛堂')
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2026-12-20T10:10:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    await pg.evaluate(PICK, '书斋'); await pg.evaluate(GO); await pg.clock.run_for(1000)
    scene = await pg.evaluate("()=>document.querySelector('main > svg')?.dataset.scene")
    check(scene == 'study', f'{tag} 进入书斋近景（{scene}）')
    w = await pg.evaluate(SET, ['watch', 0, people]); await pg.wait_for_timeout(500)
    check(w and w['act'] == 'watch', f'{tag} 猫在书斋看着：{w and w["tf"]}')
    st = await pg.evaluate(SET, ['stretch', 2, people])
    check(st and st['act'] == 'stretch', f'{tag} 满两格后伸腰')
    check(st and st['tf'] == w['tf'], f'{tag} 伸腰留在原地：{st and st["tf"]}')
    check(await pg.evaluate(RUNNING) == 0, f'{tag} 伸腰时没有滑动动画')
    await pg.clock.run_for(400); await pg.wait_for_timeout(300)
    again = await pg.evaluate(SET, ['stretch', 2, people])
    check(again and again['tf'] == w['tf'], f'{tag} 同一格里重绘仍在原地')
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'neko-nobi-shosai-{"dango" if dango else "emaki"}-{"hito" if people else "kara"}.png'))
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (0, 1):
            for people in (1, 0): await run(b, dango, people)
        await b.close()
    print('neko-nobi-shosai:', 'PASS' if not fails else f'{fails} FAIL')
    sys.exit(1 if fails else 0)
asyncio.run(main())

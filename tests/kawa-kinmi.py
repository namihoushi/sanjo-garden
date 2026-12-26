# 运行：python3 tests/kawa-kinmi.py [输出目录]   （需要 playwright 和 chromium）
# 溪边近景人物站位（Claude，2026-12-26）：山居图点「溪边」→「到溪边近看」→ 跟随近景（scene=stream）。
# 两人在溪边的三种真实组合：同听水（listen×2）、各做溪边日课（尊氏 stones 寻圆石 × 直义 stream 观察溪流）、
# 一人听水一人观察溪流。每种组合下两人都可见、都在画面内、互不重叠，脚落在岸上（不落进画面底部的近岸水带）；
# 绘卷、团子两种画风，桌面和 iPhone 视口都测。存档不写入近景状态；返回山居全图；无页面报错。
# 给了输出目录就存近景截图。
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
  c.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return [...document.querySelectorAll('.mountain-context button')].map(b=>b.textContent)}'''
GO = '''()=>{[...document.querySelectorAll('.mountain-context button')].find(b=>/近看|进入/.test(b.textContent)).click();
  return {scene:document.querySelector('main > svg')?.dataset.scene||null,browsing:SanjoPresentation.browsing(),
    indoor:document.body.classList.contains('mountain-indoor'),label:document.querySelector('.mountain-return span')?.textContent}}'''
# 两人在溪边的真实活动（活动、时段都是当前 slot），只让作息画面去读它
SET = '''()=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;delete h.invitation;
  const a=(id,project)=>({id,scene:'stream',status:'active',since:h.cursor,until:h.cursor+20,attention:'water',...(project?{project}:{})});
  h.actors={'尊氏':a(...window.KAWA[0]),'直义':a(...window.KAWA[1])};paint();}'''
LOOK = '''()=>{const svg=document.querySelector('main > svg'),R=svg.getBoundingClientRect();
  const box=id=>{const e=document.getElementById(id),g=e?.querySelector('.figure-ground')||e;if(!e)return null;const r=g.getBoundingClientRect();
    return {x:r.x,y:r.y,w:r.width,h:r.height,shown:getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&e.style.opacity!=='0'&&r.width>8}};
  return {scene:svg?.dataset.scene,svg:{x:R.x,y:R.y,w:R.width,h:R.height},a:box('bro'),b:box('tada'),
    saved:/kawaKinmi|matsuKinmi|closeup|indoor/.test(JSON.stringify(s))}}'''

def inside(f, R):
    return f['x'] >= R['x'] - 2 and f['x'] + f['w'] <= R['x'] + R['w'] + 2 and f['y'] >= R['y'] - 2 and f['y'] + f['h'] <= R['y'] + R['h'] + 2
def overlap(p, q):
    w = min(p['x'] + p['w'], q['x'] + q['w']) - max(p['x'], q['x'])
    h = min(p['y'] + p['h'], q['y'] + q['h']) - max(p['y'], q['y'])
    return max(0, w) * max(0, h) / max(1, min(p['w'] * p['h'], q['w'] * q['h']))

COMBOS = (('听水×2', [['listen'], ['listen']]), ('寻圆石×观察溪流', [['stones', 'stones'], ['stream', 'stream']]), ('听水×观察溪流', [['listen'], ['stream', 'stream']]))
async def run(b, dango, phone, combo):
    name, kawa = combo
    tag = ('团子' if dango else '绘卷') + ('·iPhone' if phone else '·桌面') + '·' + name
    ctx = await (b.new_context(**b._pw.devices['iPhone 13'], service_workers='block') if phone else b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block'))
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-01-12T10:31:00+09:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    btns = await pg.evaluate(PICK, '溪边')
    check('到溪边近看' in btns, f'{tag} 溪边出现「到溪边近看」：{btns}')
    g = await pg.evaluate(GO)
    check(g['scene'] == 'stream' and g['indoor'] and not g['browsing'] and g['label'] == '溪边', f'{tag} 进入溪边跟随近景 {g}')
    await pg.evaluate(f'window.KAWA={kawa!r}'.replace("'", '"')); await pg.evaluate(SET); await pg.clock.run_for(1500); await pg.wait_for_timeout(300)
    i = await pg.evaluate(LOOK)
    a, c, R = i['a'], i['b'], i['svg']
    check(a and c and a['shown'] and c['shown'], f'{tag} 两人都可见')
    if a and c:
        check(inside(a, R) and inside(c, R), f'{tag} 两人都在画面内 尊氏{[round(a[k]) for k in "xywh"]} 直义{[round(c[k]) for k in "xywh"]} 画面{[round(R[k]) for k in "xywh"]}')
        ov = overlap(a, c)
        check(ov < .25, f'{tag} 两人重叠 {ov:.2f} < 0.25')
        for who, f in (('尊氏', a), ('直义', c)):
            foot = (f['y'] + f['h'] - R['y']) / R['h']
            check(foot < .87, f'{tag} {who} 脚在岸上（脚底 {foot:.2f} 画面高 < 0.87，不进近岸水带）')
    check(not i['saved'], f'{tag} 存档无近景状态')
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.screenshot(path=os.path.join(OUT, f'kawa-kinmi-{COMBOS.index(combo)}-{"dango" if dango else "emaki"}-{"phone" if phone else "desk"}.png'))
    await pg.evaluate("document.querySelector('.mountain-return button').click()")
    back = await pg.evaluate("({indoor:document.body.classList.contains('mountain-indoor'),map:!document.querySelector('.mountain-return').hidden})")
    check(not back['indoor'] and not back['map'], f'{tag} 返回山居全图')
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        b._pw = p
        for combo in COMBOS:
            for dango in (False, True):
                for phone in (False, True):
                    await run(b, dango, phone, combo)
        await b.close()
    print('kawa-kinmi:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

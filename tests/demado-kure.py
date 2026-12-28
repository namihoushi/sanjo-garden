# 运行：python3 tests/demado-kure.py [输出目录]   （需要 playwright 和 chromium）
# 出窓の暮色（Claude，2026-12-28）：书斋出窓拉开的那一格里，晴天低日时远山染上 tooyama、近坡染上 irihi，
# 与炉端、小佛堂的连子窗（tests/mado-kure.py）一致；金霞不染。正式页，绘卷和团子两种画风，2027-01-12（晴），
# 直义独自在书斋读书（窗开着）：
#   · 16:10（日高约 6°，下午还没结束、窗还开着；黄昏 period 时人已离开书斋）：远山、近坡的像素比把这两层去掉时更暗更暖（multiply 真的生效）；金霞像素不变；
#   · 12:00：没有这两层；
#   · 无页面报错。只读，不保留存档。
import asyncio, functools, http.server, io, os, sys, threading
from playwright.async_api import async_playwright
from PIL import Image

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
SET = '''()=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;delete h.invitation;
  const cur=Math.floor(simMs()/900000);h.cursor=cur;
  h.actors={'直义':{id:'reading',scene:'study',status:'active',intent:'project',since:cur,until:cur+4},
            '尊氏':{id:'jizo',scene:'shrine',status:'active',intent:'rest',since:cur,until:cur+4}};
  if(!Env.__k){const f=Env.at;Env.at=(...x)=>{const g=f(...x);return {...g,weather:{...g.weather,kind:'clear'}}};Env.__k=1;gardenCache={}}
  paint()}'''
# 出窓局部坐标（study-bay.js 的 niwa）→ 截图像素：远山、近坡、金霞
LOCAL = {'far': (114, 132), 'near': (100, 214), 'kasumi': (110, 100)}
PTS = '''(pts)=>{const g=document.querySelector('#studyBay > g');if(!g)return null;const m=g.getScreenCTM(),
  sv=document.querySelector('main > svg').getBoundingClientRect(),out={};
  for(const [k,[x,y]] of Object.entries(pts))out[k]=[(m.a*x+m.c*y+m.e-sv.x)/sv.width,(m.b*x+m.d*y+m.f-sv.y)/sv.height];return out}'''
INFO = '''()=>{const g=garden(),bay=document.querySelector('#studyBay');let st=null;try{st=JSON.parse(bay.dataset.state)}catch(e){}
  return {alt:+g.sun.alt.toFixed(1),kind:g.weather.kind,open:!!st?.open,kure:st?.kure||null,
    n:document.querySelectorAll('#studyBay .sb-kure,#studyBay .sb-akane').length}}'''

async def shot(pg):
    png = await pg.locator('main > svg').screenshot(animations='disabled')
    return png, Image.open(io.BytesIO(png)).convert('RGB')

async def run(b, dango):
    style = '团子' if dango else '绘卷'
    for hm in ('12:00', '16:10'):
        ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
        if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.clock.install(time=f'2027-01-12T{hm}:00+09:00')
        await pg.goto(URL); await pg.clock.run_for(2500)
        await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
        await pg.evaluate(PICK, '书斋'); await pg.evaluate(GO)
        await pg.evaluate(SET); await pg.clock.run_for(3000); await pg.evaluate('paint()'); await pg.wait_for_timeout(150)
        info = await pg.evaluate(INFO)
        check(info['open'] and info['kind'] == 'clear', f'{style} {hm} 书斋出窓开着、晴 {info["alt"]}°')
        if hm == '12:00':
            check(info['kure'] is None and info['n'] == 0, f'{style} 正午：没有暮色层')
        else:
            check(info['kure'] and info['n'] == 2, f'{style} 低日：远山、近坡两层 {info["kure"]}')
            pts = await pg.evaluate(PTS, LOCAL)
            on_png, on = await shot(pg)
            await pg.evaluate("()=>document.querySelectorAll('#studyBay .sb-kure,#studyBay .sb-akane').forEach(n=>n.setAttribute('opacity',0))")
            _, off = await shot(pg)
            px = lambda im, k: im.getpixel((int(pts[k][0] * im.size[0]), int(pts[k][1] * im.size[1])))
            lum = lambda c: sum(c)
            (f1, f0), (n1, n0), (k1, k0) = [(px(on, k), px(off, k)) for k in ('far', 'near', 'kasumi')]
            check(lum(f1) < lum(f0) - 15 and f1[0] - f1[2] > f0[0] - f0[2], f'{style} 低日：远山更暗更暖 {f0}→{f1}')
            check(lum(n1) < lum(n0) - 8 and n1[0] - n1[2] > n0[0] - n0[2] - 1, f'{style} 低日：近坡染上入り日 {n0}→{n1}')
            check(max(abs(k1[i] - k0[i]) for i in range(3)) <= 2, f'{style} 低日：金霞不染 {k0}→{k1}')
            if OUT:
                os.makedirs(OUT, exist_ok=True)
                open(os.path.join(OUT, f'demado-kure-{"dango" if dango else "emaki"}.png'), 'wb').write(on_png)
                off.save(os.path.join(OUT, f'demado-kure-{"dango" if dango else "emaki"}-off.png'))
        check(not errs, f'{style} {hm} 无页面报错 {errs[:2]}')
        await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True): await run(b, dango)
        await b.close()
    print('demado-kure:', 'ALL OK' if not fails else f'{fails} NG')
    sys.exit(1 if fails else 0)
asyncio.run(main())

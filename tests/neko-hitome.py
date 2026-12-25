# 运行：python3 tests/neko-hitome.py [输出目录]   （需要 playwright 和 chromium）
# 猫の片目（Claude，2026-12-19）：猫のひと遊び（#141）伸爪的那一分钟，绘卷的猫睁开靠爪子那一侧的眼（琥珀色、竖瞳），
# 另一只仍是闭着的引目；伸爪结束后回到原来两只闭眼。检查
#   1. 伸爪时：原来的闭眼（[data-cat-eyes]）隐藏，added 层里有前爪和一只睁眼、一只闭眼；睁眼落在猫头的范围里（舞台坐标），
#      而且在原来左眼的位置（误差 2）；
#   2. 下一分钟（不伸爪）：原来的闭眼显示，added 里没有睁眼和前爪；
#   3. 团子画风伸爪时本来就是睁眼（不画闭眼弧），不叠绘卷的眼；全程无页面报错。
# 这里只在页面里临时替换 SanjoCompanionship.catPaw / catObserver 来固定「这一分钟有没有伸爪」，其余是真实 presentation，不写存档。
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

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''
MUTE = '''()=>{const d=document.getElementById('dialog');
  for(const n of [d,d.nextElementSibling])Object.defineProperty(n,'textContent',{get:()=>'',set:()=>{},configurable:true})}'''
PUT = '''(paw)=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);
  s.away={};s.story=null;s.storyCaption='';delete h.invitation;
  h.actors['尊氏']={id:'rest',scene:'veranda',status:'active',since:now,until:now+99,intent:'rest'};
  h.actors['直义']={id:'rest',scene:'veranda',status:'active',since:now+1,until:now+99,intent:'rest'};
  h.garden.cat={action:'near',scene:'veranda',changed:now};
  SanjoCompanionship.current=()=>({room:'veranda',kind:'nearby',cat:true});
  SanjoCompanionship.catPaw=()=>paw;SanjoCompanionship.catObserver=()=>null;
  SanjoPresentation.openScene('veranda',{follow:true});paint();}'''
LOOK = '''()=>{const m=document.querySelector('main > svg').getScreenCTM().inverse();
  const box=n=>{const b=n.getBoundingClientRect(),p=new DOMPoint(b.x,b.y).matrixTransform(m),q=new DOMPoint(b.right,b.bottom).matrixTransform(m);
    return [+p.x.toFixed(1),+p.y.toFixed(1),+q.x.toFixed(1),+q.y.toFixed(1)]};
  const c=document.getElementById('cat'),eyes=c.querySelector('[data-cat-eyes]'),eye=c.querySelector('[data-cat-eye] path');
  const head=c.querySelector('path[d^="M291 360"]'),doll=c.querySelector('.dango');
  return {action:c.dataset.action,opacity:c.style.opacity,eyesShown:!!eyes&&getComputedStyle(eyes).display!=='none',
    eyesBox:eyes?box(eyes):null,eye:eye?box(eye):null,eyeCount:c.querySelectorAll('[data-cat-eye]').length,
    closed:c.querySelectorAll('[data-cat-eye] path[d^="M-18 -27"]').length,
    paw:c.querySelectorAll('[data-cat-paw]').length,dangoPaw:c.querySelectorAll('.dango [data-cat-paw]').length,
    eyeVisible:!!eye&&eye.getBoundingClientRect().width>0,head:head?box(head):null,
    dango:!!doll,dangoShut:c.innerHTML.includes('M-33 -21q4 4 8 0'),dangoOpen:(c.querySelector('.dango')?.innerHTML.match(/<ellipse[^>]*rx="2"[^>]*ry="3"/g)||[]).length}}'''

async def run(b, dango):
    tag = '团子' if dango else '绘卷'
    ctx = await b.new_context(viewport={'width': 950, 'height': 1040}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-05-10T12:02:20+09:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.evaluate(ENTER); await pg.evaluate(MUTE)
    await pg.clock.run_for(40000)
    await pg.evaluate(PUT, True); await pg.wait_for_timeout(400)
    i = await pg.evaluate(LOOK)
    print(f'  {tag} 伸爪：', i)
    check(i['action'] == 'paw' and i['opacity'] == '1' and i['paw'] >= 1, f'{tag} 猫在伸爪（{i["action"]}）')
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'neko-hitome-{"dango" if dango else "emaki"}.png'))
    if dango:
        check(i['dango'] and not i['dangoShut'] and i['dangoOpen'] == 2, f'{tag} 团子猫伸爪时睁着两眼（{i["dangoOpen"]}），不画闭眼弧')
        check(i['dangoPaw'] == 1 and not i['eyeVisible'], f'{tag} 团子的前爪在；绘卷的身体隐藏，看不到绘卷的睁眼')
    else:
        check(not i['eyesShown'], f'{tag} 原来的两只闭眼隐藏')
        check(i['eyeCount'] == 1 and i['closed'] == 1, f'{tag} added 里一只睁眼、一只闭眼（{i["eyeCount"]}，{i["closed"]}）')
        e, h = i['eye'], i['head']
        check(e and h and e[0] >= h[0] and e[2] <= h[2] and e[1] >= h[1] and e[3] <= h[3], f'{tag} 睁眼在猫头里（眼 {e}，头 {h}）')
    await pg.evaluate(PUT, False); await pg.wait_for_timeout(400)
    j = await pg.evaluate(LOOK)
    print(f'  {tag} 复原：', j)
    check(j['action'] == 'near' and j['paw'] == 0 and j['eyeCount'] == 0, f'{tag} 下一分钟：不伸爪，没有睁眼（{j["action"]}）')
    if not dango:
        check(j['eyesShown'], f'{tag} 原来的两只闭眼回来')
        # 两分钟里猫的位置可能不同，所以都量相对于猫头包围盒左上角的位置。原来的左眼 M298 352q3 2 6 0
        # 是两眼路径（298–315）左端 6 个单位那一段，中心在 3/17 处
        e, c, h0, h1 = i['eye'], j['eyesBox'], i['head'], j['head']
        ex, ey = (e[0] + e[2]) / 2 - h0[0], (e[1] + e[3]) / 2 - h0[1]
        lx, ly = c[0] + (c[2] - c[0]) * 3 / 17 - h1[0], (c[1] + c[3]) / 2 - h1[1]
        check(abs(ex - lx) < 2 and abs(ey - ly) < 2, f'{tag} 睁眼在原来左眼的位置（相对猫头 {ex:.1f},{ey:.1f} ↔ {lx:.1f},{ly:.1f}）')
    else:
        check(j['dangoPaw'] == 0 and j['dangoOpen'] == 2, f'{tag} 复原后团子猫收回前爪')
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        await run(b, False); await run(b, True)
        await b.close()
    print('neko-hitome：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)
asyncio.run(main())

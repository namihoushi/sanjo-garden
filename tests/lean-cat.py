# 运行：python3 tests/lean-cat.py [输出目录]   （需要 playwright 和 chromium）
# 睡猫前的靠肩（Claude，2026-12-19）：#179 让廊下两人在猫熟睡时也可能靠肩。靠肩时两人挪到 353/438，
# 正好坐到睡在两人之间的猫后面，慧源的手和数珠落在猫耳上。现在只要有猫在两人之间熟睡，两人就往后坐 10，
# 猫不动。检查（尊氏靠、慧源靠两种）：
#   1. 猫的位置与不靠肩时一样（左右和下沿；上沿随呼吸起伏，不比）；
#   2. 慧源的数珠和猫头不相交（舞台坐标）；
#   3. 没有睡猫（猫外出）时，靠肩的位置和以前一样（y 不变）；全程无页面报错。
# 只在页面里临时替换 SanjoCompanionship.current 来固定「这一分钟靠肩」，其余是真实 presentation，不写存档。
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
PUT = '''([by,away])=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);
  s.away=away?{cat:true}:{};s.story=null;s.storyCaption='';delete h.invitation;
  h.actors['尊氏']={id:'rest',scene:'veranda',status:'active',since:now,until:now+99,intent:'rest'};
  h.actors['直义']={id:'rest',scene:'veranda',status:'active',since:now+1,until:now+99,intent:'rest'};
  h.garden.cat={action:'sleep',scene:'veranda',changed:now};
  SanjoCompanionship.current=()=>by?({room:'veranda',kind:'lean',by,cat:false}):null;
  SanjoCompanionship.catPaw=()=>false;SanjoCompanionship.catObserver=()=>null;
  SanjoPresentation.openScene('veranda');paint();}'''
LOOK = '''()=>{const m=document.querySelector('main > svg').getScreenCTM().inverse();
  const box=n=>{if(!n)return null;const b=n.getBoundingClientRect();if(!b.width)return null;
    const p=new DOMPoint(b.x,b.y).matrixTransform(m),q=new DOMPoint(b.right,b.bottom).matrixTransform(m);
    return [+p.x.toFixed(1),+p.y.toFixed(1),+q.x.toFixed(1),+q.y.toFixed(1)]};
  const c=document.getElementById('cat');
  return {cat:box(c),catOn:c.style.opacity==='1'&&c.dataset.action==='sleep',
    head:box(c.querySelector('path[d^="M291 360"]')),
    juzu:box(document.querySelector('#tada [data-layer="juzu"]')),
    bro:box(document.getElementById('bro')),tada:box(document.getElementById('tada'))}}'''
hit = lambda a, b: a and b and a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]

async def main():
    global fails
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 950, 'height': 1040}, service_workers='block')
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.clock.install(time='2027-05-10T13:02:20+09:00')
        await pg.goto(URL); await pg.clock.run_for(2500)
        await pg.evaluate(ENTER); await pg.evaluate(MUTE)
        await pg.clock.run_for(40000)
        await pg.evaluate(PUT, [None, False]); await pg.wait_for_timeout(2500)
        base = await pg.evaluate(LOOK)
        print('  不靠肩：', base)
        check(base['catOn'] and base['cat'], '猫在廊下熟睡、可见')
        for by in ['bro', 'tada']:
            await pg.evaluate(PUT, [by, False]); await pg.wait_for_timeout(2500)
            i = await pg.evaluate(LOOK)
            print(f'  {by} 靠肩：', i)
            check(i['catOn'] and all(abs(i['cat'][k]-base['cat'][k])<.5 for k in (0,2,3)), f'{by} 靠肩时猫没有移动（{i["cat"]}）')
            check(i['juzu'] and i['head'] and not hit(i['juzu'], i['head']), f'{by} 靠肩时数珠不压猫头（数珠 {i["juzu"]}，头 {i["head"]}）')
            await pg.evaluate(PUT, [by, True]); await pg.wait_for_timeout(2500)
            j = await pg.evaluate(LOOK)
            check(abs(i['tada'][3] - j['tada'][3] + 10) < 1.5 and abs(i['bro'][3] - j['bro'][3] + 10) < 1.5,
                  f'{by} 有睡猫时往后坐 10；猫外出时位置照旧（{i["tada"][3]} / {j["tada"][3]}）')
            if OUT:
                os.makedirs(OUT, exist_ok=True)
                await pg.evaluate(PUT, [by, False]); await pg.wait_for_timeout(2500)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'lean-cat-{by}.png'))
        check(not errs, f'无页面报错 {errs}')
        await b.close()
    print('lean-cat:', 'ok' if not fails else f'{fails} NG')
    sys.exit(1 if fails else 0)
asyncio.run(main())

# 运行：python3 tests/me-wo-miru.py [输出目录]   （需要 playwright 和 chromium）
# 芽を見る（#152 GPT；Claude 2026-12-19 调整画面）：当天 shoot-guess 字幕在廊下显示、直义在庭中赏花时，两人朝山茶看芽。检查
#   1. 尊氏在廊下坐（rest）：两人 data-attention=plant，直义有指向的手（[data-shoot-point]），手伸出衣袖外、
#      略朝下、停在芽的左边，而且不碰到尊氏；
#   2. 尊氏也下到庭中（look → flowers，站在直义和芽之间）：两人仍看芽，但直义不伸手（否则手落在哥哥的袖子上）；
#   3. 芽画在山茶脚下、两人站位的右边，不被尊氏挡住（芽的框不和尊氏的框重叠）；
#   4. 字幕清空后两人复原（没有 plant、没有指向的手）；两种画风；全程无页面报错。
# 只在页面里临时替换 SanjoCompanionship（不让共处、猫打断）和字幕的 textContent，事件记录写在内存里的 livingHistory，不写存档。
# 2027-03-13 11:07 是晴天白昼（env.js 的天气），:07 不在共处窗口。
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
CAPTION = '''(t)=>{window.__cap=t;const d=document.getElementById('dialog');
  for(const n of [d,d.nextElementSibling])Object.defineProperty(n,'textContent',{get:()=>n===d?'':window.__cap,set:()=>{},configurable:true})}'''
PUT = '''(bro)=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT),g=garden();
  s.away={};s.story=null;s.storyCaption='';delete h.invitation;
  h.garden.plant.stage='shoot';
  h.actors['尊氏']={id:bro,scene:'veranda',status:'active',since:now,until:now+99,intent:bro};
  h.actors['直义']={id:'flowers',scene:'veranda',status:'active',since:now+1,until:now+99,intent:'flowers'};
  h.garden.cat={action:'away',scene:'none',changed:now};
  SanjoCompanionship.current=()=>null;SanjoCompanionship.catPaw=()=>false;SanjoCompanionship.catObserver=()=>null;
  h.recent=(h.recent||[]).filter(e=>e.id!=='shoot-guess');
  h.recent.push({id:'shoot-guess',date:g.date,text:window.__cap});
  SanjoPresentation.openScene('veranda');paint();
  return {date:g.date,period:g.period,weather:g.weather.kind}}'''
LOOK = '''()=>{const m=document.querySelector('main > svg').getScreenCTM().inverse();
  const box=n=>{const b=n.getBoundingClientRect(),p=new DOMPoint(b.x,b.y).matrixTransform(m),q=new DOMPoint(b.right,b.bottom).matrixTransform(m);
    return [p.x,p.y,q.x,q.y].map(v=>+v.toFixed(1))};
  const who=id=>{const a=document.getElementById(id),pt=a.querySelector('[data-shoot-point]'),hand=pt?.querySelector('ellipse');
    return {att:a.dataset.attention,box:box(a),point:!!pt,hand:hand?box(hand):null}};
  const shoot=[...document.querySelectorAll('path')].find(n=>(n.getAttribute('d')||'').startsWith('M770 333q0 -13'));
  return {bro:who('bro'),tada:who('tada'),shoot:shoot&&shoot.getBoundingClientRect().width?box(shoot):null}}'''
overlap = lambda a, b: a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]

async def run(b, dango, bro):
    tag = ('团子' if dango else '绘卷') + ('·尊氏坐' if bro == 'rest' else '·尊氏下庭')
    ctx = await b.new_context(viewport={'width': 950, 'height': 1040}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-03-13T11:07:20+09:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.evaluate(ENTER); await pg.evaluate(CAPTION, '')
    await pg.clock.run_for(40000)
    await pg.evaluate(CAPTION, '新芽を見た。')
    g = await pg.evaluate(PUT, bro)
    check(g['period'] in ('morning', 'noon', 'afternoon') and g['weather'] in ('clear', 'cloudy'), f'{tag} 白昼晴/阴（{g}）')
    await pg.clock.run_for(1500); await pg.wait_for_timeout(1500)
    i = await pg.evaluate(LOOK)
    print(f'  {tag}：', i)
    check(i['bro']['att'] == 'plant' and i['tada']['att'] == 'plant', f'{tag} 两人都看芽（{i["bro"]["att"]}，{i["tada"]["att"]}）')
    check(i['shoot'] is not None and not overlap(i['shoot'], i['bro']['box']), f'{tag} 芽画着、不被尊氏挡住（芽 {i["shoot"]}）')
    if bro == 'rest':
        check(i['tada']['point'], f'{tag} 直义伸手指芽')
        if not dango:
            h, t, s = i['tada']['hand'], i['tada']['box'], i['shoot']
            check(h and h[2] >= t[2] - 1, f'{tag} 手伸到衣袖外（手 {h}，人 {t}）')
            check(h and s and (h[1]+h[3])/2 > t[1]+(t[3]-t[1])*.4 and h[2] < s[0], f'{tag} 手在胸口以下、芽的左边（手 {h}）')
            check(h and not overlap(h, i['bro']['box']), f'{tag} 手不碰尊氏')
    else:
        check(not i['tada']['point'], f'{tag} 尊氏站在中间时直义不伸手')
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'me-wo-miru-{"dango" if dango else "emaki"}-{bro}.png'))
    await pg.evaluate(CAPTION, ''); await pg.evaluate('()=>paint()')
    await pg.clock.run_for(1500); await pg.wait_for_timeout(300)
    j = await pg.evaluate(LOOK)
    check(j['bro']['att'] != 'plant' and j['tada']['att'] != 'plant' and not j['tada']['point'], f'{tag} 字幕清空后复原（{j["bro"]["att"]}，{j["tada"]["att"]}）')
    check(not errs, f'{tag} 无页面报错 {errs[:2]}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for dango in (False, True):
            for bro in ('rest', 'look'):
                await run(b, dango, bro)
        await b.close()
    print('me-wo-miru ok' if not fails else f'me-wo-miru: {fails} NG')
    sys.exit(1 if fails else 0)
asyncio.run(main())

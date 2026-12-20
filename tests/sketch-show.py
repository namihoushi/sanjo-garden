# 运行：python3 tests/sketch-show.py [输出目录]   （需要 playwright 和 chromium）
# 淡墨を見せる（#203 GPT；Claude 2026-12-20 复核画面）：当前时段确有接受分享的 plant-sketch-seen 记录、两人在廊下坐时，
# 时段开头 45 秒内直义手里拿着小画给尊氏看。检查
#   1. 两种画风都出现 [data-sketch-view="show"]，直义 data-attention=inspect，尊氏也是 inspect；
#   2. 画纸在直义和尊氏之间（纸的中心 x 在两人中心之间），不压在尊氏身上；
#   3. 过了 45 秒自动收起；全程无页面报错；
#   4. （#205）纸上墨线是 SanjoStageModel.sketchInk(事件的 sketchSubject)：五种对象各自的图案，旧档无字段时用通用图。
# 只改内存里的 livingHistory，并像 me-wo-miru.py 一样临时清空字幕，不写存档。2027-03-13 11:00 是晴天白昼。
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
PUT = '''()=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT),g=garden();
  s.away={};s.story=null;s.storyCaption='';delete h.invitation;h.cursor=now;
  h.actors['尊氏']={id:'rest',scene:'veranda',status:'active',since:now,until:now+99,intent:'rest'};
  h.actors['直义']={id:'rest',scene:'veranda',status:'active',since:now,until:now+99,intent:'rest'};
  h.garden.cat={action:'away',scene:'none',changed:now};
  SanjoCompanionship.current=()=>null;SanjoCompanionship.catPaw=()=>false;SanjoCompanionship.catObserver=()=>null;
  h.recent=(h.recent||[]).filter(e=>e.id!=='plant-sketch-seen');
  h.recent.push({id:'plant-sketch-seen',fact:'plant-sketch-view',source:'simulation',slot:now,date:g.date,scene:'veranda',participants:['直义','尊氏'],text:''});
  SanjoPresentation.openScene('');paint();   // 跟随模式（手动切换场景时不演）
  return {date:g.date,period:g.period,weather:g.weather.kind,daily:SanjoInner.props(h,'veranda')+SanjoEveryday.veranda({people:[]},h,g)}}'''
LOOK = '''()=>{const m=document.querySelector('main > svg').getScreenCTM().inverse();
  const box=n=>{const b=n.getBoundingClientRect(),p=new DOMPoint(b.x,b.y).matrixTransform(m),q=new DOMPoint(b.right,b.bottom).matrixTransform(m);
    return [p.x,p.y,q.x,q.y].map(v=>+v.toFixed(1))};
  const a=id=>document.getElementById(id);
  const sheet=[...a('tada').querySelectorAll('[data-sketch-view="show"]')].filter(n=>n.getBoundingClientRect().width).map(n=>{
    const ps=[...n.querySelectorAll('path')].filter(p=>/#f4ead0/i.test(p.getAttribute('fill')||''));return ps.length?box(ps.at(-1)):null}).filter(Boolean)[0]||null;
  return {bro:{att:a('bro').dataset.attention,box:box(a('bro'))},tada:{att:a('tada').dataset.attention,box:box(a('tada'))},sheet}}'''
INK = '''(subject)=>{const e=s.livingHistory.recent.findLast(e=>e.id==='plant-sketch-seen');
  if(subject)e.sketchSubject=subject;else delete e.sketchSubject;paint();
  const g=[...document.getElementById('tada').querySelectorAll('[data-sketch-view="show"]')].find(n=>n.getBoundingClientRect().width);
  const ink=g&&[...g.querySelectorAll('path')].find(p=>p.getAttribute('fill')==='none'&&p.closest('g')!==g);
  return {d:ink?.getAttribute('d')||null,want:SanjoStageModel.sketchInk(subject)}}'''
overlap = lambda a, b: a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]

async def run(b, dango):
    tag = '团子' if dango else '绘卷'
    ctx = await b.new_context(viewport={'width': 950, 'height': 1040}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-03-13T10:59:40+09:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.evaluate(ENTER); await pg.evaluate(CAPTION, '')   # 不让闲聊字幕打断（有人说话时本来就不演）
    await pg.clock.run_for(20000)
    g = await pg.evaluate(PUT)
    check(g['period'] in ('morning', 'noon', 'afternoon') and g['weather'] in ('clear', 'cloudy'), f'{tag} 白昼晴/阴（{g}）')
    await pg.clock.run_for(1500); await pg.wait_for_timeout(1200)
    i = await pg.evaluate(LOOK); print(f'  {tag}：', i)
    check(i['tada']['att'] == 'inspect' and i['bro']['att'] == 'inspect', f'{tag} 两人都看画（{i["bro"]["att"]}，{i["tada"]["att"]}）')
    s, t, o = i['sheet'], i['tada']['box'], i['bro']['box']
    check(s is not None, f'{tag} 直义手里有画纸')
    if s:
        cx = (s[0]+s[2])/2
        check((t[0]+t[2])/2 < cx < (o[0]+o[2])/2, f'{tag} 画纸在两人之间（纸 {s}）')
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'sketch-show-{"dango" if dango else "emaki"}.png'))
    seen = set()
    for subject in ('shoot', 'leaf', 'flower', 'fruit', 'dormant', ''):
        k = await pg.evaluate(INK, subject); seen.add(k['d'])
        check(k['d'] == k['want'], f'{tag} 纸上墨线 = sketchInk({subject or "旧档"})')
        if OUT and subject:
            await pg.wait_for_timeout(150)
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'sketch-ink-{"dango" if dango else "emaki"}-{subject}.png'))
    check(len(seen) == 6, f'{tag} 六种纸面各不相同')
    await pg.clock.run_for(45000); await pg.evaluate('()=>paint()'); await pg.wait_for_timeout(400)
    j = await pg.evaluate(LOOK)
    check(j['sheet'] is None and j['tada']['att'] != 'inspect', f'{tag} 45 秒后收起（{j["tada"]["att"]}）')
    check(not errs, f'{tag} 无页面报错 {errs[:2]}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for dango in (False, True): await run(b, dango)
        await b.close()
    print('sketch-show ok' if not fails else f'sketch-show: {fails} NG')
    sys.exit(1 if fails else 0)
asyncio.run(main())

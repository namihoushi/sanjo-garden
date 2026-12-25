# 运行：python3 tests/neko-negaeri.py [输出目录]   （需要 playwright 和 chromium）
# 猫の寝返り（#348）的画面回归（Claude，2026-12-25）。用真实的 SanjoQuiet.catNapShape 和跟随近景（openScene(…,{follow:true})）：
# 先像玩家一样从山居图点廊下 →「到廊下近看」，再切到要测的近景；猫在廊下／书斋的地板上真实午睡（garden.cat.action=sleep，changed=token），按真实时钟逐段检查同一次午睡里：
#   token%4===2（地板）：phase 31–42 蜷缩（body transform scale(.92 1)、尾巴收起），43–50 普通轮廓（无 transform、尾巴原样），
#                        51–70 舒展（scale(1.04 .91)），71 以后回到普通；全程猫的落地点（figure-ground translate）不变；
#   token%4===1：只蜷缩，不舒展；
#   炉端（robata）token%4===2：仍只用窄轮廓，从不出现 scale(1.04 .91)。
# phase 允许 ±2 秒（真实时钟和 paint 的间隔），检查点都取在各段中间。
# 绘卷、团子两种画风都测；存档里不出现 catNapShape；无页面报错。给了输出目录就存三个阶段的截图。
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
# 两人去别处（溪边），只留猫在 scene 地板上睡；token 取 cursor 往前、满足 token%4===mod 的最近值
SET = '''([scene,mod])=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;
  const actor=id=>({id,scene:'stream',status:'active',since:h.cursor,until:h.cursor+20});
  h.actors={'尊氏':actor('stream-watch'),'直义':actor('stream-watch')};delete h.invitation;
  let t=h.cursor-1;while(((t%4)+4)%4!==mod)t--;
  h.garden.cat={scene,action:'sleep',changed:t};
  SanjoPresentation.openScene(scene,{follow:true});paint();return {token:t,cursor:h.cursor===Math.floor(simMs()/900000)}}'''
# 让真实时钟走到 phase 处（phase=(sec%101+token%101)%101）还需要的毫秒
WAIT = '''([token,phase])=>{const sec=Math.floor(simMs()/1000);
  const want=((phase-token%101)%101+101)%101;let d=((want-sec%101)%101+101)%101;if(d<2)d+=101;
  return d*1000-(simMs()%1000)+300}'''
LOOK = r'''()=>{const c=document.getElementById('cat'),g=c.querySelector('.figure-ground'),body=g.children[1];
  const tail=c.querySelector('[data-cat-nap-tail]');const h=s.livingHistory;
  return {shape:body.getAttribute('transform')||'',action:c.dataset.action,visible:getComputedStyle(c.ownerSVGElement).display!=='none'&&g.getBoundingClientRect().width>20,scene:document.querySelector('main > svg')?.dataset.scene||null,
    tucked:tail?.getAttribute('d').startsWith('M352 372Q372'),ground:g.getAttribute('transform'),
    phase:((Math.floor(simMs()/1000)%101)+h.garden.cat.changed%101)%101,saved:JSON.stringify(s).includes('catNapShape'),
    browsing:SanjoPresentation.browsing()}}'''
CURL, LONG = 'scale(.92 1)', 'scale(1.04 .91)'

async def run(b, dango, scene, mod, plan):
    tag = ('团子' if dango else '绘卷') + f'·{scene}·token%4={mod}'
    ctx = await b.new_context(viewport={'width': 950, 'height': 1040}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-01-12T13:31:00+09:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('.mountain-roof[data-cover="veranda"]', state='attached'); await pg.evaluate(ENTER); await pg.evaluate(MUTE)
    r = await pg.evaluate(SET, [scene, mod]); token = r['token']
    check(r['cursor'], f'{tag} 当前 slot 对上 token={token}')
    seat = None
    for phase, expect, tucked in plan:
        await pg.clock.run_for(await pg.evaluate(WAIT, [token, phase]))
        await pg.evaluate('paint()'); await pg.wait_for_timeout(120)
        i = await pg.evaluate(LOOK)
        seat = seat or i['ground']
        ok = i['visible'] and abs(i['phase'] - phase) <= 2 and i['action'] == 'sleep' and i['shape'] == expect and not i['browsing']
        if tucked is not None: ok = ok and i['tucked'] == tucked
        check(ok, f'{tag} phase {i["phase"]}{"" if i["visible"] else "（猫不可见！）"}：{i["shape"] or "普通"}，尾巴{"收" if i["tucked"] else "放"}（期待 {expect or "普通"}）')
        check(i['ground'] == seat and not i['saved'], f'{tag} phase {phase} 落地点不变、存档无 catNapShape')
        if OUT and mod == 2 and scene == 'veranda':
            os.makedirs(OUT, exist_ok=True)
            box = await pg.evaluate("(()=>{const r=document.querySelector('#cat .figure-ground').getBoundingClientRect();return {x:r.x-40,y:r.y-40,width:r.width+80,height:r.height+80}})()")
            await pg.screenshot(path=os.path.join(OUT, f'neko-negaeri-{"dango" if dango else "emaki"}-{phase}.png'), clip=box)
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        turn = [(35, CURL, True), (46, '', False), (60, LONG, False), (80, '', False)]
        for dango in (False, True):
            await run(b, dango, 'veranda', 2, turn)
            await run(b, dango, 'study', 2, turn)
            await run(b, dango, 'veranda', 1, [(35, CURL, True), (46, CURL, True), (60, CURL, True), (80, '', False)])
            await run(b, dango, 'robata', 2, [(35, CURL, None), (46, CURL, None), (60, CURL, None)])
        await b.close()
    print('neko-negaeri: ' + ('全部通过' if not fails else f'{fails} 项失败'))
    sys.exit(1 if fails else 0)
asyncio.run(main())

# 运行：python3 tests/neko-mimi-futatsu.py [输出目录]   （需要 playwright 和 chromium）
# 猫の耳二つ（#350）的画面回归（Claude，2026-12-25）。用真实的 SanjoQuiet.catWatchEar 和跟随近景：
# 先像玩家一样从山居图点廊下 →「到廊下近看」，再切到要测的近景；两人在溪边，猫在廊下／书斋／炉端真实 watch
# （garden.cat.action=watch，changed=token），按真实时钟检查同一次 watch 里画面上的耳朵：
#   token%3!==0 且 token%4===1（奇数，side=+1）：phase 26–29 右耳转（+1），30–35 回正，36–38 左耳转（−1），39 以后回正；
#   token%4===3 且 token%3!==0：只有 26–29 的一次右耳转，36–38 不动；
#   token%3===0：从不转耳。
# 「画面上的耳朵」：绘卷画风读 [data-cat-head-outline] 的 d，团子画风读团子猫头的 path；两种画风都测。
# phase 允许 ±1 秒（检查点取在各段中间）；同时断言猫真的可见、落地点不变、存档里没有 catWatchEar、无页面报错。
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
# 两人去溪边，只留猫在 scene 里 watch；token 取 cursor 往前、满足 token%12===mod 的最近值
SET = '''([scene,mod])=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;
  const actor=id=>({id,scene:'stream',status:'active',since:h.cursor,until:h.cursor+20});
  h.actors={'尊氏':actor('stream-watch'),'直义':actor('stream-watch')};delete h.invitation;
  let t=h.cursor-1;while(((t%12)+12)%12!==mod)t--;
  h.garden.cat={scene,action:'watch',changed:t};
  SanjoPresentation.openScene(scene,{follow:true});paint();return {token:t,cursor:h.cursor===Math.floor(simMs()/900000)}}'''
# 让真实时钟走到 phase 处（phase=(sec%79+token%79)%79）还需要的毫秒
WAIT = '''([token,phase])=>{const sec=Math.floor(simMs()/1000);
  const want=((phase-token%79)%79+79)%79;let d=((want-sec%79)%79+79)%79;if(d<2)d+=79;
  return d*1000-(simMs()%1000)+300}'''
LOOK = r'''()=>{const c=document.getElementById('cat'),g=c.querySelector('.figure-ground');const h=s.livingHistory;
  const html=c.innerHTML;
  const emaki=c.querySelector('[data-cat-head-outline]')?.getAttribute('d')||'';
  const ear=(html.includes('L289 331')||html.includes('L-47 -42'))?-1:(html.includes('L329 331')||html.includes('L8 -42'))?1:0;
  return {ear,action:c.dataset.action,emaki:!!emaki&&getComputedStyle(c.querySelector('[data-cat-head-outline]')).display!=='none',
    visible:getComputedStyle(c.ownerSVGElement).display!=='none'&&g.getBoundingClientRect().width>20,ground:g.getAttribute('transform'),
    phase:((Math.floor(simMs()/1000)%79)+h.garden.cat.changed%79)%79,saved:JSON.stringify(s).includes('catWatchEar'),
    browsing:SanjoPresentation.browsing()}}'''

async def run(b, dango, scene, mod, plan):
    tag = ('团子' if dango else '绘卷') + f'·{scene}·token%12={mod}'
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
    for phase, expect in plan:
        await pg.clock.run_for(await pg.evaluate(WAIT, [token, phase]))
        await pg.evaluate('paint()'); await pg.wait_for_timeout(120)
        i = await pg.evaluate(LOOK)
        seat = seat or i['ground']
        ok = i['visible'] and abs(i['phase'] - phase) <= 1 and i['action'] == 'watch' and i['ear'] == expect and not i['browsing']
        check(ok, f'{tag} phase {i["phase"]}{"" if i["visible"] else "（猫不可见！）"}：耳 {i["ear"]:+d}（期待 {expect:+d}）')
        check(i['ground'] == seat and not i['saved'], f'{tag} phase {phase} 落地点不变、存档无 catWatchEar')
        if OUT and mod == 1 and scene == 'veranda':
            os.makedirs(OUT, exist_ok=True)
            box = await pg.evaluate("(()=>{const r=document.querySelector('#cat .figure-ground').getBoundingClientRect();return {x:r.x-40,y:r.y-40,width:r.width+80,height:r.height+80}})()")
            await pg.screenshot(path=os.path.join(OUT, f'neko-mimi-{"dango" if dango else "emaki"}-{phase}.png'), clip=box)
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        twice = [(28, 1), (33, 0), (37, -1), (45, 0)]
        once = [(28, 1), (33, 0), (37, 0)]
        for dango in (False, True):
            await run(b, dango, 'veranda', 1, twice)
            await run(b, dango, 'study', 5, twice)
            await run(b, dango, 'robata', 1, twice)
            await run(b, dango, 'veranda', 7, once)
            await run(b, dango, 'veranda', 9, [(28, 0), (37, 0)])
        await b.close()
    print('neko-mimi-futatsu: ' + ('全部通过' if not fails else f'{fails} 项失败'))
    sys.exit(1 if fails else 0)
asyncio.run(main())

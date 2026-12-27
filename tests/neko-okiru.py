# 运行：python3 tests/neko-okiru.py [输出目录]   （需要 playwright 和 chromium）
# 猫の目覚め（Claude，2026-12-27，复核 GPT #404）：廊下就地睡了两格的猫，独立选了 watch 时可以就地醒来接着看动静。
# 是 tests/neko-mezame.py（#402 watch → sleep）的反方向，用真实引擎（SanjoLife.advance）和真实时钟检查：
#   1. 在一份拷贝上按种子找一个「sleep 两格 → 就地 watch」的格（对照：同样的种子但 sleep 三格，规则不适用，猫去别处看），
#      说明画面上的这次醒来真的是 #404 的规则；
#   2. 正式页上把猫设成 sleep、让时钟走过格界：猫从 sleep 变成 watch，仍在廊下，位置不跳（误差 3px）；
#   3. 绘卷：sleep 时闭眼、没有睁眼；醒来 watch 时闭眼隐藏，两只睁眼都在猫头里（#403 的睁眼）；
#   4. 团子：sleep 闭眼、watch 睁眼，不叠绘卷的眼；全程无页面报错。
# 晴天找不到合适的格就换一天（最多 4 天）。每次全新浏览器上下文，不保留存档。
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
FIND = '''()=>{const S=SanjoLife.SLOT,c=s.livingHistory.cursor,g=Env.at((c+1)*S);
  for(let i=0;i<400;i++){
   const run=d=>{const k=structuredClone(s);k.livingHistory.seed='wake'+i;delete k.livingHistory.invitation;k.away={};
     k.livingHistory.garden.cat={scene:'veranda',action:'sleep',changed:c-d};
     SanjoLife.advance(k,c*S,(c+1)*S,Env.at,()=>false);return k.livingHistory.garden.cat;};
   const a=run(1),b=run(2);
   if(a.scene==='veranda'&&a.action==='watch'&&b.action==='watch'&&b.scene!=='veranda')return {weather:g.weather.kind,period:g.period,i,a,b};
  }return {weather:g.weather.kind,period:g.period,i:null};}'''
CAT = '''()=>{const e=document.getElementById('cat'),r=e.getBoundingClientRect(),eyes=e.querySelector('[data-cat-eyes]');
  const head=e.querySelector('[data-cat-head-outline]')?.getBoundingClientRect();
  const open=[...e.querySelectorAll('[data-cat-awake-eyes] [data-cat-eye] path')].map(n=>n.getBoundingClientRect());
  const inHead=head&&open.length&&open.every(b=>b.width>0&&b.x>=head.x-1&&b.right<=head.right+1&&b.y>=head.y-1&&b.bottom<=head.bottom+1);
  const doll=e.querySelector('.dango');
  return {who:Object.fromEntries(Object.entries(s.livingHistory.actors).map(([k,v])=>[k,v.status+'/'+v.id+'/'+v.scene])),away:s.away,cat:s.livingHistory.garden.cat,action:e.dataset.action,box:[r.x,r.y,r.width,r.height],
    closedShown:!!eyes&&getComputedStyle(eyes).display!=='none'&&eyes.getBoundingClientRect().width>0,
    open:open.filter(b=>b.width>0).length,inHead:!!inHead,dango:!!doll,
    dangoShut:!!doll&&doll.innerHTML.includes('M-33 -21q4 4 8 0'),
    dangoOpen:doll?(doll.innerHTML.match(/<ellipse[^>]*rx="2"[^>]*ry="3"/g)||[]).length:0}}'''

async def run(b, dango, start):
    tag = ('团子' if dango else '绘卷') + start[5:10]
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=start)
    await pg.goto(URL); await pg.clock.run_for(2500)
    f = await pg.evaluate(FIND)
    if f['weather'] in ('rain', 'snow') or f['i'] is None:
        print(f'  -- {tag} {f["weather"]}，没有合适的格，换一天'); await ctx.close(); return False
    check(True, f'{tag} 种子 wake{f["i"]}：sleep 两格 → {f["a"]["scene"]}/{f["a"]["action"]}；对照 sleep 三格 → {f["b"]["scene"]}/{f["b"]["action"]}')
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    await pg.evaluate(PICK, '廊下'); await pg.evaluate(GO)
    await pg.evaluate('''(i)=>{const h=s.livingHistory;h.seed='wake'+i;delete h.invitation;s.away={};
      h.garden.cat={scene:'veranda',action:'sleep',changed:h.cursor-1};paint();}''', f['i'])
    await pg.clock.run_for(1500); await pg.wait_for_timeout(150)
    a = await pg.evaluate(CAT)
    if OUT:
        os.makedirs(OUT, exist_ok=True); x, y, w, h = a['box']
        clip = {'x': x - 80, 'y': y - 60, 'width': w + 160, 'height': h + 100}
        await pg.screenshot(path=os.path.join(OUT, f'neko-okiru-{"dango" if dango else "emaki"}-1sleep.png'), clip=clip)
    await pg.clock.run_for(20000); await pg.wait_for_timeout(150)
    z = await pg.evaluate(CAT)
    for _ in range(10):  # 画面在下一次 paint 才跟上状态：多等几个短拍（团子首次加载较慢时偶尔需要）
        if z['action'] == z['cat']['action']: break
        await pg.clock.run_for(500); await pg.wait_for_timeout(100); z = await pg.evaluate(CAT)
    if OUT: await pg.screenshot(path=os.path.join(OUT, f'neko-okiru-{"dango" if dango else "emaki"}-2watch.png'), clip=clip)
    check(a['action'] == 'sleep' and z['action'] == 'watch' and z['cat']['scene'] == 'veranda',
          f'{tag} 过了格界：{a["action"]} → {z["action"]}，仍在廊下（{z["cat"]} {z["who"]} {z["away"]}）')
    check(abs(a['box'][0] - z['box'][0]) <= 3 and abs(a['box'][1] - z['box'][1]) <= 3,
          f'{tag} 就地醒来，位置不跳（{[round(v) for v in a["box"][:2]]} → {[round(v) for v in z["box"][:2]]}）')
    if dango:
        check(a['dangoShut'] and a['dangoOpen'] == 0, f'{tag} sleep：团子闭眼')
        check(z['dango'] and z['dangoOpen'] == 2 and not z['dangoShut'] and z['open'] == 0, f'{tag} 醒来 watch：团子两眼睁着，不叠绘卷的眼')
    else:
        check(a['closedShown'] and a['open'] == 0, f'{tag} sleep：闭眼，没有睁眼')
        check(not z['closedShown'] and z['open'] == 2 and z['inHead'], f'{tag} 醒来 watch：闭眼隐藏，两只睁眼都在猫头里（{z["open"]}）')
    check(not errs, f'{tag} 无页面报错 {errs[:2]}')
    await ctx.close(); return True

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            seen = False
            for day in (12, 14, 16, 18):
                if await run(b, dango, f'2027-04-{day}T13:14:40+09:00'): seen = True; break
            check(seen, f'{"团子" if dango else "绘卷"} 找到了晴天就地醒来的一格')
        await b.close()
    print('neko-okiru:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

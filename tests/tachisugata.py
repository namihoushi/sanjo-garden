# 运行：python3 tests/tachisugata.py [输出目录]   （需要 playwright 和 chromium）
# 立ち姿・歩み（Claude，2026-12-14）：在正式页里，松径、溪边、廊下看山茶时两人是站着的。检查
#   1. 站姿有完整的下半身：人高约为坐姿的 1.4 倍以上（绘卷里站着的人约五头身半），头不出画面上缘；
#   2. 脚落在原来的落脚点上（人的最低点和落脚点 y 相差不到 3px），影子还在脚下；
#   3. 走路时两脚分开，比站着时宽；
#   4. 坐姿（廊下）不受影响；全程没有页面报错。
#   测试里固定「今天的共同时光已用过」并清掉 winter-sun 字幕，免得随机摆成读书姿势。
# 给了输出目录就把每个场景的近景截图存下来（看图检查用）。只读：每次全新的浏览器上下文，不保留存档。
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
# put both brothers in one scene for this test only; nothing is saved
PUT = '''([scene,a,b])=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);
  h.actors['尊氏']={id:a,scene,status:'active',since:now,until:now+99,intent:'rest'};
  h.actors['直义']={id:b,scene,status:'active',since:now+1,until:now+99,intent:'rest'};
  h.garden.cat={action:'sleep',scene:'x',changed:now};
  // 冬晴的「两人各自读书」（winter-sun）会随机把廊下两人摆成读书姿势；这里固定掉：今天的共同时光已用过，字幕清空
  h.sharedDate=garden().date;h.recent=(h.recent||[]).filter(e=>e.id!=='winter-sun');
  const cap=document.getElementById('dialog')?.nextElementSibling;if(cap)cap.textContent='';
  SanjoPresentation.openScene(scene);paint();}'''
# stage-unit box of each figure's body (the shadow excluded), its anchor, and the span of its 草履
LOOK = '''()=>{const st=document.querySelector('main > svg'),R=st.getBoundingClientRect(),k=800/R.width,o={};
  for(const id of ['bro','tada']){const a=document.getElementById(id),g=a.querySelector('.figure-ground'),body=g.children[1];
    const bb=body.getBoundingClientRect(),m=/translate\\(([-\\d.]+) ([-\\d.]+)\\) scale\\(([\\d.]+)\\)/.exec(g.getAttribute('transform'));
    const feet=[...body.firstChild.querySelectorAll('path[fill="#f2eadc"]')].map(n=>n.getBoundingClientRect());
    o[id]={pose:a.dataset.action,top:(bb.top-R.top)*k,bottom:(bb.bottom-R.top)*k,h:bb.height*k/+m[3],ay:+m[2],
      feet:feet.length,spread:feet.length?(Math.max(...feet.map(f=>f.right))-Math.min(...feet.map(f=>f.left)))*k/+m[3]:0,
      shadow:+g.firstChild.getAttribute('cy')}}
  o.scene=st.dataset.scene;return o}'''

async def visit(b, scene, a, bb):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2026-12-18T11:00:00+09:00')
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate(ENTER)
    await pg.evaluate(PUT, [scene, a, bb])
    await pg.clock.run_for(2000); await pg.evaluate('paint()')
    await pg.wait_for_timeout(1200)  # the move animation runs on the real timeline
    info = await pg.evaluate(LOOK)
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'tachisugata-{scene}-{a}.png'))
    await ctx.close()
    return info, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        seated, errs = await visit(b, 'veranda', 'rest', 'rest')
        print('  廊下（坐）：', seated)
        check(seated['bro']['pose'] == 'sit' and seated['tada']['pose'] == 'sit' and seated['bro']['feet'] == 0, '廊下坐着，没有画下半身')
        check(not errs, '无页面报错 ' + str(errs))
        walked = None
        for scene, act, want in [('pines', 'rest', 'stand'), ('pines', 'pine-watch', 'walk'), ('stream', 'stream', 'watch'), ('veranda', 'flowers', 'flowers')]:
            i, errs = await visit(b, scene, act, act)
            print(f'  {scene}/{act}：', i)
            for id, name in [('bro', '尊氏'), ('tada', '慧源')]:
                f = i[id]
                check(i['scene'] == scene and f['pose'] == want, f'{scene} {name} 姿势 {want}（{f["pose"]}）')
                check(f['feet'] == 2, f'{scene} {name} 两只草履')
                check(f['h'] / seated[id]['h'] >= 1.4, f'{scene} {name} 站着比坐着高 1.4 倍以上（{f["h"] / seated[id]["h"]:.2f}）')
                check(f['top'] > 8, f'{scene} {name} 头不出画面上缘（{f["top"]:.0f}）')
                check(abs(f['bottom'] - f['ay']) < 3 and f['shadow'] == 0, f'{scene} {name} 脚落在落脚点上（{f["bottom"]:.1f}／{f["ay"]}）')
            check(not errs, '无页面报错 ' + str(errs))
            if want == 'walk': walked = i
            if want == 'stand': stood = i
        for id, name in [('bro', '尊氏'), ('tada', '慧源')]:
            check(walked[id]['spread'] > stood[id]['spread'] + 20, f'{name} 走路时两脚分开（{walked[id]["spread"]:.0f} > {stood[id]["spread"]:.0f}）')
    print('全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

# 运行：python3 tests/sode.py [输出目录]   （需要 playwright 和 chromium）
# 大袖の手（Claude，2026-12-14）：读书、写字、喝茶、拾石时，伸出去的手臂画成绘卷式的大袖。检查
#   1. 伸手的姿势：膝上的原袖完全隐藏（不再以 .32 的残影留着），added 层里有一只和衣服同色的袖子、一个袖口（里衬）和一只手；
#   2. 手的位置和原来一样（道具不挪位）：喝茶的手在碗下，读书、写字的手在书、纸旁；
#   3. 读书、写字时膝上的手（慧源连同数珠）隐藏，喝茶时保留；
#   4. 袖子不垂出衣摆（袖子的最低点不低于人物落脚点）；坐着（rest）时原袖、原手都在，added 为空；全程无页面报错。
# 给了输出目录就把近景截图存下来（看图检查用）。只读：每次全新的浏览器上下文，不保留存档。
# 固定时刻（Claude，2026-12-19）：以前 11:00 整落在共处的 15 分钟桶开头（minutes%15<6），新存档的随机种子
#   有时抽到靠肩／拉袖／逗弄，姿势被改成 turn；当天的「冬日读书」winter-sun 也会把两人改成 read。
#   现在用 11:07（不在共处窗口），并只在这个测试里清掉当天的 winter-sun，结果不再随种子变化。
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
  h.garden.cat={action:'sleep',scene:'x',changed:now};s.story=null;s.storyCaption='';
  h.recent=(h.recent||[]).filter(e=>e.id!=='winter-sun');SanjoPresentation.openScene(scene);paint();
  return SanjoCompanionship.current(s,garden())?.kind||null}'''
LOOK = '''()=>{const o={};
  for(const id of ['bro','tada']){const a=document.getElementById(id),g=a.querySelector('.figure-ground'),body=g.children[1];
    const added=body.children[2],native=body.children[1].firstChild,q=s=>native.querySelector(s);
    const hands=[...added.querySelectorAll('ellipse[fill="#f4ede0"]')].map(e=>[+e.getAttribute('cx'),+e.getAttribute('cy')]);
    const sodes=[...added.querySelectorAll('path[fill="'+(id==='bro'?'#8e4a3a':'#3a3632')+'"]')].map(n=>n.getBBox());
    o[id]={pose:a.dataset.action,sleeve:q('[data-layer="sleeve"]').getAttribute('opacity'),
      hand:q('[data-layer="hand"]').getAttribute('opacity'),juzu:q('[data-layer="juzu"]')?.getAttribute('opacity')??null,
      sode:added.querySelectorAll('path[fill="'+(id==='bro'?'#8e4a3a':'#3a3632')+'"]').length,
      cuff:added.querySelectorAll('ellipse[fill="'+(id==='bro'?'#f2ede2':'#efe8d8')+'"]').length,
      hands,low:sodes.length?Math.max(...sodes.map(r=>r.y+r.height)):null,empty:!added.childNodes.length}}
  o.scene=document.querySelector('main > svg').dataset.scene;return o}'''

async def visit(b, scene, a, bb):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2026-12-18T11:07:00+09:00')
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate(ENTER)
    company = await pg.evaluate(PUT, [scene, a, bb])
    # 2 秒的时钟里生活引擎可能当场再生出一条 winter-sun（2026-12-19 第二次偶发失败的原因），画之前再清一次
    await pg.clock.run_for(2000)
    await pg.evaluate("()=>{const h=s.livingHistory;h.recent=(h.recent||[]).filter(e=>e.id!=='winter-sun');paint()}")
    await pg.wait_for_timeout(1200)
    info = await pg.evaluate(LOOK)
    info['company'] = company
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'sode-{scene}-{a}-{bb}.png'))
    await ctx.close()
    return info, errs

NEAR = {'bro': -26, 'tada': 23}
# the hand of the reaching arm, where the old arm put it (presentation.js poseArt)
HAND = {'read': lambda n: (n, -42), 'write': lambda n: (n, -23), 'tea': lambda n: (n, -96), 'gather': lambda n: (n, -20)}

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        i, errs = await visit(b, 'veranda', 'rest', 'rest')
        check(i['company'] is None, f'固定时刻不在共处窗口（{i["company"]}）')
        for id, name in [('bro', '尊氏'), ('tada', '慧源')]:
            f = i[id]
            check(f['pose'] == 'sit' and f['sleeve'] == '1' and f['hand'] == '1' and f['empty'], f'廊下坐着：{name} 原袖、原手都在，没有加画手臂（{f}）')
        check(not errs, '无页面报错 ' + str(errs))
        for scene, a, bb in [('veranda', 'tea', 'tea'), ('study', 'reading', 'sutra'), ('pines', 'stones', 'stones')]:
            i, errs = await visit(b, scene, a, bb)
            print(f'  {scene}/{a}/{bb}：', i)
            for id, name in [('bro', '尊氏'), ('tada', '慧源')]:
                f = i[id]; pose = f['pose']
                check(i['scene'] == scene and pose in HAND, f'{scene} {name} 是伸手的姿势（{pose}）')
                if pose not in HAND: continue
                check(f['sleeve'] == '0', f'{scene} {name} 膝上的原袖完全隐藏（{f["sleeve"]}）')
                check(f['sode'] >= 1 and f['cuff'] >= 1, f'{scene} {name} 画了大袖和袖口（袖 {f["sode"]}，袖口 {f["cuff"]}）')
                want = HAND[pose](NEAR[id])
                check(any(abs(x - want[0]) < .2 and abs(y - want[1]) < .2 for x, y in f['hands']), f'{scene} {name} 手在原来的位置 {want}（{f["hands"]}）')
                both = pose in ('read', 'write')
                check(f['hand'] == ('0' if both else '1'), f'{scene} {name} 膝上的手{"隐藏" if both else "保留"}（{f["hand"]}）')
                if id == 'tada': check(f['juzu'] == ('0' if both else '1'), f'{scene} 慧源 数珠{"隐藏" if both else "保留"}（{f["juzu"]}）')
                check(f['low'] is not None and f['low'] <= 0, f'{scene} {name} 袖子不垂出衣摆（最低点 {f["low"]}）')
            check(not errs, '无页面报错 ' + str(errs))
        await b.close()
    print('sode：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

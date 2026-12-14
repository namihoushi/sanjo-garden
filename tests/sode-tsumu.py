# 运行：python3 tests/sode-tsumu.py [输出目录]   （需要 playwright 和 chromium）
# 袖を引く（Claude，2026-12-14）：廊下「拉袖子」「逗弄」（companionship 的 sleeve / play）时，伸手的人（by）用和 #96 一样的
# 绘卷式大袖手臂去拉对方的袖子。检查
#   1. 伸手的人：膝上的原袖隐藏，added 层里有大袖、袖口和手；手在原来那根线条的终点（舞台坐标 x 380 / 411，y 343，误差 1.5）；
#   2. 另一人不加画手臂，原袖还在；companionshipLayer 不再画旧的粗线条，但 data-moment 仍是 sleeve / play；
#   3. 逗弄时手臂那一组带 sleeve-motion，并在 data-company="play" 下（ui.css 的小动作）；袖子不垂出衣摆；全程无页面报错。
# 这里只在页面里临时替换 SanjoCompanionship.current 来固定时刻，不写存档。给了输出目录就存近景截图。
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
PUT = '''([kind,by])=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);
  h.actors['尊氏']={id:'tea',scene:'veranda',status:'active',since:now,until:now+99,intent:'rest'};
  h.actors['直义']={id:'tea',scene:'veranda',status:'active',since:now+1,until:now+99,intent:'rest'};
  h.garden.cat={action:'sleep',scene:'x',changed:now};
  SanjoCompanionship.current=()=>({room:'veranda',kind,by,cat:false});
  SanjoPresentation.openScene('veranda');paint();}'''
LOOK = '''()=>{const o={},stage=document.querySelector('main > svg'),m=stage.getScreenCTM().inverse();
  for(const id of ['bro','tada']){const a=document.getElementById(id),g=a.querySelector('.figure-ground'),body=g.children[1];
    const added=body.children[2],native=body.children[1].firstChild,cloth=id==='bro'?'#8e4a3a':'#3a3632';
    const hands=[...added.querySelectorAll('ellipse[fill="#f4ede0"]')].map(e=>{const b=e.getBoundingClientRect();
      const p=new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(m);return [+p.x.toFixed(1),+p.y.toFixed(1)]});
    const sodes=[...added.querySelectorAll('path[fill="'+cloth+'"]')].map(n=>n.getBBox());
    o[id]={pose:a.dataset.action,sleeve:native.querySelector('[data-layer="sleeve"]').getAttribute('opacity'),
      sode:sodes.length,cuff:added.querySelectorAll('ellipse[fill="'+(id==='bro'?'#f2ede2':'#efe8d8')+'"]').length,
      hands,low:sodes.length?Math.max(...sodes.map(r=>r.y+r.height)):null,empty:!added.childNodes.length,
      company:added.dataset.company||null,motion:!!added.querySelector(':scope > g.sleeve-motion')}}
  const L=document.getElementById('companionshipLayer');
  o.moment=L.dataset.moment||null;o.old=L.querySelectorAll('.sleeve-motion').length;o.scene=stage.dataset.scene;return o}'''
END = {'bro': (380, 343), 'tada': (411, 343)}

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for kind in ('sleeve', 'play'):
            for by in ('bro', 'tada'):
                ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
                pg = await ctx.new_page(); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.clock.install(time='2026-12-18T11:00:00+09:00')
                await pg.goto(URL); await pg.clock.run_for(3000)
                await pg.evaluate(ENTER); await pg.evaluate(PUT, [kind, by])
                await pg.clock.run_for(2000); await pg.evaluate('paint()'); await pg.wait_for_timeout(1700)
                i = await pg.evaluate(LOOK)
                if OUT:
                    os.makedirs(OUT, exist_ok=True)
                    await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'sode-tsumu-{kind}-{by}.png'))
                await ctx.close()
                tag = f'{kind}/{by}'
                print(f'  {tag}：', i)
                check(i['scene'] == 'veranda' and i['moment'] == kind and i['old'] == 0, f'{tag} 时刻仍是 {kind}，旧的粗线条不再画（{i["moment"]}，{i["old"]}）')
                r, o = i[by], i['tada' if by == 'bro' else 'bro']
                check(r['sleeve'] == '0' and r['sode'] >= 1 and r['cuff'] >= 1, f'{tag} 伸手的人：原袖隐藏，画了大袖和袖口（{r["sleeve"]}，{r["sode"]}，{r["cuff"]}）')
                ex, ey = END[by]
                check(any(abs(x - ex) < 1.5 and abs(y - ey) < 1.5 for x, y in r['hands']), f'{tag} 手在原来的终点 {END[by]}（{r["hands"]}）')
                check(r['low'] is not None and r['low'] <= 0, f'{tag} 袖子不垂出衣摆（最低点 {r["low"]}）')
                check(r['motion'] and r['company'] == kind, f'{tag} 手臂一组带 sleeve-motion，data-company={kind}（{r["company"]}）')
                check(o['empty'] and o['sleeve'] == '1' and o['company'] is None, f'{tag} 另一人不加画手臂，原袖还在')
                check(not errs, f'{tag} 无页面报错 ' + str(errs))
        await b.close()
    print('sode-tsumu：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

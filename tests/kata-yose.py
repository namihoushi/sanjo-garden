# 运行：python3 tests/kata-yose.py [输出目录]   （需要 playwright 和 chromium）
# 肩を寄せる（Claude，2026-12-14）：廊下「靠肩」（companionship 的 lean）时，靠过去的人（by）整个上身朝对方倾斜，
# 另一人只把头微微侧向他。检查
#   1. 靠的人（和同一个人在对方靠过来时相比）：衣（robe）和数珠以地板线为轴斜切（skewX），衣摆底边不动（误差 1）；头没有被斜切，跟着移到新的颈部，
#      并朝对方侧过去 22°；头的中心朝对方移动了 12 以上（舞台坐标），头的下沿仍落在衣领附近（离衣的顶部不超过 12）；
#   2. 另一人：衣不变形，头只侧 7°；
#   3. 两人仍是坐姿，靠肩结束后（换回 nearby）变形全部清除；全程无页面报错。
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
  SanjoCompanionship.current=()=>kind?({room:'veranda',kind,by,cat:false}):null;
  SanjoPresentation.openScene('veranda');paint();}'''
LOOK = '''()=>{const o={},m=document.querySelector('main > svg').getScreenCTM().inverse();
  const box=n=>{const b=n.getBoundingClientRect(),p=new DOMPoint(b.x,b.y).matrixTransform(m),q=new DOMPoint(b.right,b.bottom).matrixTransform(m);
    return {x:+((p.x+q.x)/2).toFixed(1),top:+p.y.toFixed(1),bottom:+q.y.toFixed(1)}};
  for(const id of ['bro','tada']){const a=document.getElementById(id),native=a.querySelector('.figure-ground').children[1].children[1].firstChild;
    const robe=native.querySelector(':scope > [data-layer="robe"]'),juzu=native.querySelector(':scope > [data-layer="juzu"]'),head=native.querySelector(':scope > [data-layer="head"]');
    o[id]={pose:a.dataset.action,robeT:robe.getAttribute('transform')||'',juzuT:juzu?.getAttribute('transform')||'',
      headT:head.getAttribute('transform')||'',head:box(head),robe:box(robe.firstElementChild)}}
  return o}'''

async def look(b, kind, by, shot=None):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2026-12-18T11:00:00+09:00')
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate(ENTER); await pg.evaluate(PUT, [kind, by])
    await pg.clock.run_for(2000); await pg.evaluate('paint()'); await pg.wait_for_timeout(1700)
    i = await pg.evaluate(LOOK)
    if shot:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, shot))
    after = None
    if kind:
        await pg.evaluate("()=>{SanjoCompanionship.current=()=>({room:'veranda',kind:'nearby',cat:false});paint()}")
        await pg.wait_for_timeout(300)
        after = await pg.evaluate(LOOK)
    await ctx.close()
    return i, after, errs

def rot(t):
    import re
    m = re.search(r'rotate\((-?[\d.]+)', t)
    return float(m.group(1)) if m else None

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        runs = {by: await look(b, 'lean', by, f'kata-yose-{by}.png' if OUT else None) for by in ('bro', 'tada')}
        for by in ('bro', 'tada'):
            i, after, errs = runs[by]
            # the baseline: the same figure at the same place when it is the other who leans
            base, e0 = runs['tada' if by == 'bro' else 'bro'][0], []
            other = 'tada' if by == 'bro' else 'bro'
            toward = -1 if by == 'bro' else 1       # 尊氏 is on the right and leans left; 慧源 the other way
            r, o = i[by], i[other]
            print(f'  lean/{by}：', i)
            check(r['pose'] == 'sit' and o['pose'] == 'sit', f'{by} 两人仍是坐姿（{r["pose"]}，{o["pose"]}）')
            check('skewX' in r['robeT'] and 'skewX' in r['juzuT'] if by == 'tada' else 'skewX' in r['robeT'], f'{by} 靠的人：衣和数珠斜切（{r["robeT"]}）')
            check(abs(r['robe']['bottom'] - base[by]['robe']['bottom']) < 1, f'{by} 衣摆底边不动（{base[by]["robe"]["bottom"]} → {r["robe"]["bottom"]}）')
            check('skew' not in r['headT'] and rot(r['headT']) == toward * 22, f'{by} 头没有斜切，朝对方侧 22°（{r["headT"]}）')
            dx = (r['head']['x'] - base[by]['head']['x']) * toward
            check(dx > 12, f'{by} 头朝对方移动了 {dx:.1f}')
            check(r['head']['bottom'] - r['robe']['top'] < 30 and r['robe']['top'] - r['head']['bottom'] < 12, f'{by} 头仍落在衣领上（头下沿 {r["head"]["bottom"]}，衣顶 {r["robe"]["top"]}）')
            check(o['robeT'] == '' and rot(o['headT']) == -toward * 7, f'{by} 另一人：衣不变形，头只侧 7°（{o["robeT"]!r}，{o["headT"]}）')
            check(all(after[k]['robeT'] == '' and after[k]['juzuT'] == '' and abs(rot(after[k]['headT']) or 0) < 15 for k in after),
                  f'{by} 靠肩结束后变形清除')
            check(not errs and not e0, f'{by} 无页面报错 ' + str(errs + e0))
        await b.close()
    print('kata-yose：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

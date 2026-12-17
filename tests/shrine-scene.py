# 运行：python3 tests/shrine-scene.py [输出目录]   （需要 playwright 和 chromium）
# 小佛堂（Claude，2026-12-13）：在正式页里
#   1. 山居图上点小佛堂能「进入小佛堂」，近景背景是 assets/shrine.svg；
#   2. 两人在小佛堂焚香时，近景里两人都在，常灯明有火苗，香炉有烟；格子窗里能看到雨雪（clip 在窗内）；
#   3. 夜里没人时常灯明照样亮着（灯光比白天明显），但没有香烟；
#      常灯明の灯影（2026-12-17）：夜里另有一层 #closeShrinePool 叠在夜色（#shade）之上，screen 混合，强度 .6，两盏火苗也画在上面；白天没有；
#   4. 回到山居图正常；全程没有页面报错。
# 给了输出目录就把每个时刻的近景截图存下来（含去掉灯影的 -before 对照图，看图检查用）。只读：每次全新的浏览器上下文，不保留存档。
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

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="shrine"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='进入小佛堂');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
# put both brothers before the 地蔵 for this test only; nothing is saved
SIT = '''()=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);
  for(const w of ['尊氏','直义'])h.actors[w]={id:'incense',scene:'shrine',status:'active',since:now,until:now+99,intent:'rest'};paint();}'''
LOOK = '''()=>{const st=document.querySelector('main > svg'),bg=[...st.querySelectorAll(':scope > image')].find(i=>(i.getAttribute('href')||'').startsWith('assets/'));
  const shown=id=>{const n=document.getElementById(id);return !!n&&getComputedStyle(n).display!=='none'&&+getComputedStyle(n).opacity>0};
  const f=document.getElementById('closeShrine'),d=n=>!!f&&!!f.querySelector(n)&&f.querySelector(n).style.display!=='none';
  const w=document.querySelector('#sceneWindow rect');
  return {scene:st.dataset.scene,href:bg&&bg.getAttribute('href'),bro:shown('bro'),tada:shown('tada'),
    on:f&&+f.getAttribute('opacity'),flames:f?f.querySelectorAll('.cs-flame').length:0,smoke:d('.cs-smoke'),
    glow:f&&+f.querySelector('.cs-glow').style.opacity,fire:+(document.getElementById('closeFire')?.getAttribute('opacity')||0),
    win:w&&[w.getAttribute('x'),w.getAttribute('y'),w.getAttribute('width'),w.getAttribute('height')].join(),
    snowClip:document.getElementById('snow')?.getAttribute('clip-path')||'',kind:garden().weather.kind,
    pool:(()=>{const P=document.getElementById('closeShrinePool'),sh=document.getElementById('shade'),k=[...st.children];
      return P?{k:+P.getAttribute('opacity'),over:!!sh&&k.indexOf(P)>k.indexOf(sh),blend:P.querySelector('.csp-light').style.mixBlendMode,
        flames:P.querySelectorAll('.cs-flame').length,shade:sh?+sh.getAttribute('opacity'):-1}:null})()}}'''

async def visit(b, when, sit, name):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=when)
    await pg.goto(URL); await pg.clock.run_for(3000)
    entered = await pg.evaluate(ENTER)
    if sit: await pg.evaluate(SIT)
    await pg.clock.run_for(2000); await pg.evaluate('paint()')
    info = await pg.evaluate(LOOK)
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await (await pg.query_selector('main > svg')).screenshot(path=os.path.join(OUT, f'shrine-{name}.png'))
        # 对照图：去掉夜色之上的灯影（常灯明の灯影 以前的样子）
        await pg.evaluate("()=>{const P=document.getElementById('closeShrinePool');if(P){P.style.transition='none';P.setAttribute('opacity',0)}}")
        await (await pg.query_selector('main > svg')).screenshot(path=os.path.join(OUT, f'shrine-{name}-before.png'))
    await pg.click('.mountain-return button')
    back = await pg.evaluate('!SanjoMountain.indoor() && !document.querySelector(".mountain-shell").hidden')
    await ctx.close()
    return entered, info, back, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        entered, i, back, errs = await visit(b, '2026-12-13T08:30:00+09:00', True, 'morning')
        print('  2026-12-13 08:30 冬日早晨，两人在小佛堂：', i)
        check(entered == 'shrine' and i['scene'] == 'shrine' and i['href'] == 'assets/shrine.svg', '从山居图进入小佛堂近景，背景是 shrine.svg')
        check(i['bro'] and i['tada'], '两人都在近景里')
        check(i['on'] == 1 and i['flames'] == 2 and i['smoke'], '常灯明两盏都有火苗，香炉有烟')
        check(i['fire'] == 0, '炉端的火不会出现在小佛堂')
        check(i['pool'] and i['pool']['k'] == 0, '白天不另加夜色上的灯影（%s）' % i['pool'])
        check(i['win'] == '60,62,190,150', '雨雪只落在格子窗里')
        check(back, '「返回山居全图」正常')
        check(not errs, '无页面报错 ' + str(errs))
        day_glow = i['glow']
        entered, i, back, errs = await visit(b, '2027-02-01T10:00:00+09:00', True, 'snow-day')
        print('  2027-02-01 10:00：', i)
        check(i['kind'] != 'snow' or i['snowClip'] == 'url(#sceneWindow)', '下雪时雪 clip 在窗内（天气 ' + i['kind'] + '）')
        check(not errs, '无页面报错 ' + str(errs))
        entered, i, back, errs = await visit(b, '2026-12-13T22:00:00+09:00', False, 'night')
        print('  2026-12-13 22:00 夜里，没人：', i)
        check(not i['bro'] and not i['tada'] and i['flames'] == 2 and i['on'] == 1, '夜里没人：常灯明照样亮着')
        check(not i['smoke'], '没人时没有香烟')
        check(i['glow'] > day_glow, '夜里灯光比白天明显（%s > %s）' % (i['glow'], day_glow))
        pl = i['pool'] or {}
        check(pl.get('shade', 0) > .2 and pl.get('over') and pl.get('blend') == 'screen', '灯影叠在夜色之上，screen 混合（%s）' % pl)
        check(abs(pl.get('k', 0) - .6) < .01 and pl.get('flames') == 2, '夜里灯影 .6，两盏火苗画在夜色之上（%s）' % pl.get('k'))
        check(not errs, '无页面报错 ' + str(errs))
        await b.close()
    print('全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

# 运行：python3 tests/sougyoku-scene.py [输出目录]   （需要 playwright 和 chromium）
# 漱玉（天意石，Claude，2026-12-13）：在正式页里
#   1. 山居图上点溪边，有「到溪边近看」，近景背景是 assets/stream.svg，漱玉的叠加层只在溪边近景出现；
#   2. 十二月中旬石上有红叶，雨天石面发暗发亮，雪后早晨石顶盖雪，四月上旬有山桜花瓣；山居图上也有这块石头；
#   3. 近看「漱玉」有说明文字，并发出 sanjo-inspect（name: sougyoku），给 GPT 的书册接入；
#   4. 回到山居图后叠加层隐藏；全程没有页面报错。
# 给了输出目录就把近景截图存下来（看图检查用）。只读：每次全新的浏览器上下文，不保留存档。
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

ENTER = '''(()=>{const t=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label').startsWith('溪边'));
  if(!t)return 'no-target';t.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='到溪边近看');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
LOOK = '''()=>{const st=document.querySelector('main > svg'),bg=[...st.querySelectorAll(':scope > image')].find(i=>(i.getAttribute('href')||'').startsWith('assets/'));
  const c=document.getElementById('closeSougyoku'),m=document.getElementById('mapSougyoku'),vis=n=>!!n&&getComputedStyle(n).display!=='none';
  return {scene:st.dataset.scene,href:bg&&bg.getAttribute('href'),on:+c.getAttribute('opacity'),
    underPeople:!!(c.compareDocumentPosition(document.getElementById('tada'))&Node.DOCUMENT_POSITION_FOLLOWING),
    overArt:!!(bg&&bg.compareDocumentPosition(c)&Node.DOCUMENT_POSITION_FOLLOWING),
    leaves:[...c.querySelectorAll('.sg-leaf path')].filter(p=>p.getClientRects().length>0).length,
    petals:c.querySelectorAll('.sg-hana ellipse')[0].getClientRects().length>0,nure:+c.querySelector('.sg-nure').getAttribute('opacity'),
    yuki:+c.querySelector('.sg-yuki').getAttribute('opacity'),map:!!m&&m.closest('#mapScenery')!==null,st:SanjoSougyoku.now(),kind:garden().weather.kind}}'''
INSPECT = '''(()=>{let got=null;addEventListener('sanjo-inspect',e=>got=e.detail,{once:true});const t=document.querySelector('[aria-label="近看漱玉"]');
  if(!t)return null;t.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const label=[...document.querySelectorAll('body *')].find(n=>n.childElementCount===0&&/漱玉/.test(n.textContent)&&!n.hidden);
  const btn=document.querySelector('#inspectionNote .sg-letters');let opened=false;
  if(btn){btn.click();opened=!!document.querySelector('dialog[open]');document.querySelector('dialog[open]')?.close();}
  return {got,label:label&&label.textContent,letters:!!btn,opened}})()'''

async def visit(b, when, name, inspect=False):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=when)
    await pg.goto(URL); await pg.clock.run_for(3000)
    entered = await pg.evaluate(ENTER)
    await pg.clock.run_for(2000); await pg.evaluate('paint()')
    info = await pg.evaluate(LOOK)
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await (await pg.query_selector('main > svg')).screenshot(path=os.path.join(OUT, f'sougyoku-{name}.png'))
    ins = await pg.evaluate(INSPECT) if inspect else None
    await pg.click('.mountain-return button'); await pg.evaluate('paint()')
    back = await pg.evaluate('!SanjoMountain.indoor() && +document.getElementById("closeSougyoku").getAttribute("opacity")===0')
    await ctx.close()
    return entered, info, ins, back, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        entered, i, ins, back, errs = await visit(b, '2026-12-13T10:00:00+09:00', 'dec', True)
        print('  2026-12-13 10:00：', i)
        check(entered == 'stream' and i['scene'] == 'stream' and i['href'] == 'assets/stream.svg', '从山居图「到溪边近看」，背景是 stream.svg')
        check(i['on'] == 1 and i['overArt'] and i['underPeople'], '漱玉叠加层在近景图之上、人物之下')
        check(i['leaves'] == 7 and not i['petals'], '十二月中旬石上 7 片红叶，没有花瓣')
        check(i['map'], '山居图上也画了漱玉（#mapScenery 里）')
        check(ins and ins['got'] == {'name': 'sougyoku', 'scene': 'stream'}, '近看漱玉发出 sanjo-inspect ' + str(ins and ins['got']))
        check(ins and ins['label'] and '漱玉' in ins['label'], '近看有说明：' + str(ins and ins['label']))
        check(ins and ins['letters'] and ins['opened'], '近看漱玉时有「漱玉 · 书信（实验）」，点开 GPT 的信箱（window.SanjoLetters.open）')
        check(back, '返回山居图后叠加层隐藏')
        check(not errs, '无页面报错 ' + str(errs))
        entered, i, ins, back, errs = await visit(b, '2026-12-24T11:00:00+09:00', 'rain')
        print('  2026-12-24 11:00：', i)
        check(i['kind'] != 'rain' or i['nure'] == 1, '雨天石面湿（天气 ' + i['kind'] + '）')
        check(not errs, '无页面报错 ' + str(errs))
        entered, i, ins, back, errs = await visit(b, '2027-02-02T08:30:00+09:00', 'snow')
        print('  2027-02-02 08:30：', i)
        check(i['yuki'] == i['st']['yuki'] and (i['st']['yuki'] > 0) == (i['kind'] != 'rain'), '雪后早晨石顶的雪和地面一样（%s）' % i['yuki'])
        check(not errs, '无页面报错 ' + str(errs))
        entered, i, ins, back, errs = await visit(b, '2027-04-05T11:00:00+09:00', 'apr')
        print('  2027-04-05 11:00：', i)
        check(i['petals'] and i['leaves'] == 0 and i['st']['koke'] == 'haru', '四月上旬有山桜花瓣、春苔，没有红叶')
        check(not errs, '无页面报错 ' + str(errs))
        await b.close()
    print('全部通过' if not fails else f'{fails} 项失败')
    sys.exit(1 if fails else 0)

asyncio.run(main())

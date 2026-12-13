# 运行：python3 tests/tenni-ume-scene.py [输出目录]   （需要 playwright 和 chromium）
# 天意所贈之梅（Claude，2026-12-13）：在正式页里
#   1. 山居图上书斋西边有这株白梅苗（#mapScenery 里），季节样子和 SanjoTenniUme.state() 一致；
#   2. 点它显示「天意所贈之梅」和总监的短评；
#   3. 晴天上午进书斋，障子上有梅影，只在被照亮的纸上；阴雨天、夏天正午（深檐挡住）、进别的近景都没有；
#   4. 全程没有页面报错。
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

CLICK = '''(label)=>{const t=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label').startsWith(label));
  if(!t)return null;t.dispatchEvent(new MouseEvent('click',{bubbles:true}));return document.querySelector('.mountain-context')?.textContent||''}'''
ENTER = '''(room)=>{const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent.includes(room));if(!b)return 'no-button';b.click();return SanjoMountain.indoor()}'''
LOOK = '''()=>{const m=document.getElementById('mapTenniUme'),c=document.getElementById('closeTenniUme'),r=document.querySelector('#tuPaper .tu-paper');
  const sh=SanjoMapLight.shojiSun(garden()),st=SanjoTenniUme.state(garden().date);
  return {map:!!m&&m.closest('#mapScenery')!==null,cls:m&&m.getAttribute('class'),st,on:+c.getAttribute('opacity'),scene:document.querySelector('main > svg').dataset.scene,
    paperY:r&&+r.getAttribute('y'),lineY:Math.max(25,290-sh.line*35/.32),k:sh.k,kind:garden().weather.kind,
    overSun:!!(document.getElementById('closeSun').compareDocumentPosition(c)&Node.DOCUMENT_POSITION_FOLLOWING),
    underPeople:!!(c.compareDocumentPosition(document.getElementById('tada'))&Node.DOCUMENT_POSITION_FOLLOWING)}}'''

async def visit(b, when, name, room='书斋'):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=when)
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate('paint()')
    onmap = await pg.evaluate(LOOK)
    note = await pg.evaluate(CLICK, '天意所贈之梅')
    await pg.evaluate(CLICK, room)
    entered = await pg.evaluate(ENTER, room)
    await pg.clock.run_for(2000); await pg.evaluate('paint()')
    inside = await pg.evaluate(LOOK)
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await (await pg.query_selector('main > svg')).screenshot(path=os.path.join(OUT, f'tenni-ume-{name}.png'))
    await pg.click('.mountain-return button'); await pg.evaluate('paint()')
    back = await pg.evaluate('+document.getElementById("closeTenniUme").getAttribute("opacity")')
    await ctx.close()
    return onmap, note, entered, inside, back, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        m, note, entered, i, back, errs = await visit(b, '2027-02-15T10:00:00+09:00', 'feb')
        print('  2027-02-15 10:00：', i)
        check(m['map'] and 'hana' in m['cls'] and 'young' in m['cls'], '山居图上有梅苗，二月开花（第一年花少）：' + str(m['cls']))
        check(note and '天意所贈之梅' in note and '不求岁岁花开，但愿岁岁有人赏花。' in note, '点击显示名字和短评')
        check(entered == 'study' and i['scene'] == 'study', '进入书斋')
        check(i['kind'] != 'clear' or (i['on'] > 0 and abs(i['paperY'] - i['lineY']) < .2), '晴天障子上有梅影，只画在檐影线以下被照亮的纸上（天气 %s，%s）' % (i['kind'], i['on']))
        check(i['overSun'] and i['underPeople'], '梅影在障子日光之上、人物之下')
        check(back == 0, '回到山居图后梅影隐藏')
        check(not errs, '无页面报错 ' + str(errs))
        m, note, entered, i, back, errs = await visit(b, '2026-12-13T10:00:00+09:00', 'dec')
        print('  2026-12-13 10:00：', i)
        check('ochiba' in m['cls'] and 'wara' in m['cls'], '十二月中旬落叶，根边铺稻草')
        check(i['kind'] != 'clear' or i['on'] > 0, '晴天冬日上午有梅影')
        check(not errs, '无页面报错 ' + str(errs))
        m, note, entered, i, back, errs = await visit(b, '2026-12-24T11:00:00+09:00', 'rain')
        print('  2026-12-24 11:00：', i)
        check(i['kind'] == 'clear' or i['on'] == 0, '阴雨天没有影子（天气 %s）' % i['kind'])
        m, note, entered, i, back, errs = await visit(b, '2027-06-21T12:00:00+09:00', 'summer')
        print('  2027-06-21 12:00：', i)
        check(i['on'] == 0 and i['k'] == 0, '夏至正午，深檐挡住日光，没有影子')
        check(not errs, '无页面报错 ' + str(errs))
        m, note, entered, i, back, errs = await visit(b, '2027-02-15T10:00:00+09:00', 'bedroom', '寝所')
        check(i['scene'] == 'bedroom' and i['on'] == 0, '寝所近景里没有梅影')
        check(not errs, '无页面报错 ' + str(errs))
        await b.close()
    print('全部通过' if not fails else f'{fails} 项失败')
    sys.exit(1 if fails else 0)

asyncio.run(main())

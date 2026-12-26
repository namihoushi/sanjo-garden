# 运行：python3 tests/toumyou-shizuka.py [输出目录]   （需要 playwright 和 chromium）
# 灯明の前（Claude，2026-12-26）：#366 让尊氏在 lamp 日课中段改为 watch 姿势「静静看着灯火」。
# 团子画风里尊氏的默认脸是张口大笑，和「静静」不合；小佛堂里 watch 姿势时改用安静的闭口（和读书、看猫时同一张脸）。
#   1. 团子·小佛堂·lamp 第600000ms（watch）：尊氏没有大笑的嘴，有安静的嘴；
#   2. 团子·小佛堂·lamp 第400000ms（合掌 pray）：照旧闭眼安静（对照，原来就如此）；
#   3. 绘卷画风不受影响（没有团子）；
#   4. 无页面报错。只读：每次全新的浏览器上下文，不保留存档。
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
# both brothers at the 地蔵 for this test only; riteSlot is chosen so the rite age is exact. Nothing is saved.
SET = '''([bro,tada])=>{const h=s.livingHistory,now=Math.floor(simMs()/SanjoLife.SLOT);
  const mk=([rite,age])=>({id:'incense',scene:'shrine',status:'active',since:now,until:now+99,intent:'rest',rite,riteSlot:(simMs()-age)/SanjoLife.SLOT});
  h.actors['尊氏']=mk(bro);h.actors['直义']=mk(tada);paint();
  const html=document.getElementById('bro').innerHTML;
  return {rite:SanjoLife.observance(h.actors['尊氏'],simMs()),dango:html.includes('class="dango"'),
    grin:html.includes('fill="#993932"'),hush:html.includes('M430 197q12 3 23 -2')}}'''

async def look(b, dango, bro, name):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2026-12-13T08:30:00+09:00')
    await pg.goto(URL); await pg.clock.run_for(3000)
    entered = await pg.evaluate(ENTER)
    await pg.evaluate(SET, [bro, ['sutra', 700000]]); await pg.clock.run_for(2000)
    info = await pg.evaluate(SET, [bro, ['sutra', 700000]])
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await (await pg.query_selector('main > svg')).screenshot(path=os.path.join(OUT, f'toumyou-{name}.png'))
    await ctx.close()
    return entered, info, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        e, i, errs = await look(b, True, ['lamp', 600000], 'dango-watch')
        print('  团子·静观灯火：', i)
        check(e == 'shrine' and i['rite'] and i['rite']['pose'] == 'watch', '尊氏在小佛堂 lamp 第600000ms 是 watch 姿势')
        check(i['dango'] and not i['grin'] and i['hush'], '团子尊氏静观灯火时不张口大笑，是安静的嘴')
        check(not errs, '无页面报错 ' + str(errs))
        e, i, errs = await look(b, True, ['lamp', 400000], 'dango-pray')
        print('  团子·礼敬地藏：', i)
        check(i['rite']['pose'] == 'sit' and i['dango'] and not i['grin'], '合掌礼敬时照旧安静（对照）')
        check(not errs, '无页面报错 ' + str(errs))
        e, i, errs = await look(b, False, ['lamp', 600000], 'emaki-watch')
        print('  绘卷·静观灯火：', i)
        check(i['rite']['pose'] == 'watch' and not i['dango'], '绘卷画风不受影响')
        check(not errs, '无页面报错 ' + str(errs))
        await b.close()
    print('FAIL' if fails else 'PASS', fails)
    sys.exit(1 if fails else 0)
asyncio.run(main())

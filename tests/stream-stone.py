# 运行：python3 tests/stream-stone.py [输出目录]   （需要 playwright 和 chromium）
# 溪の石（Claude，2026-12-18）：共同生活小景 stream-stone 当天发生后，溪边近景的汀前画一枚扁平的青灰石
# （尊氏问像不像一尾鱼，直义看过又放回水边）。
#   1. 没有记录、只有前一天的记录、或只有 quiet-water 的记录时，不画；
#   2. 当天有 stream-stone 记录时画一枚，兄弟在不在溪边都一样（石头留在水边）；
#   3. 换到廊下就不画；不新增 localStorage 键；全程无页面报错；
#   4. 天气（2026-12-18）：扁石的湿光、霜、薄雪和漱玉同一套（SanjoSougyoku.now()）：晴天都没有，雨天湿，雪后早晨顶上有雪。
# 给了输出目录就把溪边近景截图存下来（看图检查用）。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
ENTER = '''(()=>{const t=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label').startsWith('溪边'));
  if(!t)return 'no-target';t.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='到溪边近看');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
SET = '''([where,rows,scene])=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;
  const actor=id=>({id,scene:where,status:'active',since:h.cursor,until:h.cursor+2});
  h.actors={'尊氏':actor('stream'),'直义':actor(where==='stream'?'stream':'reading')};
  h.recent=h.recent.filter(e=>!['stream-stone','quiet-water'].includes(e.id));
  const today=garden().date, prev=new Date(Date.parse(today)-864e5).toISOString().slice(0,10);
  for(const [id,when] of rows)h.recent.push({date:when==='today'?today:prev,id,text:'',done:false});
  SanjoPresentation.openScene(scene);paint();
  return document.querySelectorAll('#streamStone [data-hiraishi]').length}'''
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        pg = await b.new_page(viewport={'width': 950, 'height': 1040}, service_workers='block'); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.clock.install(time='2026-12-18T14:00:00+09:00')
        await pg.goto(URL); await pg.clock.run_for(3000)
        check(await pg.evaluate(ENTER) == 'stream', '从山居图到溪边近看')
        keys0 = await pg.evaluate('Object.keys(localStorage).sort()')
        n = lambda where, rows, scene='stream': pg.evaluate(SET, [where, rows, scene])
        check(await n('stream', []) == 0, '没有记录时不画')
        check(await n('stream', [['stream-stone', 'prev']]) == 0, '只有前一天的记录时不画')
        check(await n('stream', [['quiet-water', 'today']]) == 0, 'quiet-water 不算')
        for where in ['stream', 'veranda']:
            check(await n(where, [['stream-stone', 'today']]) == 1, f'当天有 stream-stone：兄弟在 {where} 时溪边画一枚扁石')
            if OUT:
                os.makedirs(OUT, exist_ok=True); await pg.wait_for_timeout(800)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'stream-stone-{where}.png'))
        box = await pg.evaluate('''(()=>{const r=document.querySelector('#streamStone [data-hiraishi]').getBoundingClientRect(),
          s=document.querySelector('#closeSougyoku clipPath, #sgStone path')||null;return [r.width>8,r.height>2]})()''')
        check(all(box), '扁石有画出来（尺寸非零）')
        check(await n('stream', [['stream-stone', 'today']], 'veranda') == 0, '廊下不画')
        await pg.clock.run_for(2000)
        keys1 = await pg.evaluate('Object.keys(localStorage).sort()')
        check(set(keys1) <= set(keys0) | {k for k in keys1 if k.startswith('sanjo')}, '不新增存档键')
        tenki = '''(()=>{const hs=document.querySelector('#streamStone [data-hiraishi]'),st=SanjoSougyoku.now(),o=k=>+hs.querySelector('.hs-'+k).getAttribute('opacity');
          return {kind:garden().weather.kind,nure:o('nure'),shimo:o('shimo'),yuki:o('yuki'),st}})()'''
        same = lambda t: all(abs(t[k] - t['st'][k]) < 1e-3 for k in ('nure', 'shimo', 'yuki'))
        await n('stream', [['stream-stone', 'today']])
        t = await pg.evaluate(tenki)
        print('  12-18 14:00：', t)
        check(same(t), '扁石的湿光、霜、雪和漱玉一致（%s）' % t['kind'])
        check(not errs, '无页面报错' + (('：' + errs[0]) if errs else ''))
        for when, name in [('2026-12-24T11:00:00+09:00', 'rain'), ('2027-02-02T08:30:00+09:00', 'snow')]:
            ctx = await b.new_context(viewport={'width': 950, 'height': 1040}, service_workers='block')
            q = await ctx.new_page(); e2 = []
            q.on('pageerror', lambda e: e2.append(str(e)))
            await q.clock.install(time=when); await q.goto(URL); await q.clock.run_for(3000)
            await q.evaluate(ENTER)
            await q.evaluate(SET, ['stream', [['stream-stone', 'today']], 'stream']); await q.clock.run_for(2000); await q.evaluate('paint()')
            t = await q.evaluate(tenki)
            print(f'  {when}：', t)
            check(same(t), f'{name}：扁石的湿光、霜、雪和漱玉一致（天气 {t["kind"]}）')
            if name == 'rain': check(t['kind'] != 'rain' or t['nure'] == 1, '雨天扁石湿')
            if name == 'snow': check(t['kind'] == 'rain' or t['yuki'] > 0, '雪后早晨扁石顶上有雪（%s）' % t['yuki'])
            check(not e2, f'{name}：无页面报错' + (('：' + e2[0]) if e2 else ''))
            if OUT:
                await q.wait_for_timeout(2500)
                await q.locator('main > svg').screenshot(path=os.path.join(OUT, f'stream-stone-{name}.png'))
            await ctx.close()
        await b.close()
asyncio.run(main())
print('stream-stone: ' + ('全部通过' if not fails else f'{fails} 项未通过'))
sys.exit(1 if fails else 0)

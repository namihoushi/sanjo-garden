# 运行：python3 tests/ink-island.py [输出目录]   （需要 playwright 和 chromium）
# 墨の島（Claude，2026-12-18）：共同生活小景 ink-island 当天发生后，书斋近景的文机前、尊氏膝先的榻榻米上
# 晾着一张闲纸，纸上只有一团墨（淡墨晕 + 浓墨芯 + 两个飞点），不画船和海。
#   1. 没有记录、只有前一天的记录、或只有 brush-care 的记录时，不画；
#   2. 当天有 ink-island 记录时画一张，兄弟在不在书斋都一样（纸留在案上）；
#   3. 换到廊下就不画；纸和砚台（含 margin=bro 时挪开的砚台）、直义的书卷不叠压；
#   4. 不新增 localStorage 键；全程无页面报错。
# 给了输出目录就把书斋近景截图存下来（看图检查用）。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
ENTER = '''(()=>{const t=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label')==='书斋');
  if(!t)return 'no-target';t.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
SET = '''([where,rows,scene,margin])=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;
  const actor=(id,sc)=>({id,scene:sc,status:'active',since:h.cursor,until:h.cursor+2});
  h.actors=where==='study'?{'尊氏':actor('jizo','study'),'直义':actor('reading','study')}:{'尊氏':actor('tea','veranda'),'直义':actor('tea','veranda')};
  h.recent=h.recent.filter(e=>!['ink-island','brush-care'].includes(e.id));
  if(h.quiet)h.quiet.margin=margin||null;
  const today=garden().date, prev=new Date(Date.parse(today)-864e5).toISOString().slice(0,10);
  for(const [id,when] of rows)h.recent.push({date:when==='today'?today:prev,id,text:'',done:false});
  SanjoPresentation.openScene(scene);paint();
  return document.querySelectorAll('#inkIsland [data-sumi-shima]').length}'''
OVERLAP = '''(()=>{const r=document.querySelector('#inkIsland [data-sumi-shima] path:nth-of-type(2)').getBoundingClientRect();
  const hit=q=>[...document.querySelectorAll(q)].filter(n=>{const o=n.getBoundingClientRect();
    return o.width>0&&r.left<o.right-.5&&o.left<r.right-.5&&r.top<o.bottom-.5&&o.top<r.bottom-.5}).length;
  return {w:r.width,h:r.height,inkstone:hit('[data-inkstone]'),manuscript:hit('[data-manuscript]')}})()'''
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
        check(await pg.evaluate(ENTER) == 'study', '从山居图到书斋近看')
        keys0 = await pg.evaluate('Object.keys(localStorage).sort()')
        n = lambda where, rows, scene='study', margin=None: pg.evaluate(SET, [where, rows, scene, margin])
        check(await n('study', []) == 0, '没有记录时不画')
        check(await n('study', [['ink-island', 'prev']]) == 0, '只有前一天的记录时不画')
        check(await n('study', [['brush-care', 'today']]) == 0, 'brush-care 不算')
        for where in ['study', 'veranda']:
            check(await n(where, [['ink-island', 'today']]) == 1, f'当天有 ink-island：兄弟在 {where} 时书斋案上有闲纸')
            if OUT:
                os.makedirs(OUT, exist_ok=True); await pg.clock.run_for(1500)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'ink-island-{where}.png'))
        for margin in [None, 'bro', 'tada']:
            await n('study', [['ink-island', 'today']], 'study', margin)
            o = await pg.evaluate(OVERLAP)
            check(o['w'] > 20 and o['h'] > 4, f'margin={margin}：闲纸有画出来（{o["w"]:.0f}×{o["h"]:.0f}）')
            check(o['inkstone'] == 0 and o['manuscript'] == 0, f'margin={margin}：不压砚台和书卷（{o}）')
        check(await n('study', [['ink-island', 'today']], 'veranda') == 0, '廊下不画')
        await pg.clock.run_for(2000)
        keys1 = await pg.evaluate('Object.keys(localStorage).sort()')
        check(set(keys1) <= set(keys0) | {k for k in keys1 if k.startswith('sanjo')}, '不新增存档键')
        check(not errs, '无页面报错' + (('：' + errs[0]) if errs else ''))
        await b.close()
asyncio.run(main())
print('ink-island: ' + ('全部通过' if not fails else f'{fails} 项未通过'))
sys.exit(1 if fails else 0)

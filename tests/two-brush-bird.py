# 运行：python3 tests/two-brush-bird.py [输出目录]   （需要 playwright 和 chromium）
# 二筆の鳥（GPT #136 内容，Claude 2026-12-18 补测试并调整鸟眼）：当天有 two-brush-bird 记录时，
# 书斋文机前那张闲纸（与墨の島同位置）上画一道山形弧 + 直义添的淡墨尖嘴 + 尊氏点的眼。
#   1. 只有前一天的记录不画；与 ink-island 同日时只画鸟；
#   2. 兄弟在不在书斋都画，廊下不画；不压砚台和书卷；
#   3. 鸟眼不落在弧线笔画上（离开弧线，免得小尺寸下被线吞掉）；
#   4. 不新增 localStorage 键；全程无页面报错。
# 给了输出目录就存书斋截图和闲纸 2 倍特写（看图检查用）。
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
  h.actors=where==='study'?{'尊氏':actor('jizo','study'),'直义':actor('sutra','study')}:{'尊氏':actor('tea','veranda'),'直义':actor('tea','veranda')};
  h.recent=h.recent.filter(e=>!['ink-island','brush-care','two-brush-bird'].includes(e.id));
  if(h.quiet)h.quiet.margin=margin||null;
  const today=garden().date, prev=new Date(Date.parse(today)-864e5).toISOString().slice(0,10);
  for(const [id,when] of rows)h.recent.push({date:when==='today'?today:prev,id,text:'',done:false});
  SanjoPresentation.openScene(scene);paint();
  return document.querySelectorAll('#inkIsland [data-two-brush-bird]').length*10+document.querySelectorAll('#inkIsland [data-sumi-shima]').length}'''
OVERLAP = '''(()=>{const r=document.querySelector('#inkIsland [data-two-brush-bird] path:nth-of-type(2)').getBoundingClientRect();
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
        pg = await b.new_page(viewport={'width': 950, 'height': 1040}, device_scale_factor=2, service_workers='block'); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.clock.install(time='2026-12-18T14:00:00+09:00')
        await pg.goto(URL); await pg.clock.run_for(3000)
        check(await pg.evaluate(ENTER) == 'study', '从山居图到书斋近看')
        keys0 = await pg.evaluate('Object.keys(localStorage).sort()')
        n = lambda where, rows, scene='study', margin=None: pg.evaluate(SET, [where, rows, scene, margin])
        check(await n('study', []) == 0, '没有记录时不画')
        check(await n('study', [['ink-island', 'prev']]) == 0, '只有前一天的记录时不画')
        check(await n('study', [['brush-care', 'today']]) == 0, 'brush-care 不算')
        check(await n('study', [['two-brush-bird', 'prev']]) == 0, '鸟：前一天不画')
        check(await n('study', [['two-brush-bird', 'today'],['ink-island','today']]) == 10, '鸟与岛同日：只画鸟')
        for where in ['study', 'veranda']:
            check(await n(where, [['two-brush-bird', 'today']]) == 10, f'当天有 two-brush-bird：兄弟在 {where} 时书斋案上有闲纸')
            if OUT:
                os.makedirs(OUT, exist_ok=True); await pg.clock.run_for(1500)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'bird-{where}.png'))
        for margin in [None, 'bro', 'tada']:
            await n('study', [['two-brush-bird', 'today']], 'study', margin)
            o = await pg.evaluate(OVERLAP)
            check(o['w'] > 20 and o['h'] > 4, f'margin={margin}：闲纸有画出来（{o["w"]:.0f}×{o["h"]:.0f}）')
            check(o['inkstone'] == 0 and o['manuscript'] == 0, f'margin={margin}：不压砚台和书卷（{o}）')
        await n('study', [['two-brush-bird', 'today']])
        eye = await pg.evaluate('''(()=>{const g=document.querySelector('#inkIsland [data-two-brush-bird]');
          const arc=g.querySelectorAll('path')[3], c=g.querySelector('circle'), cx=+c.getAttribute('cx'), cy=+c.getAttribute('cy');
          let d=1e9;const L=arc.getTotalLength();for(let i=0;i<=200;i++){const p=arc.getPointAtLength(L*i/200);d=Math.min(d,Math.hypot(p.x-cx,p.y-cy))}
          return d-(+c.getAttribute('r'))-(+arc.getAttribute('stroke-width'))/2})()''')
        check(eye > 0.25, f'鸟眼离开弧线笔画（间隙 {eye:.2f}）')
        if OUT:
            await pg.locator('#inkIsland [data-two-brush-bird]').screenshot(path=os.path.join(OUT, 'bird-closeup.png'), scale='device')
        check(await n('study', [['two-brush-bird', 'today']], 'veranda') == 0, '廊下不画')
        await pg.clock.run_for(2000)
        keys1 = await pg.evaluate('Object.keys(localStorage).sort()')
        check(set(keys1) <= set(keys0) | {k for k in keys1 if k.startswith('sanjo')}, '不新增存档键')
        check(not errs, '无页面报错' + (('：' + errs[0]) if errs else ''))
        await b.close()
asyncio.run(main())
print('two-brush-bird: ' + ('全部通过' if not fails else f'{fails} 项未通过'))
sys.exit(1 if fails else 0)

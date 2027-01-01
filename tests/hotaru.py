# 运行：python3 tests/hotaru.py [输出目录]   （需要 playwright 和 chromium）
# 蛍（Claude，2026-12-31）：hotaru.js 在真实页面里的检查，绘卷、团子两种画风都测。
#   1. 2027-06-07 20:15（阴天、新月前后，盛期）廊下、溪边、懸樋（2027-01-01 懸樋の蛍）：#hotaru 在夜色（#shade）之上、雨层之下，亮着的只数等于 count()
#      减去被人物挡住的；每只亮着的萤（连漂移和光晕）都不碰兄弟和猫；
#   2. 同一天正午、雨夜（2027-06-15 20:15）、冬夜（2027-12-07 20:15）、书斋里：没有萤（图层不在页面上）；
#   3. 负对照：把廊下尊氏的锚点挪到一只萤的位置，那只必须藏起来；
#   4. 减少动态：没有动画，萤仍是静止的光点；
#   5. 山居图远景（2026-12-31 遠目の蛍）：#hotaruMap 紧接在夜色 #mountainLight 之后，亮着的只数 = mapCount − 被人物挡住的，
#      都不碰 #mountainCast 里的人物；白天、雨夜没有；负对照：把一只萤挪到人物身上，那只藏起来；
#   6. 全程无页面报错。
# 只读：每次全新的浏览器上下文，阻止 Service Worker，不保留存档。给了输出目录就存截图（萤闪到最亮时）。
import asyncio, functools, http.server, json, os, sys, threading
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

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');if(!r)return false;
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);if(!b)return false;b.click();return true})()'''
STATE = '''()=>{const st=document.querySelector('main > svg'),L=document.getElementById('hotaru'),g=garden();
  const r=st.getBoundingClientRect(),vb=st.viewBox.baseVal,k=r.width/vb.width;
  const box=e=>{const b=e.getBoundingClientRect();return [(b.left-r.left)/k+vb.x,(b.top-r.top)/k+vb.y,(b.right-r.left)/k+vb.x,(b.bottom-r.top)/k+vb.y]};
  const people=['bro','tada','cat'].map(id=>document.getElementById(id)).filter(e=>e&&getComputedStyle(e).opacity!=='0'&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0).map(e=>({id:e.id,b:box(e)}));
  const shown=L?[...L.querySelectorAll('.hf')].filter(e=>e.style.display!=='none').map(e=>{const t=/translate\\(([-\\d.]+) ([-\\d.]+)\\)/.exec(e.getAttribute('transform'));return {i:+e.dataset.i,x:+t[1],y:+t[2]}}):[];
  const hidden=L?[...L.querySelectorAll('.hf')].filter(e=>e.style.display==='none').map(e=>+e.dataset.i):[];
  const anim=L?L.querySelector('.hf-b')?.getAnimations().length||0:0;
  const kids=[...st.children];
  return {scene:st.dataset.scene,date:g.date,period:g.period,w:g.weather.kind,n:SanjoHotaru.count(st.dataset.scene,g),connected:!!L&&L.isConnected,
    afterShade:!!L&&kids.indexOf(L)>kids.indexOf(document.getElementById('shade')),beforeRain:!!L&&kids.indexOf(L)<kids.indexOf(document.getElementById('rain')),
    shown,hidden,people,anim,op:L&&L.querySelector('.hf-b')?getComputedStyle(L.querySelector('.hf-b')).opacity:null}}'''

async def open_at(b, at, scene, dango, reduced=False, nudge=None):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block', reduced_motion='reduce' if reduced else 'no-preference')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=at)
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate(ENTER)
    if nudge: await pg.evaluate('(n)=>Object.assign(SanjoStageModel.spaces.veranda,n)', nudge)
    await pg.evaluate(f"SanjoPresentation.openScene('{scene}')")
    await pg.evaluate('paint()'); await pg.clock.run_for(2500); await pg.wait_for_timeout(2200)  # 人物的移动过渡（2 秒）走完
    await pg.evaluate('paint()')
    return ctx, pg, errs

def overlaps(f, b):  # 漂移 ±14/±8，加光晕半径 12
    return f['x'] + 26 > b[0] and f['x'] - 26 < b[2] and f['y'] + 20 > b[1] and f['y'] - 20 < b[3]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        errors = []
        for dango in (False, True):
            style = '团子' if dango else '绘卷'
            for scene in ('veranda', 'stream', 'kakei'):
                ctx, pg, errs = await open_at(b, '2027-06-07T20:15:00+09:00', scene, dango)
                st = await pg.evaluate(STATE)
                print(f'{style} {scene} {st["date"]} {st["period"]} {st["w"]}：count {st["n"]}，亮 {len(st["shown"])}，被挡 {st["hidden"]}，人物 {[x["id"] for x in st["people"]]}')
                check(st['scene'] == scene and st['n'] > 0 and st['connected'] and st['afterShade'] and st['beforeRain'], f'{style} {scene}：盛期阴天夜里有萤，图层在夜色之上、雨层之下')
                check(len(st['shown']) + len([i for i in st['hidden'] if i < st['n']]) == st['n'] and all(f['i'] < st['n'] for f in st['shown']) and len(st['shown']) >= st['n'] - 3, f'{style} {scene}：亮着的 = count − 被挡住的（{len(st["shown"])}/{st["n"]}）')
                bad = [(f['i'], q['id']) for f in st['shown'] for q in st['people'] if overlaps(f, q['b'])]
                check(not bad, f'{style} {scene}：亮着的萤都不碰兄弟和猫 {bad}')
                check(st['anim'] > 0, f'{style} {scene}：萤在闪（有动画）')
                if OUT:
                    os.makedirs(OUT, exist_ok=True)
                    await pg.evaluate("document.querySelectorAll('#hotaru .hf-b').forEach(e=>{e.style.animation='none';e.style.opacity=1})")
                    await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'hotaru-{scene}-{"dango" if dango else "emaki"}.png'))
                errors += errs; await ctx.close()
            for at, scene, why in (('2027-06-07T12:00:00+09:00', 'veranda', '正午'), ('2027-06-15T20:15:00+09:00', 'veranda', '雨夜'),
                                   ('2027-12-07T20:15:00+09:00', 'stream', '冬夜'), ('2027-06-15T20:15:00+09:00', 'kakei', '懸樋 雨夜'), ('2027-06-07T12:00:00+09:00', 'kakei', '懸樋 正午'), ('2027-06-07T20:15:00+09:00', 'study', '书斋里')):
                ctx, pg, errs = await open_at(b, at, scene, dango)
                st = await pg.evaluate(STATE)
                check(st['n'] == 0 and not st['connected'], f'{style} {why}（{st["date"]} {st["period"]} {st["w"]} {st["scene"]}）：没有萤')
                errors += errs; await ctx.close()
        # 负对照：尊氏挪到第 0 只萤的位置（锚点是脚下，人往上画）
        ctx, pg, errs = await open_at(b, '2027-06-07T20:15:00+09:00', 'veranda', False)
        f0 = await pg.evaluate("SanjoHotaru.flies('veranda',garden().date)[0]")
        await ctx.close()
        ctx, pg, errs = await open_at(b, '2027-06-07T20:15:00+09:00', 'veranda', False, nudge={'bro': [f0['x'], f0['y'] + 40, .79]})
        st = await pg.evaluate(STATE)
        bro = [q['b'] for q in st['people'] if q['id'] == 'bro']
        check(bro and overlaps(f0, bro[0]) and 0 in st['hidden'] and all(f['i'] != 0 for f in st['shown']), f'负对照：尊氏挪到 ({f0["x"]},{f0["y"]+40})，压在第 0 只萤上，那只藏起来了（被挡 {st["hidden"]}）')
        errors += errs; await ctx.close()
        ctx, pg, errs = await open_at(b, '2027-06-07T20:15:00+09:00', 'stream', False, reduced=True)
        st = await pg.evaluate(STATE)
        check(st['connected'] and st['shown'] and st['anim'] == 0 and abs(float(st['op']) - 1) < .01, f'减少动态：萤还在（{len(st["shown"])} 只），不闪不飘')
        errors += errs; await ctx.close()
        # 山居图远景
        MAPSTATE = '''()=>{const m=document.getElementById('mountainView'),L=document.getElementById('hotaruMap'),g=garden(),inv=m.getScreenCTM().inverse();
          const pt=(x,y)=>new DOMPoint(x,y).matrixTransform(inv);
          const cast=[...document.querySelectorAll('#mountainCast > *')].map(e=>e.getBoundingClientRect()).filter(b=>b.width>0).map(b=>{const p=pt(b.left,b.top),q=pt(b.right,b.bottom);return [p.x,p.y,q.x,q.y]});
          const fl=L?[...L.querySelectorAll('.hf')].map(e=>{const t=/translate\\(([-\\d.]+) ([-\\d.]+)\\)/.exec(e.getAttribute('transform'));return {i:+e.dataset.i,x:+t[1],y:+t[2],on:e.style.display!=='none'}}):[];
          return {date:g.date,period:g.period,w:g.weather.kind,n:SanjoHotaru.mapCount(g),connected:!!L&&L.isConnected,afterNight:!!L&&L.previousElementSibling===document.getElementById('mountainLight'),
            shown:fl.filter(f=>f.on),hidden:fl.filter(f=>!f.on).map(f=>f.i),cast,visible:m.getBoundingClientRect().width>0}}'''
        for dango in (False, True):
            style = '团子' if dango else '绘卷'
            ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, service_workers='block')
            if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
            pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.clock.install(time='2027-06-07T20:15:00+09:00'); await pg.goto(URL); await pg.clock.run_for(3000)
            st = await pg.evaluate(MAPSTATE)
            print(f'{style} 山居图 {st["date"]} {st["period"]} {st["w"]}：mapCount {st["n"]}，亮 {len(st["shown"])}，被挡 {st["hidden"]}，人物 {len(st["cast"])}')
            check(st['visible'] and st['n'] > 0 and st['connected'] and st['afterNight'], f'{style} 山居图：盛期阴夜有远景的萤，图层紧接在夜色之后')
            check(len(st['shown']) + len([i for i in st['hidden'] if i < st['n']]) == st['n'] and all(f['i'] < st['n'] for f in st['shown']), f'{style} 山居图：亮着的 = mapCount − 被挡住的（{len(st["shown"])}/{st["n"]}）')
            bad = [f['i'] for f in st['shown'] for c in st['cast'] if f['x'] + 14 > c[0] and f['x'] - 14 < c[2] and f['y'] + 10 > c[1] and f['y'] - 10 < c[3]]
            check(not bad, f'{style} 山居图：亮着的萤都不碰人物 {bad}')
            if OUT:
                await pg.evaluate("document.querySelectorAll('#hotaruMap .hf-b').forEach(e=>{e.style.animation='none';e.style.opacity=1})")
                await pg.locator('#mountainView').screenshot(path=os.path.join(OUT, f'hotaru-map-{"dango" if dango else "emaki"}.png'))
            if not dango and st['cast'] and st['shown']:
                c = st['cast'][0]; f = st['shown'][0]
                await pg.evaluate("([i,x,y])=>{document.querySelector('#hotaruMap .hf[data-i=\"'+i+'\"]').setAttribute('transform','translate('+x+' '+y+')');paint()}", [f['i'], (c[0] + c[2]) / 2, (c[1] + c[3]) / 2])
                st2 = await pg.evaluate(MAPSTATE)
                check(f['i'] in st2['hidden'], f'负对照：把第 {f["i"]} 只挪到人物身上，那只藏起来了（被挡 {st2["hidden"]}）')
            errors += errs; await ctx.close()
            for at, why in (('2027-06-07T12:00:00+09:00', '正午'), ('2027-06-15T20:15:00+09:00', '雨夜'), ('2027-12-07T20:15:00+09:00', '冬夜')):
                ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, service_workers='block')
                if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
                pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.clock.install(time=at); await pg.goto(URL); await pg.clock.run_for(3000)
                st = await pg.evaluate(MAPSTATE)
                check(st['n'] == 0 and not st['connected'], f'{style} 山居图 {why}（{st["date"]} {st["period"]} {st["w"]}）：没有萤')
                errors += errs; await ctx.close()
        check(not errors, f'全程无页面报错 {errors[:2]}')
        await b.close()
    print('NG' if fails else 'OK', f'({fails} 项失败)' if fails else '')
    sys.exit(1 if fails else 0)
asyncio.run(main())

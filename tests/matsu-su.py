# 运行：python3 tests/matsu-su.py [输出目录]   （需要 playwright 和 chromium）
# 松の巣の鳥（Claude，2026-12-27，复核 GPT #408）：廊下松枝上的巣随 life-depth 的鸟事实变化，猫的转耳在同一画面里有可看的东西。
#   1. 巣在近处松树下枝的枝杈上，不再贴着廊柱（整组在柱子左边，x ≤ 428）；
#   2. 用真实的 SanjoDepth.birdMotion：building 静 → 半成的巣与散草；衔草（carrying）→ 雀停在巣缘、嘴里衔一根草；
#      nesting 静 → 雀伏在巣里；返巢（returning）→ 雀举翅落在巣缘；empty → 空巣；away → 不画；
#      雨天同一时刻 building 不出现衔草（birdMotion 为假）；
#   3. GPT #408：真实浏览器里猫 watch、鸟在衔草时，转耳在每 79 秒里多出 3 秒（与基线方向相反），随后回到 0；
#   4. 绘卷、团子两种画风都画巣；全程无页面报错。
# 每次全新浏览器上下文，不保留存档；晴/阴天找不到就换一天。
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

PICK = '''(id)=>{const c=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label')===id);
  c.dispatchEvent(new MouseEvent('click',{bubbles:true}));}'''
GO = '''()=>{[...document.querySelectorAll('.mountain-context button')].find(b=>/近看|进入/.test(b.textContent)).click();}'''
SET = '''(st)=>{const h=s.livingHistory;delete h.invitation;s.away={};h.garden.bird={stage:st,day:h.garden.bird?.day??0};
  h.garden.cat={scene:'veranda',action:'watch',changed:h.cursor-1};paint();}'''
NEST = '''()=>{const n=document.querySelector('.matsu-su');if(!n)return null;const b=n.getBBox(),t=n.transform.baseVal.consolidate().matrix;
  return {bird:n.dataset.bird,x0:b.x+t.e,x1:b.x+b.width+t.e,y0:b.y+t.f,y1:b.y+b.height+t.f,
    straw:n.innerHTML.includes('#b49a68'),loose:n.innerHTML.includes('#9c8562'),birds:(n.innerHTML.match(/#8a6644/g)||[]).length,
    wing:n.innerHTML.includes('#7a5a3e'),motion:SanjoDepth.birdMotion(s.livingHistory,garden(),Math.floor(simMs()/SanjoLife.SLOT)),
    weather:garden().weather.kind,period:garden().period}}'''
EAR = '''()=>{const d=document.querySelector('#cat [data-cat-head-outline]')?.getAttribute('d')||'';
  const h=s.livingHistory,slot=Math.floor(simMs()/900000),sec=Math.floor(simMs()/1000),cat={visible:true,action:'watch'};
  return {sec,ear:d.includes('L289 331')?-1:d.includes('L329 331')?1:0,base:SanjoQuiet.catWatchEar(h,cat,'veranda',slot,sec,false),
    bird:SanjoQuiet.catWatchEar(h,cat,'veranda',slot,sec,SanjoDepth.birdMotion(h,garden(),slot)),action:h.garden.cat.action}}'''

async def page(b, start, dango=False):
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=start)
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    await pg.evaluate(PICK, '廊下'); await pg.evaluate(GO)
    return ctx, pg, errs

async def states(b, day, dango):
    tag = '团子' if dango else '绘卷'
    ctx, pg, errs = await page(b, f'2027-04-{day}T07:20:10+09:00', dango)
    g = await pg.evaluate('()=>[garden().weather.kind,garden().period]')
    if g[0] in ('rain', 'snow'): await ctx.close(); return False
    seen = {}
    for st in ('building', 'nesting', 'empty', 'away'):
        await pg.evaluate(SET, st); await pg.clock.run_for(400); await pg.wait_for_timeout(60)
        seen[st] = await pg.evaluate(NEST)
        if OUT and seen[st]:
            os.makedirs(OUT, exist_ok=True)
            r = await pg.evaluate('()=>{const r=document.querySelector("main > svg").getBoundingClientRect();return [r.x,r.y,r.width/800]}')
            await pg.screenshot(path=os.path.join(OUT, f'matsu-su-{"dango" if dango else "emaki"}-{st}.png'),
                                clip={'x': r[0] + 380 * r[2], 'y': r[1] + 130 * r[2], 'width': 70 * r[2], 'height': 50 * r[2]})
    c, n, e, a = seen['building'], seen['nesting'], seen['empty'], seen['away']
    check(c and c['motion'] and c['bird'] == 'carrying' and c['straw'] and c['birds'] == 1,
          f'{tag} 朝（{g[0]}）building + birdMotion → 雀停在巣缘衔草 {c}')
    check(n and n['motion'] and n['bird'] == 'returning' and n['wing'] and n['birds'] == 1, f'{tag} nesting + birdMotion → 举翅返巢')
    check(e and e['bird'] == 'empty' and e['birds'] == 0 and not e['straw'], f'{tag} empty → 空巣，没有鸟')
    check(a is None, f'{tag} away → 不画巣')
    check(all(v['x1'] <= 428 and v['x0'] >= 390 and 145 <= v['y0'] and v['y1'] <= 175 for v in (c, n, e)),
          f'{tag} 巣在松枝上、柱子左边：x {round(c["x0"])}–{round(max(v["x1"] for v in (c,n,e)))}，y {round(min(v["y0"] for v in (c,n,e)))}–{round(max(v["y1"] for v in (c,n,e)))}')
    # 同一时刻改成雨天：birdMotion 为假，不衔草
    await pg.evaluate(SET, 'building')
    await pg.evaluate("()=>{garden();gardenCache.v={...gardenCache.v,weather:{...gardenCache.v.weather,kind:'rain'}};paint();}")
    r = await pg.evaluate(NEST)
    check(r and r['weather'] == 'rain' and not r['motion'] and r['bird'] == 'building' and r['loose'] and r['birds'] == 0,
          f'{tag} 雨天 building → 只有半成的巣与散草，没有衔草的鸟')
    check(not errs, f'{tag} 无页面报错 {errs[:2]}')
    await ctx.close(); return True

async def quiet(b, day):
    ctx, pg, errs = await page(b, f'2027-04-{day}T13:31:10+09:00')
    g = await pg.evaluate('()=>[garden().weather.kind,garden().period,Math.floor(simMs()/900000)%4]')
    if g[0] in ('rain', 'snow') or g[2] < 2: await ctx.close(); return False
    out = {}
    for st in ('building', 'nesting'):
        await pg.evaluate(SET, st); await pg.clock.run_for(400); await pg.wait_for_timeout(60)
        out[st] = await pg.evaluate(NEST)
    check(not out['building']['motion'] and out['building']['bird'] == 'building' and out['building']['birds'] == 0 and out['building']['loose'],
          f'午后鸟不动（{g[0]}）：building → 半成的巣，没有鸟')
    check(out['nesting']['bird'] == 'nesting' and out['nesting']['birds'] == 1 and not out['nesting']['wing'],
          '午后鸟不动：nesting → 雀伏在巣里')
    check(not errs, f'午后 无页面报错 {errs[:2]}')
    await ctx.close(); return True

async def ear(b, day):
    ctx, pg, errs = await page(b, f'2027-04-{day}T07:20:10+09:00')
    if (await pg.evaluate('()=>garden().weather.kind')) in ('rain', 'snow'): await ctx.close(); return False
    await pg.evaluate(SET, 'building'); await pg.clock.run_for(1200)
    rows = []
    for _ in range(82):
        rows.append(await pg.evaluate(EAR)); await pg.clock.run_for(1000); await pg.wait_for_timeout(30)
    extra = [r for r in rows if r['bird'] != r['base']]
    shown = [r for r in extra if r['ear'] == r['bird']]
    check(len(extra) >= 3 and len(shown) >= 3 and all(r['bird'] == -r['base'] or r['base'] == 0 for r in extra),
          f'#408 衔草时多出的转耳在画面上出现 {[(r["sec"]%1000, r["ear"]) for r in shown]}')
    after = rows[rows.index(shown[-1]) + 1] if shown and rows.index(shown[-1]) + 1 < len(rows) else None
    check(after is not None and after['ear'] == after['base'], f'#408 转耳之后回到基线 {after}')
    check(all(r['action'] == 'watch' for r in rows), '#408 猫全程仍是 watch，不改状态')
    check(not errs, f'#408 无页面报错 {errs[:2]}')
    await ctx.close(); return True

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            ok = False
            for d in (14, 16, 18, 20):
                if await states(b, d, dango): ok = True; break
            check(ok, f'{"团子" if dango else "绘卷"} 找到了晴/阴天的朝')
        ok = False
        for d in (14, 16, 18, 20):
            if await quiet(b, d): ok = True; break
        check(ok, '找到了鸟不动的午后')
        ok = False
        for d in (14, 16, 18, 20):
            if await ear(b, d): ok = True; break
        check(ok, '#408 找到了晴/阴天的朝')
        await b.close()
    print('matsu-su:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

# 运行：python3 tests/ochi-tsubaki.py [输出目录]   （需要 playwright 和 chromium）
# 落椿（Claude，2026-12-26）：山茶整朵落花。廊下山茶在花期（plant.stage 'flower'）时，按月份在树下草地上画几朵落椿：
# 12 月 1、1 月 2、2 月 3、3 月 4、4 月 3；11 月（初开）和花期以外（leaf/shoot/fruit）没有。只看日期，不加存档字段。
# 检查：每月的数量；落花都在山茶树冠下（x 690–770）、小路上沿以上（不压在路上）、不压住芽（SHOOT 773,324）、
# 种子芽（702,334）和庭石；同一天重画数量不变；换日期会刷新；绘卷、团子两种画风都画；无页面报错。给了输出目录就存截图。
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

COUNT = '''([date, stage]) => { const ms = Date.parse(date + 'T13:00:00+09:00'); garden = () => Env.at(ms);
  s.livingHistory.garden.plant.stage = stage; paint(); paint();
  const st = document.querySelector('main > svg');
  return { scene: st.dataset.scene, boxes: [...st.querySelectorAll('g.ochi-tsubaki')].map(g => { const m = g.transform.baseVal.consolidate().matrix; const b = g.getBBox();
    const x0 = m.a > 0 ? m.e + b.x : m.e - b.x - b.width; return [x0, m.f + b.y, x0 + b.width, m.f + b.y + b.height]; }) }; }'''

PICK = '''(id)=>{const c=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label')===id);
  c.dispatchEvent(new MouseEvent('click',{bubbles:true}));}'''
GO = '''()=>{[...document.querySelectorAll('.mountain-context button')].find(b=>/近看|进入/.test(b.textContent)).click();}'''

async def run(b, dango):
    tag = '团子' if dango else '绘卷'
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
    await ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_timeout(1500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    await pg.evaluate(PICK, '廊下'); await pg.evaluate(GO); await pg.wait_for_timeout(300)
    want = {'2026-11-20': 0, '2026-12-20': 1, '2027-01-20': 2, '2027-02-20': 3, '2027-03-20': 4, '2027-04-20': 3}
    for date, n in want.items():
        r = await pg.evaluate(COUNT, [date, 'flower'])
        check(r['scene'] == 'veranda' and len(r['boxes']) == n, f'{tag} {date} 花期：落椿 {len(r["boxes"])} 朵（应 {n}）')
        for x0, y0, x1, y1 in r['boxes']:
            # 小路上沿：(666,325)→(800,292)；芽 761–784 × 312–334；种子芽 690–712 × 317–335；庭石约 668–706 × 325–347
            path_top = 325 - (min(x1, 800) - 666) * 33 / 134
            ok = 690 <= x0 and x1 <= 770 and y1 <= path_top and y0 > 270 and \
                 not (x1 > 761 and y1 > 312) and not (x0 < 712 and y1 > 317)
            if not ok: check(False, f'{tag} {date} 落椿位置 {[round(v) for v in (x0, y0, x1, y1)]}')
    again = await pg.evaluate(COUNT, ['2027-03-20', 'flower'])
    check(len(again['boxes']) == 4, f'{tag} 同一天重画数量不变')
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        r = await pg.evaluate("()=>{const r=document.querySelector('main > svg').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}")
        await pg.screenshot(path=os.path.join(OUT, f'ochi-tsubaki-{"dango" if dango else "emaki"}.png'), clip=r)
    for stage in ('leaf', 'shoot', 'fruit'):
        r = await pg.evaluate(COUNT, ['2027-03-20', stage])
        check(len(r['boxes']) == 0, f'{tag} 3 月 {stage}：没有落椿')
    await pg.evaluate('SanjoPresentation.openScene("study")'); await pg.wait_for_timeout(200)
    r = await pg.evaluate(COUNT, ['2027-03-20', 'flower'])
    check(r['scene'] != 'veranda' and len(r['boxes']) == 0, f'{tag} 书斋里没有落椿')
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True): await run(b, dango)
        await b.close()
    print('ochi-tsubaki:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

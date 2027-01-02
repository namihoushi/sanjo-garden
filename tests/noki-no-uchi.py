# 运行：python3 tests/noki-no-uchi.py [截图目录]   （需要 playwright 和 chromium）
# 軒の内（Claude，2027-01-02）：雨天、雪天在廊下「看庭院」（look）或直义看花木（flowers）时，人留在自己的円座上、
# 面朝庭院（和「在廊下听檐雨」同样的 watch 姿势），不再走下廊缘站到雨雪里的山茶前。晴天、阴天不变：照旧下到庭里站着看。
# 只改画面（stage-model.js layout），不改作息、活动、存档。
# 检查（绘卷、团子两种画风）：
#   1. 自然状态：2027-01-21 13:00 雨天，尊氏的活动是 look（山居作息自然走到这一格），近景里他坐在右座 (440,376)、
#      watch、朝右、不算 outdoor；落脚点在雨的 clip 以外（廊下地板上）；
#   2. 设定状态：雨天两人都 look、雪天直义 flowers、雨天尊氏 look 且直义 rain-listen——都在各自円座，朝右；
#   3. 对照：晴天两人都 look——照旧下到庭里 (684,384)/(562,392)、flowers、outdoor；
#   4. DOM 里 #bro/#tada 的 .figure-ground 位置和 layout 一致；无页面报错。
import asyncio, functools, http.server, os, re, sys, threading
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

ENTER = '''()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>/近看|进入/.test(x.textContent));
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()}'''
SET = '''([bro,tada])=>{const L=s.livingHistory,now=L.cursor;s.away={};s.story=null;s.storyCaption='';L.invitation=null;
  const name={look:'看庭院',flowers:'观花木','rain-listen':'在廊下听檐雨'},intent={look:'rest',flowers:'project','rain-listen':'rest'};
  [['尊氏',bro],['直义',tada]].forEach(([w,id])=>L.actors[w]=Object.assign({},L.actors[w]||{},
    {id,name:name[id],intent:intent[id],scene:'veranda',status:'active',since:now,until:now+2}));
  L.garden.cat={action:'sleep',scene:'robata',changed:now};paint();}'''
READ = '''()=>{const t=e=>{const el=document.getElementById(e),fg=el?.querySelector('.figure-ground');
    const m=fg&&/translate\\(([-\\d.]+) ([-\\d.]+)\\)/.exec(fg.getAttribute('transform'));
    return {xy:m?[+m[1],+m[2]]:null,shown:!!el&&getComputedStyle(el).display!=='none'&&el.style.visibility!=='hidden'}};
  const L=SanjoStageModel.layout('veranda',s,{});
  return {kind:garden().weather.kind,acts:['尊氏','直义'].map(w=>s.livingHistory.actors[w]?.id+'@'+s.livingHistory.actors[w]?.scene),
    people:L.people.map(p=>({id:p.id,pose:p.pose,x:p.x,y:p.y,toward:p.toward,outdoor:p.outdoor,visible:p.visible})),
    dom:{bro:t('bro'),tada:t('tada')},clip:document.querySelector('#sceneWindow path')?.getAttribute('d')||''}}'''
SEAT = {'bro': (440, 376), 'tada': (291, 375)}
# 雨雪 clip（scene-live.js）：左开口 x191–430 到 y312；右边 x450 以外、廊缘斜线 (472,312)→(562,450) 以外
def in_weather(x, y):
    if 191 <= x <= 430 and 120 <= y <= 312: return True
    if x >= 450 and y <= 312: return True
    return y > 312 and x >= 472 + (y - 312) * 90 / 138

async def page(b, dango, when):
    ctx = await b.new_context(viewport={'width': 960, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("try{localStorage.setItem('sanjo-dango','1')}catch{}")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=when)
    await pg.goto(URL); await pg.clock.run_for(2500)
    entered = await pg.evaluate(ENTER); await pg.clock.run_for(1500)
    return ctx, pg, errs, entered

def seated(tag, st, who):
    p = next(q for q in st['people'] if q['id'] == who)
    d = st['dom'][who]
    ok = p['visible'] and p['pose'] == 'watch' and not p['outdoor'] and p['toward'] == 1 and (p['x'], p['y']) == SEAT[who]
    check(ok, f'{tag} {who}: 在自己的円座上看庭院（{p}）')
    check(d['xy'] is not None and abs(d['xy'][0] - p['x']) < .6 and abs(d['xy'][1] - p['y']) < .6,
          f'{tag} {who}: 画面位置与 layout 一致（{d}）')
    check(not in_weather(p['x'], p['y']), f'{tag} {who}: 落脚点不在雨雪里')

async def shot(pg, name):
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, name))

async def run(b, dango):
    style = '团子' if dango else '绘卷'
    tagf = 'dango' if dango else 'emaki'
    # 1. 自然状态
    ctx, pg, errs, entered = await page(b, dango, '2027-01-21T13:00:00+09:00')
    st = await pg.evaluate(READ)
    check(entered == 'veranda' and st['kind'] == 'rain' and st['acts'][0] == 'look@veranda',
          f'{style} 自然：雨天 13:00，尊氏 look 在廊下（{st["kind"]} {st["acts"]}）')
    seated(f'{style} 自然雨', st, 'bro')
    await shot(pg, f'noki-{tagf}-natural-rain.png')
    check(not errs, f'{style} 自然：无页面报错 {errs[:1]}')
    await ctx.close()
    # 2. 设定状态（雨、雪）和 3. 晴天对照
    cases = [('2027-01-21T13:00:00+09:00', 'rain', ('look', 'look'), ('bro', 'tada'), 'rain-both-look'),
             ('2027-01-21T13:00:00+09:00', 'rain', ('look', 'rain-listen'), ('bro', 'tada'), 'rain-look-listen'),
             ('2027-02-01T13:00:00+09:00', 'snow', ('look', 'flowers'), ('bro', 'tada'), 'snow-flowers')]
    for when, kind, acts, whos, name in cases:
        ctx, pg, errs, entered = await page(b, dango, when)
        await pg.evaluate(SET, list(acts)); await pg.clock.run_for(1200); await pg.evaluate('paint()')
        st = await pg.evaluate(READ)
        check(st['kind'] == kind, f'{style} {name}: 天气 {st["kind"]}')
        for who in whos: seated(f'{style} {name}', st, who)
        await shot(pg, f'noki-{tagf}-{name}.png')
        check(not errs, f'{style} {name}: 无页面报错 {errs[:1]}')
        await ctx.close()
    ctx, pg, errs, entered = await page(b, dango, '2027-04-14T10:02:20+09:00')
    await pg.evaluate(SET, ['look', 'look']); await pg.clock.run_for(1200); await pg.evaluate('paint()')
    st = await pg.evaluate(READ)
    check(st['kind'] in ('clear', 'cloudy'), f'{style} 晴天对照：天气 {st["kind"]}')
    for who, xy in (('bro', (684, 384)), ('tada', (562, 392))):
        p = next(q for q in st['people'] if q['id'] == who)
        check(p['pose'] == 'flowers' and p['outdoor'] and (p['x'], p['y']) == xy, f'{style} 晴天对照 {who}: 照旧下到庭里 {p}')
    await shot(pg, f'noki-{tagf}-clear-look.png')
    check(not errs, f'{style} 晴天对照：无页面报错 {errs[:1]}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for dango in (False, True):
            await run(b, dango)
        await b.close()
    print('FAIL' if fails else 'PASS', fails)
    sys.exit(1 if fails else 0)
asyncio.run(main())

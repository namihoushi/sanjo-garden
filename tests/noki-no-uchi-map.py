# 运行：python3 tests/noki-no-uchi-map.py [截图目录]   （需要 playwright 和 chromium）
# 軒の内・山居图（Claude，2027-01-02）：近景 #629 之后，山居图也一致——雨天、雪天在廊下 look / flowers 时，
# 两人坐在廊下座位（sit，「檐下赏庭」「檐下看花」），不再站到廊缘的雨里；晴天照旧站在廊缘，但两人分开站，不再重叠在同一点。
# 只改画面（mountain-model.js cast），不改作息、活动、存档。
# 检查（绘卷、团子两种画风）：
#   1. 自然状态：2027-01-21 13:00 雨天（山居作息自然走到尊氏 look），山居图上尊氏 data-pose=sit、在廊下座位；
#   2. 设定状态：雨天 look/flowers——两人 sit，位置是廊下座位；晴天 look/flowers——两人 flowers、两个不同落脚点；
#   3. DOM 里 [data-resident] 的 transform 和 cast 一致，无页面报错。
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

SET = '''([bro,tada])=>{const L=s.livingHistory,now=L.cursor;s.away={};s.story=null;s.storyCaption='';L.invitation=null;
  [['尊氏',bro],['直义',tada]].forEach(([w,id])=>L.actors[w]=Object.assign({},L.actors[w]||{},
    {id,intent:id==='flowers'?'project':'rest',scene:'veranda',status:'active',since:now,until:now+2}));paint();}'''
READ = '''()=>{const cast=SanjoMountainModel.cast(s,garden());
  const dom=id=>{const n=document.querySelector('[data-resident="'+id+'"]');const m=n&&/translate\\(([-\\d.]+) ([-\\d.]+)\\)/.exec(n.getAttribute('transform'));
    return {pose:n?.dataset.pose,xy:m?[+m[1],+m[2]]:null}};
  return {kind:garden().weather.kind,acts:['尊氏','直义'].map(w=>s.livingHistory.actors[w]?.id+'@'+s.livingHistory.actors[w]?.scene),
    cast:cast.map(p=>({id:p.id,zone:p.zone,pose:p.pose,action:p.action,foot:p.foot})),dom:{bro:dom('bro'),tada:dom('tada')}}}'''
SEAT = {'bro': [591, 490], 'tada': [555, 511]}

async def page(b, dango, when):
    ctx = await b.new_context(viewport={'width': 960, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("try{localStorage.setItem('sanjo-dango','1')}catch{}")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=when)
    await pg.goto(URL); await pg.clock.run_for(2500)
    return ctx, pg, errs

def person(tag, st, who, pose, foot, action=None):
    p = next(q for q in st['cast'] if q['id'] == who); d = st['dom'][who]
    check(p['zone'] == 'veranda' and p['pose'] == pose and p['foot'] == foot and (action is None or p['action'] == action),
          f'{tag} {who}: {p}')
    check(d['pose'] == pose and d['xy'] is not None and abs(d['xy'][0] - foot[0]) < .6 and abs(d['xy'][1] - foot[1]) < .6,
          f'{tag} {who}: 山居图画面一致 {d}')

async def shot(pg, name):
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.screenshot(path=os.path.join(OUT, name), clip={'x': 300, 'y': 300, 'width': 260, 'height': 180})

async def run(b, dango):
    style = '团子' if dango else '绘卷'; tagf = 'dango' if dango else 'emaki'
    ctx, pg, errs = await page(b, dango, '2027-01-21T13:00:00+09:00')
    await pg.clock.run_for(8000)
    st = await pg.evaluate(READ)
    check(st['kind'] == 'rain' and st['acts'][0] == 'look@veranda', f'{style} 自然：雨天 13:00 尊氏 look 在廊下 {st["acts"]}')
    person(f'{style} 自然雨', st, 'bro', 'sit', SEAT['bro'], '檐下赏庭')
    await shot(pg, f'noki-map-{tagf}-natural-rain.png')
    check(not errs, f'{style} 自然：无页面报错 {errs[:1]}')
    await ctx.close()
    for when, kind, name in (('2027-01-21T13:00:00+09:00', 'rain', 'rain'), ('2027-02-01T13:00:00+09:00', 'snow', 'snow'),
                             ('2027-04-14T10:02:00+09:00', None, 'dry')):
        ctx, pg, errs = await page(b, dango, when)
        await pg.evaluate(SET, ['look', 'flowers']); await pg.clock.run_for(8000)
        st = await pg.evaluate(READ)
        if kind:
            check(st['kind'] == kind, f'{style} {name}: 天气 {st["kind"]}')
            person(f'{style} {name}', st, 'bro', 'sit', SEAT['bro'], '檐下赏庭')
            person(f'{style} {name}', st, 'tada', 'sit', SEAT['tada'], '檐下看花')
        else:
            check(st['kind'] in ('clear', 'cloudy'), f'{style} 晴天：天气 {st["kind"]}')
            person(f'{style} 晴天', st, 'bro', 'flowers', [652, 513], '赏庭')
            person(f'{style} 晴天', st, 'tada', 'flowers', [620, 522], '看花')
        await shot(pg, f'noki-map-{tagf}-{name}.png')
        check(not errs, f'{style} {name}: 无页面报错 {errs[:1]}')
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

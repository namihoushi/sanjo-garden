# 运行：python3 tests/akebono-map.py [输出目录]   （需要 playwright 和 chromium）
# 山居図の曙雲（Claude，2026-12-31）：晴天黎明，山居图上方金霞和最远一道山之间也有几道远远的紫云（map-light.js #mlAkebonoBands）。
# 检查：图层在山居图底图和天色之后、房屋人物之前；有云的日子黎明出现、正午没有；没有云的日子、雨天黎明没有；像素上看得见
# （隐藏后颜色会变）；挪到山线下面的云会被远山挡住（遮罩负对照）。两种画风都跑，全程无页面报错。只读：不写存档。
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

FIND = '''()=>{const J=k=>Date.parse(k+'T00:00:00+09:00');let t=Date.parse('2027-03-10T12:00:00+09:00'),r={};
  for(let i=0;i<400&&!(r.on&&r.off&&r.wet);i++,t+=864e5){const g=Env.at(t),k=g.date,w=g.weather.kind;
    let m=J(k)+4*3600e3;while(Env.at(m).sun.alt<-2&&m<J(k)+9*3600e3)m+=60e3;
    const a=SanjoMapLight.akebono(Env.at(m));
    if(w==='clear'&&a.op>0&&Env.at(m).weather.kind==='clear'&&!r.on)r.on=m;else if(w==='clear'&&a.op===0&&Env.at(m).weather.kind==='clear'&&!r.off)r.off=m;
    if(w==='rain'&&Env.at(m).weather.kind==='rain'&&!r.wet)r.wet=m;}
  return r;}'''
AT = '''(ms)=>{garden=()=>Env.at(ms);paint();
  const map=document.getElementById('mountainView'),b=document.getElementById('mlAkebonoBands'),clip=document.getElementById('mlAkebonoClip'),
    print=map.querySelector('image'),rooms=document.getElementById('mountainRooms'),g=garden();
  const after=(x,y)=>!!x&&!!y&&!!(x.compareDocumentPosition(y)&Node.DOCUMENT_POSITION_PRECEDING);
  return {alt:+g.sun.alt.toFixed(1),w:g.weather.kind,n:b?b.querySelectorAll('path').length:0,
    shown:!!b&&b.style.display!=='none'&&+b.getAttribute('opacity')>0,op:b?+b.getAttribute('opacity'):-1,
    masked:clip?.getAttribute('mask')==='url(#mlAkebonoMask)'&&!!document.getElementById('mlAkebonoMask'),
    afterPrint:after(clip,print),beforeRooms:!!rooms&&after(rooms,clip),calc:SanjoMapLight.akebono(g),band:SanjoMapLight.AKEBONO.map[3]}}'''
PT = '''([x,y])=>{const m=document.getElementById('mountainView').getScreenCTM(),p=new DOMPoint(x,y).matrixTransform(m);return {x:p.x,y:p.y}}'''

async def shot(pg, pt):
    return await pg.screenshot(clip={'x': pt['x'] - 2, 'y': pt['y'] - 1, 'width': 4, 'height': 2})

async def run(b, dango):
    tag = '团子' if dango else '绘卷'
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-03-20T12:00:00+09:00')
    await pg.goto(URL); await pg.clock.run_for(2400)
    d = await pg.evaluate(FIND)
    check(all(d.get(k) for k in ('on', 'off', 'wet')), f'{tag} 找到有云、没有云的晴天早晨和雨天早晨')
    r = await pg.evaluate(AT, d['on'])
    check(r['shown'] and r['n'] == 5 and abs(r['op'] - r['calc']['op']) < 1e-9, f'{tag} 黎明（日{r["alt"]}°）山居图曙云 {r["n"]} 道，浓度 {r["op"]}')
    check(r['masked'] and r['afterPrint'] and r['beforeRooms'], f'{tag} 在山居图底图之后、房屋之前，用远山线遮罩')
    # 像素：第四道云（右侧天空）的中心，隐藏后颜色不同
    x, y, ln = r['band'][0], r['band'][1], r['band'][2]
    pt = await pg.evaluate(PT, [x + r['calc']['dx'] + ln / 2, y])
    await pg.wait_for_timeout(300)
    a = await shot(pg, pt); await pg.wait_for_timeout(400); a2 = await shot(pg, pt)
    check(a == a2, f'{tag} 对照：不隐藏时那一点前后一致')
    await pg.evaluate("document.getElementById('mlAkebonoBands').style.visibility='hidden'")
    await pg.wait_for_timeout(100)
    z = await shot(pg, pt)
    check(a != z, f'{tag} 山居图天空里看得见云（隐藏后像素不同）')
    await pg.evaluate("document.getElementById('mlAkebonoBands').style.removeProperty('visibility')")
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('#mountainView').screenshot(path=os.path.join(OUT, f'akebono-map-{"dango" if dango else "emaki"}.png'))
    # 遮罩负对照：把这道云挪到远山里面（往下 60），应被山挡住，看不出差别
    p2 = await pg.evaluate(PT, [x + r['calc']['dx'] + ln / 2, y + 60])
    await pg.evaluate("document.querySelectorAll('#mlAkebonoBands path')[3].setAttribute('transform','translate(0 60)')")
    await pg.wait_for_timeout(100)
    m1 = await shot(pg, p2)
    await pg.evaluate("document.getElementById('mlAkebonoBands').style.visibility='hidden'")
    await pg.wait_for_timeout(100)
    m2 = await shot(pg, p2)
    check(m1 == m2, f'{tag} 挪到山线下面的云被远山挡住')
    await pg.evaluate("document.getElementById('mlAkebonoBands').style.removeProperty('visibility');document.querySelectorAll('#mlAkebonoBands path')[3].removeAttribute('transform')")
    for label, ms in [('正午', d['on'] + 7 * 3600e3), ('没有云的日子', d['off']), ('雨天黎明', d['wet'])]:
        r = await pg.evaluate(AT, ms)
        check(not r['shown'], f'{tag} {label}（{r["w"]}，日{r["alt"]}°）山居图没有曙云')
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for dango in (False, True): await run(b, dango)
        await b.close()
    print('PASS' if not fails else f'FAIL {fails}')
    sys.exit(1 if fails else 0)
asyncio.run(main())

# 运行：python3 tests/akebono.py [输出目录]   （需要 playwright 和 chromium）
# 曙の雲（Claude，2026-12-31）：晴天黎明，廊下、溪边、松径近景的天空低处有几道细细的紫云（map-light.js akebono）。
# 检查：画在近景画之后面（山、松、檐会挡住），在日轮之前；有云的日子黎明出现、正午没有；雨天、没有云的日子、
# 书斋没有；像素上确实看得见（先停掉飘落的花瓣等动画层，隐藏云后那一点颜色会变）。两种画风都跑，全程无页面报错。只读：不写存档。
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

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''
# 找日子：晴天、按日期有曙云的早晨 on，与晴天但没有的早晨 off，以及雨天早晨 wet；时刻取日高约 −2°
FIND = '''()=>{const J=k=>Date.parse(k+'T00:00:00+09:00');let t=Date.parse('2027-03-10T12:00:00+09:00'),r={};
  for(let i=0;i<400&&!(r.on&&r.off&&r.wet);i++,t+=864e5){const g=Env.at(t),k=g.date,w=g.weather.kind;
    let m=J(k)+4*3600e3;while(Env.at(m).sun.alt<-2&&m<J(k)+9*3600e3)m+=60e3;
    const a=SanjoMapLight.akebono(Env.at(m));
    if(w==='clear'&&a.op>0&&!r.on)r.on=m;else if(w==='clear'&&a.op===0&&Env.at(m).weather.kind==='clear'&&!r.off)r.off=m;
    if(w==='rain'&&Env.at(m).weather.kind==='rain'&&!r.wet)r.wet=m;}
  return r;}'''
AT = '''([ms,room])=>{garden=()=>Env.at(ms);SanjoPresentation.openScene(room);paint();
  const st=document.querySelector('main > svg'),ak=document.getElementById('closeAkebono'),sun=st.querySelector('#sun'),
    art=[...st.querySelectorAll('image')].find(i=>/assets\\//.test(i.getAttribute('href')||'')),g=garden();
  return {scene:st.dataset.scene,alt:+g.sun.alt.toFixed(1),w:g.weather.kind,
    shown:!!ak&&ak.style.display!=='none'&&+ak.getAttribute('opacity')>0,op:ak?+ak.getAttribute('opacity'):-1,n:ak?ak.querySelectorAll('path').length:0,
    behindArt:!!ak&&!!art&&!!(ak.compareDocumentPosition(art)&Node.DOCUMENT_POSITION_FOLLOWING),
    afterSun:!!ak&&!!sun&&!!(ak.compareDocumentPosition(sun)&Node.DOCUMENT_POSITION_PRECEDING),
    calc:SanjoMapLight.akebono(g)}}'''

async def run(b, dango):
    tag = '团子' if dango else '绘卷'
    ctx = await b.new_context(viewport={'width': 950, 'height': 1050}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-03-20T12:00:00+09:00')
    await pg.goto(URL); await pg.clock.run_for(2400)
    await pg.evaluate(ENTER)
    d = await pg.evaluate(FIND)
    check(all(d.get(k) for k in ('on', 'off', 'wet')), f'{tag} 找到有云、没有云的晴天早晨和雨天早晨')
    # 像素：廊下右侧天空里最上一道云的中心，隐藏云后颜色明显不同
    r = await pg.evaluate(AT, [d['on'], 'veranda'])
    await pg.wait_for_function("[...document.querySelectorAll('main > svg image')].some(i=>/veranda/.test(i.getAttribute('href')||''))")
    box = await pg.evaluate('''(dx)=>{const st=document.querySelector('main > svg').getBoundingClientRect(),k=st.width/800;
      return {x:st.x+(548+dx+150)*k,y:st.y+66*k}}''', r['calc']['dx'])
    await pg.evaluate("for(const id of ['petals','rain','snow'])document.getElementById(id)?.style.setProperty('display','none')")
    await pg.wait_for_timeout(2500)
    clip = {'x': box['x'] - 2, 'y': box['y'] - 2, 'width': 4, 'height': 4}
    a = await pg.screenshot(clip=clip); await pg.wait_for_timeout(400); a2 = await pg.screenshot(clip=clip)
    check(a == a2, f'{tag} 对照：不隐藏时那一点前后一致（不是动画造成的差异）')
    await pg.evaluate("document.getElementById('closeAkebono').style.visibility='hidden'")
    await pg.wait_for_timeout(100)
    z = await pg.screenshot(clip=clip)
    if OUT and a == z: open(os.path.join(OUT, 'akebono-pixel-fail.png'), 'wb').write(await pg.screenshot())
    check(a != z, f'{tag} 廊下天空里看得见云（隐藏后像素不同）')
    await pg.evaluate("document.getElementById('closeAkebono').style.removeProperty('visibility');for(const id of ['petals','rain','snow'])document.getElementById(id)?.style.removeProperty('display')")
    for room, n in [('veranda', 4), ('stream', 3), ('pines', 3)]:
        r = await pg.evaluate(AT, [d['on'], room])
        check(r['scene'] == room and r['shown'] and r['n'] == n and abs(r['op'] - r['calc']['op']) < 1e-9,
              f'{tag} {room} 黎明（日{r["alt"]}°）曙云 {r["n"]} 道，浓度 {r["op"]}')
        check(r['behindArt'] and r['afterSun'], f'{tag} {room} 在近景画之后、日轮之前')
        if OUT:
            os.makedirs(OUT, exist_ok=True)
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'akebono-{"dango" if dango else "emaki"}-{room}.png'))
    for label, ms, room in [('正午', d['on'] + 7 * 3600e3, 'veranda'), ('没有云的日子', d['off'], 'veranda'),
                            ('雨天黎明', d['wet'], 'veranda'), ('书斋', d['on'], 'study')]:
        r = await pg.evaluate(AT, [ms, room])
        check(not r['shown'], f'{tag} {label}（{r["scene"]}，{r["w"]}，日{r["alt"]}°）没有曙云')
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

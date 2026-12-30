# 运行：python3 tests/yuki-miki.py [输出目录]   （需要 playwright 和 chromium）
# 雪は幹に積もらない（Claude，2026-12-26）：廊下近景的庭雪（closeSun .cs-yuki）和雪明かり（closeYukiPool）以前用 csGarden，
# 把立在庭里的松（veranda.svg 的 5 棵 #matsu）和山茶的树干、低处叶子也一起刷白了。现在用 csYukiGarden 把它们留出来。
# 检查（雪后晴朝 9 时、雪夜 22 时，绘卷、团子两种画风）：山茶树干、近处松干上的像素和没下雪的晴天差不多（不发白）；
# 旁边空地确实变白；负对照：把 .cs-yuki 的 mask 拿掉，树干就变白。雪夜 closeYukiPool 用 csYukiGarden；无页面报错。
import asyncio, functools, http.server, io, os, sys, threading
from playwright.async_api import async_playwright
from PIL import Image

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

FIND = '''(kind) => { let t = Date.parse('2027-01-01T12:00:00+09:00');
  for (let i = 0; i < 800; i++, t += 864e5) { const w = Env.at(t).weather.kind, p = Env._internal.weather(t - 864e5).kind;
    if (kind === 'yukiake' ? w === 'clear' && p === 'snow' : kind === 'snow' ? w === 'snow' : w === 'clear' && p === 'clear') return Env.at(t).date; }
  return null; }'''
SET = '''(ms) => { garden = () => Env.at(ms); paint(); paint(); const cs = document.getElementById('closeSun'), y = cs.querySelector('.cs-yuki');
  return { kind: garden().weather.kind, scene: document.querySelector('main > svg').dataset.scene, yuki: +y.getAttribute('opacity') * +cs.getAttribute('opacity'),
    mask: y.getAttribute('mask'), pool: document.getElementById('closeYukiPool').getAttribute('mask'), glow: +document.getElementById('closeYukiPool').getAttribute('opacity') }; }'''
NOTRANS = "()=>{const st=document.createElement('style');st.textContent='#closeSun,#closeYukiPool,#shade,#closeMoonPool{transition:none!important}';document.head.append(st)}"
PICK = '''(id)=>{const c=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label')===id);
  c.dispatchEvent(new MouseEvent('click',{bubbles:true}));}'''
GO = '''()=>{[...document.querySelectorAll('.mountain-context button')].find(b=>/近看|进入/.test(b.textContent)).click();}'''
# 舞台坐标（veranda.svg 在舞台上 y −10）：山茶树干 t=.15、近处松（255,240）干根、旁边空地
TRUNK = {'山茶树干': (740.7, 272.2), '松干': (252.5, 224.5)}
OPEN = (620, 255)

async def shot(pg):
    r = await pg.evaluate("()=>{const r=document.querySelector('main > svg').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}")
    png = await pg.screenshot(clip=r)
    im = Image.open(io.BytesIO(png)).convert('RGB'); k = im.width / 800
    def lum(p):
        x, y = round(p[0] * k), round(p[1] * k)
        px = [im.getpixel((x + dx, y + dy)) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]
        return sum(.299 * a + .587 * b + .114 * c for a, b, c in px) / len(px)
    return im, lum

async def run(b, dango):
    tag = '团子' if dango else '绘卷'
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, device_scale_factor=2, service_workers='block')
    await ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_timeout(1500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    await pg.evaluate(PICK, '廊下'); await pg.evaluate(GO); await pg.wait_for_timeout(300)
    await pg.evaluate(NOTRANS)
    # 人和猫按真实时刻的作息站位，可能正好挡在量点上（2026-12-30 正午前后挡住了空地）：只量庭院本身
    await pg.add_style_tag(content='#tada,#bro,#cat{visibility:hidden!important}')
    clear, ake, snow = [await pg.evaluate(FIND, k) for k in ('clear', 'yukiake', 'snow')]
    check(clear and ake and snow, f'{tag} 找到晴天 {clear}、雪后晴天 {ake}、雪天 {snow}')
    J = lambda d, h: f'{d}T{h:02d}:00:00+09:00'
    ms = lambda d, h: pg.evaluate(f"Date.parse('{J(d, h)}')")
    r0 = await pg.evaluate(SET, await ms(clear, 9)); await pg.wait_for_timeout(200); _, l0 = await shot(pg)
    r1 = await pg.evaluate(SET, await ms(ake, 9)); await pg.wait_for_timeout(200); im1, l1 = await shot(pg)
    check(r0['scene'] == r1['scene'] == 'veranda' and r0['yuki'] == 0 and r1['yuki'] > .4, f'{tag} 晴天无庭雪，雪后晴朝庭雪 {r1["yuki"]:.2f}')
    check(r1['mask'] == 'url(#csYukiGarden)', f'{tag} .cs-yuki 用 csYukiGarden（{r1["mask"]}）')
    check(l1(OPEN) - l0(OPEN) > 25, f'{tag} 空地变白：{l0(OPEN):.0f} → {l1(OPEN):.0f}')
    for name, p in TRUNK.items():
        check(abs(l1(p) - l0(p)) < 20, f'{tag} {name}不发白：晴天 {l0(p):.0f}，雪后 {l1(p):.0f}')
    if OUT:
        os.makedirs(OUT, exist_ok=True); im1.save(os.path.join(OUT, f'yuki-miki-{"dango" if dango else "emaki"}.png'))
    # 负对照：去掉 mask，树干会被刷白
    await pg.evaluate("()=>document.querySelector('#closeSun .cs-yuki').removeAttribute('mask')"); await pg.wait_for_timeout(200)
    _, ln = await shot(pg)
    check(all(ln(p) - l0(p) > 25 for p in TRUNK.values()), f'{tag} 负对照：没有 mask 时树干发白（' + '，'.join(f'{n} {ln(p):.0f}' for n, p in TRUNK.items()) + '）')
    await pg.evaluate("()=>document.querySelector('#closeSun .cs-yuki').setAttribute('mask','url(#csYukiGarden)')")
    rn = await pg.evaluate(SET, await ms(snow, 22))
    check(rn['glow'] > 0 and rn['pool'] == 'url(#csYukiGarden)', f'{tag} 雪夜雪明かり {rn["glow"]:.2f} 用 csYukiGarden（{rn["pool"]}）')
    await pg.wait_for_timeout(200); _, l2 = await shot(pg)
    r3 = await pg.evaluate(SET, await ms(clear, 22)); await pg.wait_for_timeout(200); _, l3 = await shot(pg)
    for name, p in TRUNK.items():
        check(l2(p) - l3(p) < 20, f'{tag} 雪夜{name}不发白：晴夜 {l3(p):.0f}，雪夜 {l2(p):.0f}')
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True): await run(b, dango)
        await b.close()
    print('yuki-miki:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

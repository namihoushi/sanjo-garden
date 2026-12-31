# 运行：python3 tests/mado-kure.py [输出目录]   （需要 playwright 和 chromium）
# 窓景の暮色（Claude，2026-12-28）：炉端、小佛堂的连子窗里，晴天黄昏远山染上廊下同样的暮色（tooyama），近坡染上户外地面的
# 入り日（irihi），只在窗格之间。正式页，绘卷和团子两种画风，2027-01-12（晴）：
#   · 16:40（日高约 0.8°）：远山、近坡的像素比把这两层关掉时更暗更暖（multiply 真的生效，不是平涂）；
#   · 窗棂、金霞的像素不变（不染窗框、不染霞）；
#   · 17:05（约 −3.8°）：远山仍染（转暮紫），近坡不再有日色；正午两层都是 0；
#   · 无页面报错。只读，不保留存档。
# 2026-12-31：以前用 setAttribute('opacity',0) 关层，但假时钟照常走，map-light 的光影更新会在截图前把 opacity 写回去，
#   所以「关层」那张有时其实没关，结果时好时坏（团子、绘卷都会）。现在用 style.display='none' 关层（光影更新不碰它），
#   并且截图前等画面稳定。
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
ENTER = '''(sc)=>{const r=document.querySelector('.mountain-roof[data-cover="'+sc+'"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>/近看|进入/.test(x.textContent));
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()}'''
# 舞台坐标（窗画在 y −10）：窗格之间的远山、近坡、金霞，以及一根窗棂
PTS = {'robata': {'far': (86, 175), 'near': (107, 202), 'kasumi': (128, 157), 'bar': (75, 175)},
       'shrine': {'far': (80, 170), 'near': (118, 202), 'kasumi': (156, 157), 'bar': (80, 176.5)}}
PREFIX = {'robata': 'cf', 'shrine': 'cs'}

async def shot(pg):
    # 等画面稳定：连拍到前后两张完全一样为止（最多 6 张）。
    await pg.wait_for_timeout(150)
    png = await pg.locator('main > svg').screenshot(animations='disabled')
    for _ in range(5):
        await pg.wait_for_timeout(120)
        again = await pg.locator('main > svg').screenshot(animations='disabled')
        if again == png: break
        png = again
    im = Image.open(io.BytesIO(png)).convert('RGB')
    return png, im, im.size[0] / 800, im.size[1] / 450

def px(im, sx, sy, p):
    x, y = p
    return im.getpixel((int(x * sx), int(y * sy)))

async def run(b, dango):
    style = '团子' if dango else '绘卷'
    for sc in ('robata', 'shrine'):
        for when in ('2027-01-12T12:00:00+09:00', '2027-01-12T16:40:00+09:00', '2027-01-12T17:05:00+09:00'):
            hm = when[11:16]
            ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
            if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.clock.install(time=when)
            await pg.goto(URL); await pg.clock.run_for(2000)
            check(await pg.evaluate(ENTER, sc) == sc, f'{style} {hm} 进入 {sc}')
            await pg.clock.run_for(3000)
            c = PREFIX[sc]
            op = await pg.evaluate('''(c)=>[...['madokure','madoakane']].map(k=>{const n=document.querySelector('.'+c+'-'+k);return n?+n.getAttribute('opacity'):null})''', c)
            info = await pg.evaluate("()=>{const g=garden();return [g.weather.kind,+g.sun.alt.toFixed(1)]}")
            check(info[0] == 'clear' and None not in op, f'{style} {hm} {sc}：晴天，暮色两层存在 {info} {op}')
            if None in op:
                await ctx.close(); continue
            on_png, on, sx, sy = await shot(pg)
            await pg.evaluate('''(c)=>{for(const k of ['madokure','madoakane'])document.querySelector('.'+c+'-'+k).style.display='none'}''', c)
            _, off, _, _ = await shot(pg)
            P = PTS[sc]
            d = {k: (px(on, sx, sy, p), px(off, sx, sy, p)) for k, p in P.items()}
            lum = lambda c: sum(c)
            if hm == '12:00':
                check(op == [0, 0], f'{style} 正午 {sc}：两层都是 0')
            elif hm == '16:40':
                f1, f0 = d['far']; n1, n0 = d['near']
                check(lum(f1) < lum(f0) - 15 and f1[0] - f1[2] > f0[0] - f0[2], f'{style} 日落前 {sc}：远山更暗更暖 {f0}→{f1}')
                check(lum(n1) < lum(n0) - 8 and n1[0] - n1[2] > n0[0] - n0[2] - 1, f'{style} 日落前 {sc}：近坡染上入り日 {n0}→{n1}')
            else:
                f1, f0 = d['far']; n1, n0 = d['near']
                check(lum(f1) < lum(f0) - 15, f'{style} 日没后 {sc}：远山转暮色 {f0}→{f1}')
                check(op[1] == 0 and n1 == n0, f'{style} 日没后 {sc}：近坡不再有日色')
            for k in ('kasumi', 'bar'):
                a, z = d[k]
                check(max(abs(a[i] - z[i]) for i in range(3)) <= 2, f'{style} {hm} {sc}：{k} 不染 {z}→{a}')
            if OUT:
                os.makedirs(OUT, exist_ok=True)
                open(os.path.join(OUT, f'mado-kure-{"d" if dango else "e"}-{sc}-{hm.replace(":", "")}.png'), 'wb').write(on_png)
            check(not errs, f'{style} {hm} {sc} 无页面报错 ' + ';'.join(errs[:2]))
            await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        await run(b, False); await run(b, True)
        await b.close()
    print('mado-kure: ' + ('all ok' if not fails else f'{fails} NG'))
    sys.exit(1 if fails else 0)
asyncio.run(main())

# 运行：python3 tests/robata-renji.py [输出目录]   （需要 playwright 和 chromium）
# 炉端の連子の光（Claude，2026-12-26）：炉端近景的连子窗也在南墙（和小佛堂同一个开口、同一屋檐），晴天阳光穿过竖棂，
# 在地板上落下一条条光柱（map-light.js madoHi(g, 'robata')），上端被卷起的簾切掉。
#   1. 冬至前后晴天 8:30 / 12:00 / 14:30：.cf-hi 有九条光柱、可见；早晨投向右边、午后投向左边；画在兄弟俩之下；
#   2. 夏至正午（檐挡）、阴天、夜里没有；
#   3. 光柱被壶、吊锅和自在钩挡住（#cfHiMask）：在锅身上找一个被光柱盖到的点，去掉遮罩会变亮，加回恢复；
#   4. 无页面报错。只读：全新的浏览器上下文，不保留存档。可选输出目录里存截图。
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

ENTER = '''(room)=>{const r=document.querySelector('.mountain-roof[data-cover="'+room+'"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent.startsWith('进入'));
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()}'''
LOOK = '''([iso, kind]) => { const ms = Date.parse(iso);
  garden = () => { const g = Env.at(ms); return kind ? { ...g, weather: { ...g.weather, kind } } : g; }; paint();
  const st = document.querySelector('main > svg'), hi = document.querySelector('#closeFire .cf-hi'), cf = document.getElementById('closeFire');
  const kids = [...st.children], g = garden(), ps = hi ? [...hi.querySelectorAll('path')] : [];
  const xs = ps.map(p => p.getAttribute('d').match(/-?[\\d.]+/g).map(Number)).map(n => (n[0] + n[2] + n[4] + n[6]) / 4);
  return { scene: st.dataset.scene, n: ps.length, op: hi ? +hi.getAttribute('opacity') : 0, shown: cf ? +cf.getAttribute('opacity') : 0,
    under: !!cf && ['bro', 'tada'].every(id => kids.indexOf(cf) < kids.indexOf(document.getElementById(id))),
    cx: xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0, masked: hi?.parentNode.getAttribute('mask') === 'url(#cfHiMask)',
    alt: +g.sun.alt.toFixed(1), az: +g.sun.az.toFixed(0) }; }'''

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(2500)
        check(await pg.evaluate(ENTER, 'robata') == 'robata', '进入炉端近景')
        await pg.wait_for_timeout(500)
        res = {}
        for lab, iso, kind in [('冬8:30', '2026-12-18T08:30:00+09:00', 'clear'), ('冬12:00', '2026-12-18T12:00:00+09:00', 'clear'),
                               ('冬14:30', '2026-12-18T14:30:00+09:00', 'clear'), ('春9:00', '2027-03-23T09:00:00+09:00', 'clear'),
                               ('夏12:00', '2027-06-18T12:00:00+09:00', 'clear'), ('冬12:00阴', '2026-12-18T12:00:00+09:00', 'cloudy'),
                               ('冬21:00', '2026-12-18T21:00:00+09:00', 'clear')]:
            r = await pg.evaluate(LOOK, [iso, kind]); res[lab] = r
            print(f'  {lab}: 日{r["alt"]}°/{r["az"]}° 光柱 {r["n"]} 不透明 {r["op"]} 中心 x {r["cx"]:.0f}')
            if OUT:
                os.makedirs(OUT, exist_ok=True); await pg.wait_for_timeout(1700)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'renji-{lab}.png'))
        w, n, a = res['冬8:30'], res['冬12:00'], res['冬14:30']
        check(n['scene'] == 'robata' and n['n'] == 9 and n['op'] > .2 and n['shown'] == 1, '冬晴正午：地板上九条光柱')
        check(w['n'] == 9 and a['n'] == 9 and w['cx'] > n['cx'] + 100 and a['cx'] < n['cx'] - 100, f'早晨投向右、午后投向左：{w["cx"]:.0f} → {n["cx"]:.0f} → {a["cx"]:.0f}')
        check(n['under'] and n['masked'], '光柱画在兄弟俩之下，并有遮罩')
        for lab in ['夏12:00', '冬12:00阴', '冬21:00']:
            check(res[lab]['op'] == 0, f'{lab}：没有光柱')
        # 吊锅上被光柱盖到的一点（锅身 x 372–428，y 314–346，art 坐标）：去掉遮罩会变亮，加回恢复。找不到就换时刻。
        pt = None
        for iso in ['2027-03-23T09:00:00+09:00', '2027-03-23T08:30:00+09:00', '2027-04-10T09:00:00+09:00', '2027-02-20T09:30:00+09:00']:
            await pg.evaluate(LOOK, [iso, 'clear']); await pg.wait_for_timeout(1700)
            pt = await pg.evaluate('''() => { const hi = document.querySelector('#closeFire .cf-hi'), ps = [...hi.querySelectorAll('path')];
              for (let y = 316; y < 346; y += 2) for (let x = 376; x < 426; x += 2) { const q = new DOMPoint(x, y);
                if (ps.some(p => p.isPointInFill(q))) { const r = q.matrixTransform(hi.getScreenCTM()); return { x, y, sx: r.x, sy: r.y }; } }
              return null; }''')
            if pt: pt['iso'] = iso; break
        check(pt is not None, f'有光柱经过吊锅的时刻 {pt}')
        if pt:
            from PIL import Image; import io
            async def px():
                buf = await pg.screenshot(clip={'x': pt['sx'] - .5, 'y': pt['sy'] - .5, 'width': 1, 'height': 1})
                return sum(Image.open(io.BytesIO(buf)).convert('RGB').getpixel((0, 0)))
            on = await px()
            await pg.evaluate("document.querySelector('#closeFire .cf-hi').parentNode.removeAttribute('mask')"); await pg.wait_for_timeout(100)
            off = await px()
            await pg.evaluate("document.querySelector('#closeFire .cf-hi').parentNode.setAttribute('mask','url(#cfHiMask)')"); await pg.wait_for_timeout(100)
            again = await px()
            check(off > on + 6 and abs(again - on) <= 2, f'吊锅不被光柱照亮：有遮罩 {on}，去掉遮罩 {off}，恢复 {again}')
            if OUT: await pg.locator('main > svg').screenshot(path=os.path.join(OUT, 'renji-nabe.png'))
        check(not errs, '无页面报错 ' + str(errs))
        await b.close()
    print('FAIL' if fails else 'PASS', fails)
    sys.exit(1 if fails else 0)
asyncio.run(main())

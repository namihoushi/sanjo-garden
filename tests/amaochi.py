# 运行：python3 tests/amaochi.py [输出目录]   （需要 playwright 和 chromium）
# 雨落ち (Claude, 2026-12-28)：雨天，檐头的水落在廊下外缘之外的一条线上（ambient.js 的雨垂れ、对白「先ほどから同じ所に
# 落ちておりますね」就是这条线）。.cs-amaochi 是 closeSun 里用 csGarden 蒙版的一组：一条很淡的湿土带和一列落水小坑。
# 检查（绘卷和团子两种画风，2027-01-21 13:00 雨、21:00 雨夜、2027-01-20 13:00 晴）：
#   · 雨天：同一页面里把 .cs-amaochi 的 opacity 临时设 0 与原样各截一张，外缘之外（x 250–420, y 296–302）与斜边外侧
#     靠近画面下沿（x 572–586, y 425–440）变暗；廊下地板（x 150–250, y 330–430）、障子（x 40–160, y 290–305）、
#     柱（x 432–448, y 280–305）完全不变；
#   · 晴天：.cs-amaochi 的有效不透明度为 0；
#   · 雨上がり（2026-12-28 晚）：前日下雨、今天晴/阴，濡れ縁（.cs-wet）和雨落ち仍在，晴天约 10 时板干、13 时雨落ち干，
#     阴天晚 4 小时；板比土先干；同时截图看湿边与湿土带（只在给了输出目录时保存）；
#   · 无页面报错。只读，不保留存档。页面时钟停住，只在 run_for 里前进。
import asyncio, functools, http.server, io, os, re, sys, threading
from playwright.async_api import async_playwright
from PIL import Image, ImageChops

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
FIND = re.search(r"FIND = '''(.*?)'''", open(os.path.join(ROOT, 'tests', 'light-review.py'), encoding='utf8').read(), re.S).group(1)
# 雨后：把 garden() 换成指定时刻再画一次，读 .cs-wet / .cs-amaochi 的有效不透明度
AMAATO = '''(ms)=>{garden=()=>Env.at(ms);paint();const cs=document.getElementById('closeSun');
  const op=s=>+cs.querySelector(s).getAttribute('opacity')*+cs.getAttribute('opacity');
  return {kind:Env.at(ms).weather.kind,wet:+op('.cs-wet').toFixed(3),ochi:+op('.cs-amaochi').toFixed(3)}}'''
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)
ENTER = '''(sc)=>{const r=document.querySelector('.mountain-roof[data-cover="'+sc+'"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>/近看|进入/.test(x.textContent));
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()}'''
# 人、猫、雨丝都会动：只留背景图和 closeSun，两张图之间只差 .cs-amaochi
FREEZE = '''()=>{const st=document.querySelector('main > svg'),cs=document.getElementById('closeSun');
  for(const n of st.children){if(n.tagName==='defs'||n===cs||n.tagName==='image')continue;n.style.visibility='hidden'};cs.style.transition='none'}'''

def mean_dark(a, b, sx, sy, box):
    x0, y0, x1, y1 = box
    r = (int(x0 * sx), int(y0 * sy), int(x1 * sx), int(y1 * sy))
    d = ImageChops.subtract(a.crop(r), b.crop(r)).convert('L')
    h = d.histogram(); n = sum(h)
    return sum(i * v for i, v in enumerate(h)) / n

async def run(b, dango, tag, when, rain):
    style = '团子' if dango else '绘卷'
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    # 停住页面时钟：只在 run_for 里前进，截图之间不会有 tick 重画（以前偶尔两张图一样，误报 NG）
    await pg.clock.install(time=when); await pg.clock.pause_at(when.replace(':00:00+', ':00:01+'))
    await pg.goto(URL); await pg.clock.run_for(2000)
    check(await pg.evaluate(ENTER, 'veranda') == 'veranda', f'{style}{tag} 进入廊下')
    await pg.clock.run_for(3000)
    info = await pg.evaluate('''()=>{const cs=document.getElementById('closeSun'),w=cs.querySelector('.cs-amaochi');
      return {kind:garden().weather.kind,op:+w.getAttribute('opacity')*+cs.getAttribute('opacity'),tag:w.tagName}}''')
    check(info['kind'] == ('rain' if rain else 'clear'), f'{style}{tag} 天气 {info["kind"]}')
    if not rain:
        check(info['op'] == 0, f'{style}{tag} 晴天没有雨落ち（{info["op"]}）')
        # 雨上がりの廊下：前日下雨的晴天/阴天
        c0 = await pg.evaluate(FIND, ['2027-01-05', 'ameake', 0]); k0 = await pg.evaluate(FIND, ['2027-01-05', 'ameake-kumori', 0])
        c = {h: await pg.evaluate(AMAATO, c0 + h * 3600e3) for h in (6, 9, 11, 14)}
        k = {h: await pg.evaluate(AMAATO, k0 + h * 3600e3) for h in (13, 18)}
        check(c[6]['kind'] == 'clear' and c[6]['wet'] == .4 and c[6]['ochi'] == .35 and
              c[9]['wet'] / .4 < c[9]['ochi'] / .35 and c[11]['wet'] == 0 and c[11]['ochi'] > 0 and c[14]['ochi'] == 0,
              f'{style}{tag} 雨后晴：6时 {c[6]["wet"]}/{c[6]["ochi"]} 9时 {c[9]["wet"]}/{c[9]["ochi"]} 11时 {c[11]["wet"]}/{c[11]["ochi"]} 14时 {c[14]["ochi"]}')
        check(k[13]['kind'] == 'cloudy' and k[13]['wet'] > 0 and k[13]['ochi'] > 0 and k[18]['wet'] == 0 and k[18]['ochi'] == 0,
              f'{style}{tag} 雨后阴：13时 {k[13]["wet"]}/{k[13]["ochi"]} 18时 {k[18]["wet"]}/{k[18]["ochi"]}')
        if OUT:
            await pg.evaluate(AMAATO, c0 + 8 * 3600e3); os.makedirs(OUT, exist_ok=True)
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'amaato-engawa-{"d" if dango else "e"}.png'))
    else:
        check(info['op'] > 0 and info['tag'] == 'g', f'{style}{tag} 雨天 .cs-amaochi 是 g、有效不透明度 {info["op"]:.2f}')
        await pg.evaluate(FREEZE)
        svg = pg.locator('main > svg')
        wet = Image.open(io.BytesIO(await svg.screenshot(animations='disabled'))).convert('RGB')
        # 用 style 隐藏（不是改 opacity 属性）：页面时钟仍在走，tick 会把 opacity 属性写回去
        await pg.evaluate("()=>{document.querySelector('#closeSun .cs-amaochi').style.display='none'}")
        dry = Image.open(io.BytesIO(await svg.screenshot(animations='disabled'))).convert('RGB')
        await pg.evaluate("()=>{document.querySelector('#closeSun .cs-amaochi').style.display=''}")
        sx, sy = wet.size[0] / 800, wet.size[1] / 450
        front = mean_dark(dry, wet, sx, sy, (250, 296, 420, 302))
        side = mean_dark(dry, wet, sx, sy, (572, 425, 586, 440))
        boards = mean_dark(dry, wet, sx, sy, (150, 330, 250, 430))
        shoji = mean_dark(dry, wet, sx, sy, (40, 290, 160, 305))
        post = mean_dark(dry, wet, sx, sy, (432, 280, 448, 305))
        check(front > 4, f'{style}{tag} 外缘之外的落水线变暗（平均 {front:.1f}）')
        check(side > 4, f'{style}{tag} 斜边外侧的落水线变暗（平均 {side:.1f}）')
        check(front < 40 and side < 40, f'{style}{tag} 仍然很淡（{front:.1f} / {side:.1f} < 40）')
        check(boards == 0 and shoji == 0 and post == 0, f'{style}{tag} 地板、障子、柱不变（{boards:.2f} / {shoji:.2f} / {post:.2f}）')
        if OUT:
            os.makedirs(OUT, exist_ok=True)
            wet.save(os.path.join(OUT, f'amaochi-{"d" if dango else "e"}-{tag}.png'))
    check(not errs, f'{style}{tag} 无页面报错 ' + ';'.join(errs[:2]))
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for dango in (False, True):
            await run(b, dango, ' 雨昼', '2027-01-21T13:00:00+09:00', True)
            await run(b, dango, ' 雨夜', '2027-01-21T21:00:00+09:00', True)
            await run(b, dango, ' 晴昼', '2027-01-20T13:00:00+09:00', False)
        await b.close()
    print('ALL OK' if not fails else f'{fails} NG')
    sys.exit(1 if fails else 0)
asyncio.run(main())

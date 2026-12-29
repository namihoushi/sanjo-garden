# 运行：python3 tests/ame-yuki-mado.py [输出目录]   （需要 playwright 和 chromium）
# 雨雪只落在看得见外面的地方（Claude，2026-12-27）。正式页、绘卷和团子两种画风，雨天（2027-01-21 13:00）和雪天（2027-02-01 13:00）：
#   · 书房、寝间：画的是关着的纸障子，近景里 #rain/#snow 的 clip 面积为 0，画面上看不到雨丝/雪片；
#   · 廊下：屋檐下的地板和左边的障子墙上没有雨雪，檐外（庭院、开口）照常下；
#   · 炉端、小佛堂：只在窗内；
#   · 簾と格子の奥に（Claude，2026-12-29）：雨雪天放下的簾上不落雨雪（炉端簾脚 y143、小佛堂 y92、廊下右簾 197–427×55–120），
#     炉端的竪子、小佛堂的格子木上也不落（雨雪在窗外，只从缝里看得见），缝里照常下；
#   · 檐柱の奥に（Claude，2026-12-29）：廊下画面中间的檐柱（x 431.5–448.5）上不落雨雪，雨雪在柱后；
#   · 无页面报错。
# 检查方式：只留 #rain/#snow、其余隐藏并把背景涂黑截一张，统计亮像素落在哪里（不受人物、猫走动影响）。只读，不保留存档。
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
ENTER = '''(sc)=>{const r=document.querySelector('.mountain-roof[data-cover="'+sc+'"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>/近看|进入/.test(x.textContent));
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()}'''
# 只留 #rain/#snow，其他舞台元素全部隐藏、背景涂黑，截一张；亮的像素就是看得见的雨丝/雪片
ISOLATE = '''(k)=>{const st=document.querySelector('main > svg');st.style.background='#000';
  for(const n of st.querySelectorAll('*')){if(n.closest('defs'))continue;
    const keep=n.id===k||n.closest('#'+k)||n.contains(document.getElementById(k));n.style.visibility=keep?'visible':'hidden'}}'''
async def isolated(pg, kind):
    from PIL import Image
    import io
    await pg.evaluate(ISOLATE, kind)
    png = await pg.locator('main > svg').screenshot(animations='disabled')
    A = Image.open(io.BytesIO(png)).convert('L').point(lambda v: 255 if v > 40 else 0)
    return png, A, A.size[0] / 800, A.size[1] / 450

def count(d, sx, sy, box=None):
    if box:
        x0, y0, x1, y1 = box
        d = d.crop((int(x0 * sx), int(y0 * sy), int(x1 * sx), int(y1 * sy)))
    return d.histogram()[255]

async def run(b, dango, tag, when, kind):
    style = '团子' if dango else '绘卷'
    for sc in ('study', 'bedroom', 'veranda', 'robata', 'shrine'):
        ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
        if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.clock.install(time=when)
        await pg.goto(URL); await pg.clock.run_for(2000)
        check(await pg.evaluate(ENTER, sc) == sc, f'{style}{tag} 进入 {sc}')
        await pg.clock.run_for(1500)
        info = await pg.evaluate('''(k)=>({kind:garden().weather.kind,scene:document.querySelector('main > svg').dataset.scene,
          clip:document.getElementById(k).getAttribute('clip-path'),
          op:+document.getElementById(k).getAttribute('opacity')})''', kind)
        check(info['kind'] == kind and info['scene'] == sc and info['op'] > 0, f'{style}{tag} {sc} 天气 {info}')
        on, d, sx, sy = await isolated(pg, kind)
        total = count(d, sx, sy, (3, 3, 797, 447))   # 去掉舞台的描边
        if OUT:
            os.makedirs(OUT, exist_ok=True)
            open(os.path.join(OUT, f'ame-{"d" if dango else "e"}-{sc}-{kind}.png'), 'wb').write(on)
        if sc in ('study', 'bedroom'):
            check(total == 0, f'{style}{tag} {sc}：关着的障子上不落雨雪（差异像素 {total}）')
        elif sc == 'veranda':
            floor = count(d, sx, sy, (20, 330, 450, 420))   # 屋檐下地板
            wall = count(d, sx, sy, (0, 70, 185, 300))      # 左边障子墙
            yard = count(d, sx, sy, (600, 60, 800, 420))    # 檐外庭院
            check(floor == 0 and wall == 0, f'{style}{tag} 廊下：地板 {floor}、障子墙 {wall} 无雨雪')
            check(yard > 30, f'{style}{tag} 廊下：檐外庭院照常下（{yard}）')
            sudare = count(d, sx, sy, (199, 57, 425, 118))  # 放下的右簾
            check(sudare == 0, f'{style}{tag} 廊下：右边放下的簾上无雨雪（{sudare}）')
            hashira = count(d, sx, sy, (432, 50, 448, 310))  # 檐柱（art x 431.5–448.5）
            check(hashira == 0, f'{style}{tag} 廊下：檐柱上无雨雪，雨雪落在柱后（{hashira}）')
        else:
            inside = count(d, sx, sy, (58, 60, 252, 214))   # 窗矩形外扩 2，容抗锯齿
            check(total > 0 and total == inside, f'{style}{tag} {sc}：只在窗内（{inside}/{total}）')
            hem = 143 if sc == 'robata' else 92
            sudare = count(d, sx, sy, (58, 58, 252, hem - 2))
            check(sudare == 0, f'{style}{tag} {sc}：簾（到 y{hem}）上无雨雪（{sudare}）')
            # 窗木：炉端是竪子（x 72–79、93–100 …），小佛堂是格子（竖木 96–101 …，横木 y98–103、136–141、174–179）
            if sc == 'robata':
                bars = [(x + 1.5, hem + 2, x + 5.5, 210) for x in (72, 93, 114, 135, 156, 177, 198, 219)]
            else:
                bars = [(x + 1.5, hem + 2, x + 3.5, 210) for x in (96, 134, 172, 210)] + \
                       [(65, y + 1.5, 245, y + 3.5) for y in (98, 136, 174)]
            wood = sum(count(d, sx, sy, bx) for bx in bars)
            check(wood == 0, f'{style}{tag} {sc}：窗木上无雨雪，只在缝里（{wood}）')
        check(not errs, f'{style}{tag} {sc} 无页面报错 ' + ';'.join(errs[:2]))
        await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            await run(b, dango, '雨', '2027-01-21T13:00:00+09:00', 'rain')
            await run(b, dango, '雪', '2027-02-01T13:00:00+09:00', 'snow')
        await b.close()
    print('ame-yuki-mado', 'OK' if not fails else f'{fails} NG')
    sys.exit(1 if fails else 0)
asyncio.run(main())

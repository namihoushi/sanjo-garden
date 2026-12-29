# 运行：python3 tests/kumori-shoji.py [输出目录]   （需要 playwright 和 chromium）
# 曇り・雨の障子（Claude，2026-12-27）：书斋、寝所近景画的是关着的纸障子，#423 起那里不画雨雪；
# 但阴天、雨天、雪天的白天，画面和晴天太阳刚离开障子时一模一样。现在 map-light.js 在这两个近景里：
#   障子纸上叠一层冷灰（.cs-kumori-paper，乘），整个房间在人物之下压暗一点（#closeKumori，乘，放在 #tada 之前，
#   所以家具、挂轴、书斋的障子板一起变暗，不留亮块）。雨 1、阴 .6、雪 .5，随天色淡入，夜里为 0，晴天为 0。
# 在真实 Chromium 里检查（冬日 10:30 与 22:00，两种画风）：
#   1. 雨 > 阴 > 0、雪 > 0，晴天和夜里为 0；廊下近景为 0；
#   2. #closeKumori 紧挨在 #tada 之前；
#   3. 障子纸区域的亮度：雨天比把这两层隐藏后的同一画面低（至少 8%），阴天低得少一些，晴天不变；
#   4. 雨天书斋柜子的背板（stageFurniture，画在 closeSun 之上）和墙变暗的比例一样（不留亮块）；
#   5. 无页面报错；
#   6. 雨天清晨房间只变亮、傍晚只变暗（灰幕 4°→−2° 淡出交给夜色；旧的 10°→−2° 淡出让日落前的房间先亮起来）；
#   7. 廊下近景的灰幕（kumori）同样：雨天、阴天的清晨只变亮、傍晚只变暗。
#   8. 夏至阴天廊下的日轮只透出淡淡一轮（2026-12-28 #435）。
#   9. 炉端、小佛堂连子窗里的山：雨天、阴天白天压同样的灰（2026-12-28），晴天、夜里不动。
#  10. 溪边、松径近景的地面、松和水：雨天、阴天白天压同样的灰（2026-12-28），晴天、夜里不动，远山和金霞不动。
#  11. 炉端、小佛堂的房间：阴雨雪天同样压暗（#closeKumori，无纸层，2026-12-29），晴天、夜里不动，离开后归零。
#  12. 曇り・雪の日の炉火（2026-12-29）：有人看火时，阴雨雪天白天炉火的火影（#closeFirePool）按 roKurasa 透出一点
#      （雨 > 阴 > 雪 > 0，晴天 0）；炉膛亮度和晴天中午差不多（不更亮），周围地板更暗；雨天傍晚火影只升不降（不先暗后亮）。
# 负对照：旧 main（没有这两层）1、2、3 不通过。
# 只读：全新的浏览器上下文，不写存档。给了输出目录就存雨天截图。
import asyncio, functools, http.server, os, re, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
FIND = re.search(r"FIND = '''(.*?)'''", open(os.path.join(ROOT, 'tests', 'light-review.py'), encoding='utf8').read(), re.S).group(1)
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

WIN = {'study': (50, 25, 310, 255), 'bedroom': (55, 33, 276, 243)}  # map-light.js WIN, stage units
SET = '''(ms) => { garden = () => Env.at(ms); paint();
  const k = document.getElementById('closeKumori'), p = document.querySelector('#closeSun .cs-kumori-paper'), cs = document.getElementById('closeSun');
  const nx = k && k.nextElementSibling;
  return { scene: document.querySelector('main > svg').dataset.scene, weather: Env.at(ms).weather.kind,
    room: k ? +k.getAttribute('opacity') : -1, paper: p && p.style.display !== 'none' ? +p.getAttribute('opacity') * +cs.getAttribute('opacity') : -1,
    beforeTada: !!nx && nx.id === 'tada' } }'''
HIDE = '''(on) => { for (const id of ['closeKumori']) { const e = document.getElementById(id); if (e) e.style.display = on ? 'none' : ''; }
  const p = document.querySelector('#closeSun .cs-kumori-paper'); if (p) p.style.visibility = on ? 'hidden' : ''; }'''

async def luma(pg, box, sx=860 / 800):
    shot = await pg.locator('main > svg').screenshot()
    from io import BytesIO
    from PIL import Image
    im = Image.open(BytesIO(shot)).convert('L')
    x0, y0, x1, y1 = [round(v * sx) for v in box]
    px = list(im.crop((x0 + 6, y0 + 6, x1 - 6, y1 - 6)).tobytes())
    return sum(px) / len(px), Image.open(BytesIO(shot)).convert('RGB')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            style = '团子' if dango else '绘卷'
            ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
            await ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(URL); await pg.wait_for_timeout(1500)
            await pg.evaluate("()=>{ if (window.SanjoMountain && SanjoMountain.indoor()) document.querySelector('.mountain-return button')?.click(); }")
            await pg.wait_for_timeout(300)
            if dango: await pg.evaluate("document.querySelector('.mountain-zoom button').click()")
            await pg.add_style_tag(content='*{transition:none!important;animation:none!important}')
            entered = await pg.evaluate('''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');if(!r)return false;
              r.dispatchEvent(new MouseEvent('click',{bubbles:true}));const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);
              if(!b)return false;b.click();return document.body.classList.contains('mountain-indoor')})()''')
            check(entered, f'{style}：进入近景')
            days = {k: await pg.evaluate(FIND, ['2027-01-05', k, 0]) for k in ('clear', 'cloudy', 'rain', 'snow')}
            for room, name in (('study', '书斋'), ('bedroom', '寝所')):
                await pg.evaluate(f'SanjoPresentation.openScene("{room}")')
                r = {k: await pg.evaluate(SET, d + 10.5 * 3600e3) for k, d in days.items()}
                check(all(v['scene'] == room and v['weather'] == k for k, v in r.items()), f'{style} {name}：四种天气都在{name}近景')
                check(r['rain']['room'] > r['cloudy']['room'] > 0 and r['snow']['room'] > 0 and r['clear']['room'] == 0 and
                      r['rain']['paper'] > r['cloudy']['paper'] > 0 and r['clear']['paper'] == 0,
                      f'{style} {name} 10:30：房间 雨{r["rain"]["room"]} 阴{r["cloudy"]["room"]} 雪{r["snow"]["room"]} 晴{r["clear"]["room"]}；'
                      f'障子 雨{r["rain"]["paper"]} 阴{r["cloudy"]["paper"]} 晴{r["clear"]["paper"]}')
                check(r['rain']['beforeTada'], f'{style} {name}：#closeKumori 紧挨在 #tada 之前（家具、挂轴之上，人物之下）')
                n = await pg.evaluate(SET, days['rain'] + 22 * 3600e3)
                check(n['room'] == 0 and n['paper'] <= 0, f'{style} {name} 雨夜 22:00：不加（{n["room"]}/{n["paper"]}）')
                drop = {}
                for k in ('rain', 'cloudy', 'clear'):
                    await pg.evaluate(SET, days[k] + 10.5 * 3600e3)
                    on, img = await luma(pg, WIN[room])
                    await pg.evaluate(HIDE, True); off, off_img = await luma(pg, WIN[room]); await pg.evaluate(HIDE, False)
                    drop[k] = 1 - on / off
                    if k == 'rain':
                        rain_img, rain_off = img, off_img
                        if OUT:
                            os.makedirs(OUT, exist_ok=True); img.save(os.path.join(OUT, f'kumori-shoji-{room}-{"dango" if dango else "emaki"}.png'))
                check(drop['rain'] >= .08 and drop['rain'] > drop['cloudy'] > .03 and abs(drop['clear']) < .005,
                      f'{style} {name}：障子纸变暗 雨 {drop["rain"]:.3f} 阴 {drop["cloudy"]:.3f} 晴 {drop["clear"]:.3f}')
                # 6. 雨天的傍晚房间只会越来越暗、清晨只会越来越亮（每 15 分钟一步，允许 1.0 的亮度起伏）：
                #    灰幕在太阳 4° 以上保持全量，4°→−2° 淡出交给夜色；旧的 10°→−2° 淡出比天光退得快，日落前房间反而变亮。
                for part, mins, sign in (('清晨', range(6 * 60 + 15, 9 * 60 + 1, 15), 1), ('傍晚', range(15 * 60 + 30, 18 * 60 + 1, 15), -1)):
                    seq = []
                    for m in mins:
                        ms = days['rain'] + m * 60e3
                        await pg.evaluate(SET, ms); await pg.wait_for_timeout(60); await pg.evaluate(SET, ms)
                        seq.append((await luma(pg, (0, 0, 800, 450)))[0])
                    worst = max(-sign * (a - b) for a, b in zip(seq[1:], seq))
                    check(worst <= 1.0, f'{style} {name} 雨天{part}：房间亮度单调（逆向最大 {worst:.1f}；{seq[0]:.0f}→{max(seq) if sign < 0 else min(seq):.0f}→{seq[-1]:.0f}）')
                if room == 'study':  # the shelf's backing panel (stageFurniture, drawn over closeSun) dims as much as the bare wall
                    k = [sum(rain_img.getpixel(pt)) / sum(rain_off.getpixel(pt)) for pt in ((700, 100), (450, 105))]
                    check(k[0] < .95 and abs(k[0] - k[1]) < .02, f'{style} 书斋雨天：柜子背板和墙一起变暗，不留亮块（{k[0]:.3f} / {k[1]:.3f}）')
            await pg.evaluate('SanjoPresentation.openScene("veranda")')
            v = await pg.evaluate(SET, days['rain'] + 10.5 * 3600e3)
            check(v['scene'] == 'veranda' and v['room'] <= 0, f'{style} 廊下雨天：不加房间的暗（{v["room"]}）')
            # 7. 廊下的灰幕（kumori）也一样：雨天、阴天的傍晚只变暗、清晨只变亮（旧的 10°→−2° 淡出：日落前先亮约 1.6）
            for k in ('rain', 'cloudy'):
                for part, mins, sign in (('清晨', range(6 * 60 + 30, 9 * 60 + 1, 15), 1), ('傍晚', range(15 * 60 + 15, 18 * 60 + 1, 15), -1)):
                    seq = []
                    for m in mins:
                        ms = days[k] + m * 60e3
                        await pg.evaluate(SET, ms); await pg.wait_for_timeout(60); await pg.evaluate(SET, ms)
                        seq.append((await luma(pg, (0, 0, 800, 450)))[0])
                    worst = max(-sign * (a - b) for a, b in zip(seq[1:], seq))
                    check(worst <= .6, f'{style} 廊下{"雨天" if k == "rain" else "阴天"}{part}：亮度单调（逆向最大 {worst:.1f}；{seq[0]:.0f}→{max(seq) if sign < 0 else min(seq):.0f}→{seq[-1]:.0f}）')
            # 8. 夏至前后阴天的廊下：日轮只透出淡淡一轮（.35，和山居图一致），傍晚不会因为太阳落进画面而变亮
            #    （原来阴天 #sun 不透明度 1，17 点后整轮奶油色太阳出现在右上角，院子那块亮了约 8）
            summer = {k: await pg.evaluate(FIND, ['2027-06-15', k, 0]) for k in ('clear', 'cloudy')}
            SUNOP = '''(ms) => { garden = () => Env.at(ms); paint(); const s = document.querySelector('main > svg #sun');
              return +(s.getAttribute('opacity') ?? 1); }'''
            op = {k: await pg.evaluate(SUNOP, d + 17.5 * 3600e3) for k, d in summer.items()}
            check(op['clear'] == 1 and 0 < op['cloudy'] <= .4, f'{style} 夏日 17:30 廊下日轮：晴 {op["clear"]} 阴 {op["cloudy"]}')
            seq = []
            for m in range(15 * 60, 18 * 60 + 1, 15):
                ms = summer['cloudy'] + m * 60e3
                await pg.evaluate(SET, ms); await pg.wait_for_timeout(60); await pg.evaluate(SET, ms)
                seq.append((await luma(pg, (600, 0, 800, 150)))[0])
            rise = max(seq) - seq[0]
            check(rise <= 4.0, f'{style} 夏日阴天 15:00→18:00 廊下右上（日轮所在）：不明显变亮（最多 +{rise:.1f}）')
            # 9. 炉端、小佛堂的连子窗：雨天、阴天白天，格子之间的山（.cf-kumori / .cs-kumori）和廊下院子一样压一层灰
            #    （.4 × kumori().dull：雨 .4、阴 .24），晴天、夜里为 0；窗里山的亮度比把这层隐藏后的同一画面低，雨比阴多
            MADO = '''(([ms, sel]) => { garden = () => Env.at(ms); paint(); const e = document.querySelector(sel);
              return { scene: document.querySelector('main > svg').dataset.scene, op: e ? +e.getAttribute('opacity') : -1 } })'''
            for room, name, sel in (('robata', '炉端', '#closeFire .cf-kumori'), ('shrine', '小佛堂', '#closeShrine .cs-kumori')):
                await pg.evaluate(f'SanjoPresentation.openScene("{room}")')
                op = {k: await pg.evaluate(MADO, [days[k] + 10.5 * 3600e3, sel]) for k in ('rain', 'cloudy', 'clear')}
                night = await pg.evaluate(MADO, [days['rain'] + 22 * 3600e3, sel])
                check(all(v['scene'] == room for v in op.values()) and op['rain']['op'] == .4 and op['cloudy']['op'] == .24 and
                      op['clear']['op'] == 0 and night['op'] == 0,
                      f'{style} {name}窗景：雨 {op["rain"]["op"]} 阴 {op["cloudy"]["op"]} 晴 {op["clear"]["op"]} 雨夜 {night["op"]}')
                drop = {}
                for k in ('rain', 'cloudy', 'clear'):
                    await pg.evaluate(MADO, [days[k] + 10.5 * 3600e3, sel])
                    on, img = await luma(pg, (66, 172, 238, 208))
                    await pg.evaluate(f"document.querySelector('{sel}').style.visibility='hidden'")
                    off, _ = await luma(pg, (66, 172, 238, 208))
                    await pg.evaluate(f"document.querySelector('{sel}').style.visibility=''")
                    drop[k] = 1 - on / off
                    if k == 'rain' and OUT:
                        os.makedirs(OUT, exist_ok=True); img.save(os.path.join(OUT, f'kumori-mado-{room}-{"dango" if dango else "emaki"}.png'))
                check(drop['rain'] > drop['cloudy'] > .02 and abs(drop['clear']) < .003,
                      f'{style} {name}窗里的山变暗 雨 {drop["rain"]:.3f} 阴 {drop["cloudy"]:.3f} 晴 {drop["clear"]:.3f}')
            # 10. 溪边、松径：地面、松、水（.cs-dull-<room>，mask csKumoriNiwa-<room>）雨 .4、阴 .24，晴天、夜里 0；
            #     下半幅（地面）变暗，雨比阴多；上方远山和金霞（x 300–460, y 0–90，避开前景松冠）不动
            NIWA = '''(([ms, room]) => { garden = () => Env.at(ms); paint(); const cs = document.getElementById('closeSun'), e = cs && cs.querySelector('.cs-dull-' + room);
              return { scene: document.querySelector('main > svg').dataset.scene, op: e && e.style.display !== 'none' ? +e.getAttribute('opacity') * +cs.getAttribute('opacity') : -1,
                mask: e && e.getAttribute('mask') } })'''
            GROUND = {'stream': (20, 250, 330, 340), 'pines': (0, 330, 800, 430)}  # 溪边左岸草地；松径前面的路和草地
            for room, name in (('stream', '溪边'), ('pines', '松径')):
                await pg.evaluate(f'SanjoPresentation.openScene("{room}")')
                op = {k: await pg.evaluate(NIWA, [days[k] + 10.5 * 3600e3, room]) for k in ('rain', 'cloudy', 'clear')}
                night = await pg.evaluate(NIWA, [days['rain'] + 22 * 3600e3, room])
                check(all(v['scene'] == room for v in op.values()) and op['rain']['op'] == .4 and op['cloudy']['op'] == .24 and
                      op['clear']['op'] == 0 and night['op'] == 0 and op['rain']['mask'] == f'url(#csKumoriNiwa-{room})',
                      f'{style} {name}：雨 {op["rain"]["op"]} 阴 {op["cloudy"]["op"]} 晴 {op["clear"]["op"]} 雨夜 {night["op"]}')
                drop, top = {}, {}
                await pg.add_style_tag(content='#rain,#snow{visibility:hidden!important}')  # 雨丝每帧不同，量亮度时先藏起
                for k in ('rain', 'cloudy', 'clear'):
                    await pg.evaluate(NIWA, [days[k] + 10.5 * 3600e3, room]); await pg.wait_for_timeout(400)  # 换景后画面要稳定一下
                    on, img = await luma(pg, GROUND[room]); ton, _ = await luma(pg, (300, 0, 460, 90))
                    await pg.evaluate(f"document.querySelector('#closeSun .cs-dull-{room}').style.visibility='hidden'"); await pg.wait_for_timeout(100)
                    off, _ = await luma(pg, GROUND[room]); toff, _ = await luma(pg, (300, 0, 460, 90))
                    await pg.evaluate(f"document.querySelector('#closeSun .cs-dull-{room}').style.visibility=''")
                    drop[k] = 1 - on / off; top[k] = 1 - ton / toff
                    if k == 'rain' and OUT:
                        os.makedirs(OUT, exist_ok=True); img.save(os.path.join(OUT, f'kumori-niwa-{room}-{"dango" if dango else "emaki"}.png'))
                check(drop['rain'] > drop['cloudy'] > .03 and abs(drop['clear']) < .003 and max(abs(v) for v in top.values()) < .003,
                      f'{style} {name}地面变暗 雨 {drop["rain"]:.3f} 阴 {drop["cloudy"]:.3f} 晴 {drop["clear"]:.3f}；远山 {max(abs(v) for v in top.values()):.3f}')
            # 11. 炉端、小佛堂的房间（2026-12-29）：连子窗不是纸障子，以前阴雨雪天室内和晴天一样亮。现在同样压 #closeKumori
            #     （.2 × kumoriShoji：雨 .2、阴 .12、雪 .1），晴天、夜里 0，没有纸层；紧挨 #tada 之前；地板变暗，雨比阴多；
            #     离开后（溪边）回到 0。
            for room, name in (('robata', '炉端'), ('shrine', '小佛堂')):
                await pg.evaluate(f'SanjoPresentation.openScene("{room}")')
                r = {k: await pg.evaluate(SET, d + 10.5 * 3600e3) for k, d in days.items()}
                night = await pg.evaluate(SET, days['rain'] + 22 * 3600e3)
                check(all(v['scene'] == room for v in r.values()) and r['rain']['room'] == .2 and r['cloudy']['room'] == .12 and
                      r['snow']['room'] == .1 and r['clear']['room'] == 0 and night['room'] == 0 and
                      all(v['paper'] <= 0 for v in r.values()) and r['rain']['beforeTada'],
                      f'{style} {name}房间：雨 {r["rain"]["room"]} 阴 {r["cloudy"]["room"]} 雪 {r["snow"]["room"]} 晴 {r["clear"]["room"]} 雨夜 {night["room"]}；无纸层')
                drop = {}
                for k in ('rain', 'cloudy', 'clear'):
                    await pg.evaluate(SET, days[k] + 10.5 * 3600e3); await pg.wait_for_timeout(300)
                    on, img = await luma(pg, (330, 330, 700, 420))
                    await pg.evaluate(HIDE, True); await pg.wait_for_timeout(100)
                    off, _ = await luma(pg, (330, 330, 700, 420))
                    await pg.evaluate(HIDE, False)
                    drop[k] = 1 - on / off
                    if k == 'rain' and OUT:
                        os.makedirs(OUT, exist_ok=True); img.save(os.path.join(OUT, f'kumori-room-{room}-{"dango" if dango else "emaki"}.png'))
                check(drop['rain'] > drop['cloudy'] > .03 and abs(drop['clear']) < .003,
                      f'{style} {name}地板变暗 雨 {drop["rain"]:.3f} 阴 {drop["cloudy"]:.3f} 晴 {drop["clear"]:.3f}')
            # 12. 曇り・雪の日の炉火
            await pg.evaluate('SanjoPresentation.openScene("robata")')
            await pg.evaluate('''()=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);
              for(const w of ['尊氏','直义'])h.actors[w]={id:'hearth',scene:'robata',status:'active',since:now,until:now+99,intent:'rest'};paint();}''')
            POOL = '''(ms) => { garden = () => Env.at(ms); paint(); const e = document.getElementById('closeFirePool'), f = document.querySelector('#closeFire .cf-flame');
              return { pool: e ? +e.getAttribute('opacity') : -1, flame: !!f && f.style.display !== 'none' } }'''
            fp = {k: await pg.evaluate(POOL, d + 10.5 * 3600e3) for k, d in days.items()}
            check(all(v['flame'] for v in fp.values()) and fp['rain']['pool'] > fp['cloudy']['pool'] > fp['snow']['pool'] > 0 and fp['clear']['pool'] == 0,
                  f'{style} 炉火白天火影：雨 {fp["rain"]["pool"]} 阴 {fp["cloudy"]["pool"]} 雪 {fp["snow"]["pool"]} 晴 {fp["clear"]["pool"]}')
            pit, flo = {}, {}
            await pg.add_style_tag(content='#rain,#snow{visibility:hidden!important}')
            for k in ('clear', 'rain', 'snow'):
                await pg.evaluate(POOL, days[k] + 10.5 * 3600e3); await pg.wait_for_timeout(300)
                pit[k], img = await luma(pg, (330, 330, 470, 375)); flo[k], _ = await luma(pg, (560, 380, 700, 430))
                if k == 'rain' and OUT:
                    os.makedirs(OUT, exist_ok=True); img.save(os.path.join(OUT, f'kumori-rohi-{"dango" if dango else "emaki"}.png'))
            check(all(abs(pit[k] - pit['clear']) < 6 and flo[k] < flo['clear'] - 3 for k in ('rain', 'snow')),
                  f'{style} 炉膛 晴 {pit["clear"]:.0f} 雨 {pit["rain"]:.0f} 雪 {pit["snow"]:.0f}；地板 晴 {flo["clear"]:.0f} 雨 {flo["rain"]:.0f} 雪 {flo["snow"]:.0f}')
            seq = [(await pg.evaluate(POOL, days['rain'] + m * 60e3)) for m in range(15 * 60, 18 * 60 + 31, 10)]
            # 傍晚 dusk 时段这里的人可能离开炉边（山居图的 cast 只在白天按 actor 走），火只剩埋み火：分开看，各自只升不降
            dips = [(a, b) for (a, b) in zip(seq, seq[1:]) if a['flame'] == b['flame'] and b['pool'] < a['pool'] - .005]
            check(len(seq) > 10 and not dips, f'{style} 雨天 15:00→18:30 火影只升不降（同一火况内）{dips[:2]}')
            await pg.evaluate('SanjoPresentation.openScene("stream")')
            away = await pg.evaluate(SET, days['rain'] + 10.5 * 3600e3)
            check(away['scene'] == 'stream' and away['room'] == 0, f'{style} 离开小佛堂到溪边：房间灰幕 {away["room"]}')
            check(not errs, f'{style}：无页面报错 {errs}')
            await ctx.close()
    print('全部通过' if not fails else f'{fails} 项不通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

# 运行：python3 tests/kakei-fuyu.py [输出目录]   （需要 playwright 和 chromium）
# 懸樋の光・懸樋の冬（Claude，2026-12-31）：懸樋近景加入户外近景的光影（YAMA_ART.kakei），再加它自己的冬天和夜：
#   1. 严寒晴朝：水鉢结薄氷（koori），有的早晨竹樋口上挂冰柱（tsurara）；正午化开；地面有霜（cs-shimo-kakei）；
#   2. 晴夜月高：水鉢里映着月亮（closeSuigetsu，suigetsu），地面有月白（closeMoonPool 用 csTsukiNiwa-kakei）；
#   3. 雪天、雪后晴朝地面积雪（cs-yuki-kakei），小佛堂的檐上也积雪（cs-yane-kakei，2027-01-01），雪后晴天近午檐下滴水（cs-noki-kakei，軒の雫），雪夜有雪光；雨天水鉢上有雨的水轮（cs-mizuwa-kakei）；
#   4. 冬至黄昏远山染暮色（cs-tooyama-kakei），15:45 地面入り日色（cs-akane-kakei）；
#   6. 水鉢の花びら・木の葉（2027-01-01，room-scroll.js konoha）：春天水鉢上漂着山桜花瓣，晚秋漂着红叶、竹樋和水鉢脚下积着落叶，
#      入冬变成朽叶色、一直留到二月底；地上的落叶被积雪盖住（map-light.js 把 [data-konoha-ground] 调淡）。初夏没有。
#   5. 朝の湯気（2027-01-01）：严寒晴朝泉水比空气暖，水鉢和落水上升起薄薄的水汽（cs-yuge-kakei），结薄氷时主要留在滴水口；太阳升高就散，雪天、夏天没有。
# 日期在页面里按条件找（天气或历法算法改了也不会贴错）。给了输出目录就存截图并拼一张 kakei-fuyu.jpg。不写存档。
import asyncio, base64, functools, http.server, os, sys, threading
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

# 找一个满足条件的时刻（JST 小时 h），从 from 起最多 400 天
FIND = '''([from, kind, h]) => {
  const L = SanjoMapLight, J = (k, hh) => Date.parse(k + 'T00:00:00+09:00') + hh * 3600e3;
  const prevOf = t => Env._internal.weather(Date.parse(Env.at(t).date + 'T12:00:00+09:00') - 864e5).kind;
  let t = Date.parse(from + 'T12:00:00+09:00');
  for (let i = 0; i < 400; i++, t += 864e5) {
    const k = Env.at(t).date, ms = J(k, h), g = Env.at(ms), p = prevOf(ms), dark = Math.max(0, Math.min(1, (-g.sun.alt - 2) / 8));
    const ok = kind === 'tsurara' ? L.tsurara(g, p) > .8
      : kind === 'koori' ? L.koori(g, p) > .8 && !L.tsurara(g, p)
      : kind === 'yuge' ? L.yuge(g, p) > .15 && !L.koori(g, p)
      : kind === 'tsuki' ? L.suigetsu(g, p, dark).op > .6
      : kind === 'snow' ? g.weather.kind === 'snow'
      : kind === 'yukiake' ? g.weather.kind === 'clear' && p === 'snow'
      : kind === 'rain' ? g.weather.kind === 'rain'
      : kind === 'clear' ? g.weather.kind === 'clear' : false;
    if (ok) return ms;
  }
  return null;
}'''
STATE = '''(ms) => { garden = () => Env.at(ms); paint(); const st = document.querySelector('main > svg'), cs = document.getElementById('closeSun'), g = garden();
  const op = s => { const e = cs.querySelector(s); return e ? +(+e.getAttribute('opacity') * +cs.getAttribute('opacity') * (e.style.display === 'none' ? 0 : 1)).toFixed(3) : -1; };
  const top = id => +(document.getElementById(id)?.getAttribute('opacity') || 0);
  return { date: g.date, hm: String(Math.floor(g.minutes / 60)).padStart(2, '0') + ':' + String(g.minutes % 60).padStart(2, '0'), weather: g.weather.kind,
    scene: st.dataset.scene, sunAlt: +g.sun.alt.toFixed(1), moonAlt: +g.moon.alt.toFixed(1),
    koori: op('.cs-koori-kakei'), tsurara: op('.cs-tsurara-kakei'), shimo: op('.cs-shimo-kakei'), yuki: op('.cs-yuki-kakei'), yane: op('.cs-yane-kakei'), noki: op('.cs-noki-kakei'), yuge: op('.cs-yuge-kakei'), yugeBasin: +(cs.querySelector('.cs-yuge-basin')?.getAttribute('opacity') ?? -1),
    mizuwa: op('.cs-mizuwa-kakei'), tooyama: op('.cs-tooyama-kakei'), akane: op('.cs-akane-kakei'), dull: op('.cs-dull-kakei'),
    suigetsu: top('closeSuigetsu'), tsukiWash: top('closeMoonPool'), moonMask: document.getElementById('closeMoonPool')?.getAttribute('mask'),
    yglow: top('closeYukiPool'), yglowMask: document.getElementById('closeYukiPool')?.getAttribute('mask'),
    streamLayers: [...cs.querySelectorAll('.cs-stream')].filter(e => e.style.display !== 'none').length,
    konoha: document.querySelector('#roomPrint [data-konoha]')?.dataset.konoha || '', kGround: +(document.querySelector('#roomPrint [data-konoha-ground]')?.getAttribute('opacity') ?? -1),
    kFloat: document.querySelectorAll('#roomPrint [data-konoha-float] .rs-uki').length }; }'''

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached'); await pg.wait_for_timeout(800)
        await pg.evaluate('''()=>{[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label')==='懸樋').dispatchEvent(new MouseEvent('click',{bubbles:true}));
          [...document.querySelectorAll('.mountain-context button')].find(b=>/近看/.test(b.textContent)).click();}''')
        await pg.wait_for_timeout(1200)
        check(await pg.evaluate('SanjoMountain.indoor()') == 'kakei', '从山居图走进懸樋近景')
        shots = []
        async def at(label, kind, frm, h):
            ms = await pg.evaluate(FIND, [frm, kind, h])
            check(ms is not None, f'找到{label}')
            if ms is None: return None
            r = await pg.evaluate(STATE, ms); await pg.wait_for_timeout(2300)   # 月白・水中月の 2 秒の transition
            print(f'  {label}: {r}')
            if OUT:
                os.makedirs(OUT, exist_ok=True); path = os.path.join(OUT, f'kakei-{kind}-{h}.png')
                await pg.locator('main > svg').screenshot(path=path)
                shots.append((f'{label} {r["date"]} {r["hm"]}', 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()))
            return r, ms

        x = await at('冰柱的严寒晴朝 07:00', 'tsurara', '2026-12-01', 7)
        if x:
            r, ms = x
            check(r['scene'] == 'kakei' and r['koori'] > .7 and r['tsurara'] > .7, f'水鉢结薄氷、竹樋口挂冰柱（{r["koori"]}，{r["tsurara"]}）')
            check(r['shimo'] > .5 and r['streamLayers'] == 0, f'地面有霜，溪边的层不出现（{r["shimo"]}）')
            check(r['yuge'] > .7 and r['yugeBasin'] < .5, f'朝の湯気：水鉢上升起水汽，结薄氷时水鉢那两缕淡、滴水口的浓（{r["yuge"]}，水鉢 {r["yugeBasin"]}）')
            anim = await pg.evaluate('''() => [...document.querySelectorAll('#closeSun .cs-yuge-wisp')].map(e => getComputedStyle(e).animationName)''')
            check(len(anim) == 8 and all(a == 'csYuge' for a in anim), f'八缕水汽在动（{len(anim)}）')
            n = await pg.evaluate(STATE, ms + 5.5 * 3600e3)
            check(n['koori'] == 0 and n['tsurara'] == 0 and n['shimo'] == 0 and n['yuge'] == 0, f'12:30 冰和霜都化了，水汽也散了（{n["koori"]}，{n["tsurara"]}，{n["shimo"]}，{n["yuge"]}）')
            m = await pg.evaluate(STATE, ms + 3 * 3600e3)
            check(0 < m['koori'] < r['koori'] and m['shimo'] < r['shimo'], f'10:00 冰化了一部分（{m["koori"]}），比霜留得久（霜 {m["shimo"]}）')
        x = await at('只结冰的晴朝 07:30', 'koori', '2026-12-01', 7.5)
        if x: check(x[0]['koori'] > .8 and x[0]['tsurara'] == 0, f'这天只有薄氷没有冰柱（{x[0]["koori"]}，{x[0]["tsurara"]}）')
        x = await at('初冬晴朝 07:00（还不结冰）', 'yuge', '2026-11-15', 7)
        if x: check(x[0]['yuge'] > .15 and x[0]['koori'] == 0 and x[0]['yugeBasin'] == 1, f'还不结冰的冷晴朝：水汽淡淡的，水鉢整面都有（{x[0]["yuge"]}，水鉢 {x[0]["yugeBasin"]}）')
        for h in (19, 21, 23):
            x = await at(f'晴夜月高 {h}:00', 'tsuki', '2027-01-10', h)
            if x:
                r = x[0]
                check(r['suigetsu'] > .6 and r['tsukiWash'] > .1 and r['moonMask'] == 'url(#csTsukiNiwa-kakei)', f'水鉢映月、地面月白（{r["suigetsu"]}，{r["tsukiWash"]}，{r["moonMask"]}）')
                break
        x = await at('雪天 14:00', 'snow', '2027-01-01', 14)
        if x: check(x[0]['yuki'] > .3 and x[0]['mizuwa'] == 0 and x[0]['noki'] == 0, f'雪天地面积雪，没有雨的水轮，正下雪时檐不滴水（{x[0]["yuki"]}）')
        if x: check(x[0]['yane'] > .5, f'雪天小佛堂的檐上也积雪（{x[0]["yane"]}）')
        if x: check(x[0]['yuge'] == 0, f'雪天没有朝の湯気（{x[0]["yuge"]}）')
        x = await at('雪夜 21:00', 'snow', '2027-01-01', 21)
        if x: check(x[0]['yuki'] > .3 and x[0]['yglow'] > .05 and x[0]['yglowMask'] == 'url(#csYukiNiwa-kakei)', f'雪夜积雪上有雪光（{x[0]["yglow"]}）')
        x = await at('雪后晴朝 08:00', 'yukiake', '2027-01-01', 8)
        if x: check(x[0]['yuki'] >= .5, f'雪后晴朝地面白（{x[0]["yuki"]}），雪后晴夜冷，水鉢也结冰（{x[0]["koori"]}）')
        x = await at('雪后晴天 11:30', 'yukiake', '2027-01-01', 11.5)
        if x:
            check(x[0]['yane'] > .3 and x[0]['noki'] > .9, f'雪后晴天近午：檐雪化开，檐下滴水（檐雪 {x[0]["yane"]}，軒の雫 {x[0]["noki"]}）')
            anim = await pg.evaluate('''() => [...document.querySelectorAll('#closeSun .cs-noki-drop')].map(e => getComputedStyle(e).animationName)''')
            check(len(anim) == 3 and all(a.startswith('csNoki') for a in anim), f'三处水滴在动（{anim}）')
        x = await at('雨天 14:00', 'rain', '2027-01-01', 14)
        if x: check(x[0]['mizuwa'] > .3 and x[0]['dull'] > .2 and x[0]['koori'] == 0, f'雨天水鉢上有水轮，地面灰（{x[0]["mizuwa"]}，{x[0]["dull"]}）')
        x = await at('冬至前后晴天 16:40', 'clear', '2026-12-18', 16 + 40 / 60)
        if x: check(x[0]['tooyama'] > .3, f'冬至 16:40 远山染上暮色（{x[0]["tooyama"]}）')
        x = await at('冬至前后晴天 15:45', 'clear', '2026-12-18', 15.75)
        if x: check(x[0]['akane'] > .07, f'冬至 15:45 地面入り日色（{x[0]["akane"]}）')
        x = await at('初夏晴天 12:00', 'clear', '2027-05-10', 12)
        if x: check(all(x[0][k] == 0 for k in ('koori', 'tsurara', 'shimo', 'yuki', 'yane', 'noki', 'mizuwa', 'suigetsu', 'yuge')), '初夏正午：冰、霜、雪、檐雪、軒の雫、水轮、水中月、水汽都没有')
        if x: check(x[0]['konoha'] == '', f'初夏水鉢上没有花瓣和落叶（{x[0]["konoha"]}）')
        x = await at('山桜の頃 晴天 10:00', 'clear', '2027-03-28', 10)
        if x:
            check(x[0]['konoha'] == 'hana' and x[0]['kFloat'] == 8 and x[0]['kGround'] == 1, f'春：水鉢上漂着 8 片花瓣，地上的也看得见（{x[0]["konoha"]}，{x[0]["kFloat"]}，{x[0]["kGround"]}）')
            anim = await pg.evaluate('''() => [...document.querySelectorAll('#roomPrint .rs-uki')].map(e => getComputedStyle(e).animationName)''')
            check(len(anim) == 8 and all(a == 'rsUki' for a in anim), f'漂着的花瓣在轻轻晃（{set(anim)}）')
        x = await at('晩秋 晴天 14:00', 'clear', '2027-11-15', 14)
        if x: check(x[0]['konoha'] == 'momiji' and x[0]['kFloat'] == 5 and x[0]['kGround'] == 1, f'晚秋：红叶漂在水鉢上、积在地上（{x[0]["konoha"]}，{x[0]["kFloat"]}，{x[0]["kGround"]}）')
        x = await at('冬天雪天 14:00', 'snow', '2026-12-06', 14)
        if x and x[0]['konoha']: check(x[0]['konoha'] == 'kuchiba' and x[0]['yuki'] > .3 and x[0]['kGround'] < .3, f'冬天雪天：朽叶被积雪盖住（积雪 {x[0]["yuki"]}，落叶 {x[0]["kGround"]}）')
        elif x: print(f'  -- 雪天落在 {x[0]["date"]}，已过朽叶期，跳过')
        check(not errs, f'无页面报错 {errs[:2]}')
        if OUT and shots:
            sheet = await ctx.new_page(); await sheet.set_viewport_size({'width': 1640, 'height': 800})
            cells = ''.join(f'<figure><img src="{s}"><figcaption>{l}</figcaption></figure>' for l, s in shots)
            await sheet.set_content('<style>body{margin:0;padding:12px;background:#eee9dd;font:13px serif;color:#514b40;display:grid;'
                                    'grid-template-columns:repeat(3,1fr);gap:10px}figure{margin:0}img{width:100%;display:block;border-radius:6px}</style>' + cells)
            await sheet.wait_for_timeout(300)
            await sheet.screenshot(path=os.path.join(OUT, 'kakei-fuyu.jpg'), full_page=True, type='jpeg', quality=75)
            print('对照表：' + os.path.join(OUT, 'kakei-fuyu.jpg'))
        await b.close()
    print('kakei-fuyu:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

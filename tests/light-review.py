# 运行：python3 tests/light-review.py   （需要 playwright 和 chromium）
# 山居图光影回归（Claude）：把 garden() 固定到一组时刻，截下 #mountainView，合成一张对照表
#   tests/light-review/sheet.jpg、廊下近景 tests/light-review/engawa.jpg（含雨の翌日一行）、近景の夜 tests/light-review/yoru.jpg（单张在 tests/light-review/*.png，不入库）
# 同时检查光影层没有被地图改动盖掉：天空条、#mountainLight、日月、灯、雨雪仍在且随时间变化。
# 只读：不写存档（每次都是全新的浏览器上下文，结束即丢弃）。
import asyncio, base64, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'tests', 'light-review')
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

# 在页面里按条件找日期，天气或历法算法改了也不会贴错标签
FIND = '''([from, kind, hour]) => {
  const J = (k, h) => Date.parse(k + 'T00:00:00+09:00') + h * 3600e3;
  let t = Date.parse(from + 'T12:00:00+09:00');
  for (let i = 0; i < 800; i++, t += 864e5) {
    const g = Env.at(t), k = g.date, w = g.weather.kind;
    const ok = kind === 'clear' ? w === 'clear'
      : kind === 'rain' || kind === 'snow' || kind === 'cloudy' ? w === kind
      : kind === 'jukuya' ? w === 'clear' && g.lunar.day === 19
      : kind === 'full' ? w === 'clear' && g.lunar.day === 15
      : kind === 'frost' ? w === 'clear' && Env._internal.weather(t - 864e5).kind === 'clear'
      : kind === 'yukiake' ? w === 'clear' && Env._internal.weather(t - 864e5).kind === 'snow'
      : kind === 'ameake' ? w === 'clear' && Env._internal.weather(t - 864e5).kind === 'rain'
      : kind === 'ameake-kumori' ? w === 'cloudy' && Env._internal.weather(t - 864e5).kind === 'rain'
      : kind === 'new' ? w === 'clear' && Env.at(J(k, hour)).moon.illum < .04 : false;
    if (ok) return J(k, hour);
  }
  return null;
}'''
SET = '''(ms) => {
  garden = () => Env.at(ms);
  paint();
  const m = document.getElementById('mountainView'), q = s => m.querySelector(s), op = n => n ? +(n.getAttribute('opacity') ?? 1) : -1;
  const g = garden(), lampOps = [...m.querySelectorAll('ellipse[fill="url(#mlLamp)"]')].map(op);
  return { date: g.date, hm: String(Math.floor(g.minutes / 60)).padStart(2, '0') + ':' + String(g.minutes % 60).padStart(2, '0'),
    period: g.period, weather: g.weather.kind, sunAlt: g.sun.alt, moonAlt: g.moon.alt, illum: g.moon.illum, lunar: g.lunar.day,
    hasSky: !!m.querySelector('rect[fill="url(#mlSky)"]'), night: op(q('#mountainLight')),
    sky: q('#mlSkyTop')?.getAttribute('stop-color'), sun: op(q('circle[r="24"]:not(.mountain-target)')), sunFill: q('circle[r="24"]:not(.mountain-target)')?.getAttribute('fill'), moon: op(q('#mlMoonLit')?.parentNode), lamp: Math.max(0, ...lampOps),
    irihi: (n => !n || n.style.display === 'none' ? 0 : +n.getAttribute('opacity'))(q('.ml-irihi')), tsuki: op(q('.ml-tsuki')), rain: op(q('rect[fill="url(#mlRain)"]')), snow: op(q('rect[fill="url(#mlSnow)"]')), frost: op(q('.ml-frost')),
    roofs: m.querySelectorAll('.mountain-roof').length, yaneN: m.querySelectorAll('.mountain-roof > .ml-yane').length,
    yane: Math.max(0, ...[...m.querySelectorAll('.ml-yane')].map(n => n.style.display === 'none' ? 0 : +n.getAttribute('fill-opacity'))),
    matsuN: m.querySelectorAll('.ml-matsu > path').length,
    matsu: (n => !n || n.style.display === 'none' ? 0 : +n.getAttribute('opacity'))(q('.ml-matsu')) };
}'''
LUMA = '''async (src) => { const i = new Image(); i.src = src; await i.decode();
  const c = document.createElement('canvas'); c.width = 140; c.height = 86; const x = c.getContext('2d');
  x.drawImage(i, 0, 0, 140, 86); const d = x.getImageData(0, 0, 140, 86).data; let s = 0;
  for (let k = 0; k < d.length; k += 4) s += .299 * d[k] + .587 * d[k + 1] + .114 * d[k + 2];
  return s / (d.length / 4) / 255; }'''

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        ctx = await b.new_context(viewport={'width': 820, 'height': 1000}, service_workers='block')
        await ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        # 真实时刻若是兄弟俩睡着的夜里或清晨，页面一打开会自动进寝所近景；先回到山居全图（测试与运行的时刻无关）
        await pg.evaluate("()=>{ if (window.SanjoMountain && SanjoMountain.indoor()) document.querySelector('.mountain-return button')?.click(); }")
        await pg.wait_for_timeout(300)
        await pg.add_style_tag(content='*{transition:none!important;animation:none!important}')
        day = await pg.evaluate(FIND, ['2026-10-20', 'clear', 0])
        frames = [(f'晴 {h:02d}时', day + h * 3600e3) for h in range(0, 24, 2)]
        for label, kind, start, hour in [('十九夜 22时', 'jukuya', '2026-09-01', 22), ('十五夜 22时', 'full', '2026-09-01', 22),
                                         ('朔前后 22时', 'new', '2026-10-01', 22), ('雨 14时', 'rain', '2026-06-01', 14),
                                         ('雪 14时', 'snow', '2026-01-01', 14)]:
            t = await pg.evaluate(FIND, [start, kind, hour])
            check(t is not None, f'找到{label}的日期');
            if t is not None: frames.append((label, t))
        # 十九夜・月出前 15 分（月白）：晴れた十九夜を Env.fixedEvents で探す
        rise = await pg.evaluate('''() => { const t0 = Date.parse('2026-09-01T00:00:00+09:00');
          const e = Env.fixedEvents(t0, t0 + 800 * 864e5).find(e => e.visible && e.moonrise); return e ? e.moonrise - 15 * 60e3 : null; }''')
        check(rise is not None, '找到晴天十九夜的月出时刻')
        if rise is not None: frames.insert(len(frames) - 4, ('十九夜 月出前', rise))
        # 霜の朝：前一天、当天都晴的一月早晨，07 时有霜，同一天 10 时已化
        fr = await pg.evaluate(FIND, ['2027-01-05', 'frost', 7])
        check(fr is not None, '找到一月里前一天也晴的早晨')
        if fr is not None: frames += [('霜の朝 07时', fr), ('霜の朝 10时', fr + 3 * 3600e3)]
        # 雪明かり：雪后放晴的早晨，地上还是白的（和霜共用一层）
        yk = await pg.evaluate(FIND, ['2027-01-01', 'yukiake', 9])
        check(yk is not None, '找到雪后放晴的日子')
        if yk is not None: frames += [('雪の翌朝 09时', yk), ('雪の翌日 14时', yk + 5 * 3600e3)]
        # 入り日の色：冬至前后晴天 15:40（日高约 8°，日轮已暖），同一天 12 时仍是淡黄
        ir = await pg.evaluate(FIND, ['2026-12-18', 'clear', 15 + 40 / 60])
        check(ir is not None, '找到冬至前后的晴天')
        if ir is not None: frames += [('冬至前后 15:40', ir)]
        # 空のうつろい：同一天 07:30（日高约 6.5°），东天的朝焼け还没完全褪成青
        if ir is not None: frames += [('冬至前后 07:30', ir - (8 + 10 / 60) * 3600e3)]
        shots, info = [], {}
        for i, (label, ms) in enumerate(frames):
            r = await pg.evaluate(SET, ms)
            path = os.path.join(OUT, f'{i:02d}.png')
            await pg.locator('#mountainView').screenshot(path=path)
            src = 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
            r['luma'] = await pg.evaluate(LUMA, src)
            info[label] = r; shots.append((label, r, src))
            print(f'  {label}: {r["date"]} {r["hm"]} {r["period"]} {r["weather"]} 日{r["sunAlt"]:.0f}° 月{r["moonAlt"]:.0f}°/{r["illum"]:.2f} 亮度{r["luma"]:.3f}')

        print('检查')
        noon, mid = info['晴 12时'], info['晴 00时']
        check(all(r['hasSky'] for r in info.values()), '每帧都有顶部天空条（mlSky）')
        check(all(r['night'] >= 0 for r in info.values()), '每帧都有 #mountainLight')
        check(noon['sun'] > .5 and noon['night'] < .05, f'晴天正午：太阳可见、没有夜色（sun {noon["sun"]}, night {noon["night"]}）')
        check(mid['sun'] == 0 and mid['night'] > .3, f'晴夜零时：无太阳、有夜色（night {mid["night"]}）')
        check(noon['luma'] > mid['luma'] + .1, f'正午画面比零时明显亮（{noon["luma"]:.3f} vs {mid["luma"]:.3f}）')
        check(noon['lamp'] < .01, f'正午不点灯（{noon["lamp"]}）')
        j = info.get('十九夜 22时')
        check(j and j['moonAlt'] > 3 and j['moon'] > .5, f'十九夜 22 时月亮在山上可见（{j and j["moon"]}）')
        w = info.get('十九夜 月出前')
        check(w and w['tsuki'] > .3 and w['moon'] == 0, f'十九夜月出前：东边天空泛白（月白 {w and w["tsuki"]}），月亮还看不见')
        check(noon['tsuki'] == 0 and mid['tsuki'] == 0, '平常的正午、零时没有月白')
        n = info.get('朔前后 22时')
        check(n and n['moon'] == 0 and n['tsuki'] == 0, f'朔前后的夜里看不到月亮、也没有月白（{n and n["moon"]}）')
        check(info.get('雨 14时', {}).get('rain', 0) > .3 and info.get('雨 14时', {}).get('sun', 1) == 0, '雨天：有雨、无太阳')
        check(info.get('雪 14时', {}).get('snow', 0) > .3, '雪天：有雪')
        ir = info.get('冬至前后 15:40')
        check(noon['sunFill'] == '#fff1c0', f'正午日轮仍是淡黄（{noon["sunFill"]}）')
        check(ir and ir['sun'] > .5 and int(ir['sunFill'][5:7], 16) < 170, f'冬日 15:40 日低，日轮偏橙（{ir and ir["sunFill"]}，日高 {ir and round(ir["sunAlt"], 1)}°）')
        sr = info.get('冬至前后 07:30')
        check(sr and sr['period'] == 'morning' and sr['sky'] not in ('#c98f74', '#7f9db3'), f'冬至 07:30 已是 morning，天色在朝焼け与青之间（{sr and sr["sky"]}，日高 {sr and round(sr["sunAlt"], 1)}°）')
        # 入り日の照り：冬至 15:40 整张图泛暖，07:30 也有一点（比傍晚淡），正午、夜里、雨天没有
        check(ir and ir['irihi'] > .07, f'冬至 15:40 地面泛起入り日的暖色（{ir and ir["irihi"]}）')
        check(sr and 0 < sr['irihi'] < ir['irihi'], f'冬至 07:30 有一点朝日色，比傍晚淡（{sr and sr["irihi"]}）')
        check(all(info[k]['irihi'] == 0 for k in ('晴 12时', '晴 00时', '晴 10时', '雨 14时', '十五夜 22时')), '正午、上午、夜里、雨天没有入り日色')
        check(noon['sky'] == '#6f93b0' and mid['sky'] == '#1d2a48', f'正午、零时的天色不变（{noon["sky"]} / {mid["sky"]}）')
        f7, f10 = info.get('霜の朝 07时'), info.get('霜の朝 10时')
        check(f7 and f7['frost'] > .5, f'冬天晴朗的早晨地上有霜（{f7 and f7["frost"]}）')
        check(f10 and f10['frost'] == 0, f'太阳升高后霜化了（10 时 {f10 and f10["frost"]}）')
        check(all(r['frost'] == 0 for k, r in info.items() if not k.startswith(('霜', '雪', '冬至前后 07'))), '十月、雨天、夜里的各帧都没有霜（冬至前后的晴朝可以有霜）')
        s14, ya = info.get('雪 14时'), info.get('雪の翌朝 09时')
        check(s14 and s14['frost'] > .5 and ya and ya['frost'] > .9, f'雪天、雪后的早晨地上积雪（{s14 and s14["frost"]} / {ya and ya["frost"]}）')
        # 雪の屋根：每个屋顶里都有一层雪；只有积雪时才白
        check(all(r['roofs'] >= 3 and r['yaneN'] == 2 * r['roofs'] for r in info.values()), f'每个屋顶的屋面和屋脊都有雪层（{noon["yaneN"]} 层 / {noon["roofs"]} 个屋顶）')
        check(s14 and s14['yane'] > .8 and ya and ya['yane'] > .8, f'雪天、雪后的早晨屋顶是白的（{s14 and s14["yane"]} / {ya and ya["yane"]}）')
        check(all(r['yane'] == 0 for k, r in info.items() if not k.startswith('雪')), '其他各帧（含霜の朝）屋顶没有雪')
        # 松の雪：22 棵松都有雪层；雪天、雪后的早晨是白的，雪后午后比屋顶先化，其他帧没有
        s14, ya, y14 = info.get('雪 14时'), info.get('雪の翌朝 09时'), info.get('雪の翌日 14时')
        check(all(r['matsuN'] == 22 for r in info.values()), f'山居图 22 棵松都有雪层（{noon["matsuN"]}）')
        check(s14 and s14['matsu'] > .7 and ya and ya['matsu'] > .8, f'雪天、雪后的早晨松上有雪（{s14 and s14["matsu"]} / {ya and ya["matsu"]}）')
        check(y14 and y14['matsu'] < y14['yane'], f'雪后放晴的午后，松上的雪比屋顶化得快（{y14 and y14["matsu"]} < {y14 and y14["yane"]}）')
        check(all(r['matsu'] == 0 for k, r in info.items() if not k.startswith('雪')), '其他各帧（含霜の朝）松上没有雪')
        check(not errs, f'页面无报错 {errs[:3]}')

        # 对照表：4 列，每格标注时刻、天气、日月高度
        cells = ''.join(f'<figure><img src="{src}"><figcaption><b>{lab}</b> {r["date"]} {r["hm"]} · {r["period"]} · {r["weather"]}'
                        f' · 日 {r["sunAlt"]:.0f}° · 月 {r["moonAlt"]:.0f}° {r["illum"]*100:.0f}%</figcaption></figure>' for lab, r, src in shots)
        sheet = await ctx.new_page()
        await sheet.set_viewport_size({'width': 1640, 'height': 800})
        await sheet.set_content('<style>body{margin:0;padding:12px;background:#eee9dd;font:13px serif;color:#514b40;display:grid;'
                                'grid-template-columns:repeat(4,1fr);gap:10px}figure{margin:0}img{width:100%;display:block;border-radius:6px}'
                                'figcaption{padding:3px 2px}</style>' + cells)
        await sheet.wait_for_timeout(300)
        await sheet.screenshot(path=os.path.join(OUT, 'sheet.jpg'), full_page=True, type='jpeg', quality=72)
        print('对照表：tests/light-review/sheet.jpg')

        # 縁側の日だまり／夏の照り返し：进入廊下近景，冬至／春分／夏至前后的晴天 × 9／12／15 时，另存一张 engawa.jpg
        # 曇り・雨の廊下：再加夏至前后阴天、雨天的正午各一帧
        print('廊下近景')
        entered = await pg.evaluate('''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');if(!r)return false;
          r.dispatchEvent(new MouseEvent('click',{bubbles:true}));const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);
          if(!b)return false;b.click();return document.body.classList.contains('mountain-indoor')})()''')
        check(entered, '进入廊下近景')
        CLOSE = '''(ms) => { garden = () => Env.at(ms); paint(); const st = document.querySelector('main > svg'), cs = document.getElementById('closeSun'),
          band = cs && cs.querySelector('.cs-band'), g = garden();
          return { date: g.date, hm: String(Math.floor(g.minutes / 60)).padStart(2, '0') + ':00', weather: g.weather.kind, sunAlt: g.sun.alt, sunAz: g.sun.az,
            fill: band && band.getAttribute('fill'), scene: st.dataset.scene, shown: !!band && band.parentNode.style.display !== 'none',
            k: !cs ? -1 : band.style.display === 'none' || +cs.getAttribute('opacity') === 0 ? 0 : +(+band.getAttribute('opacity') / .5).toFixed(3),
            teri: cs ? +cs.querySelector('.cs-teri').getAttribute('opacity') * +cs.getAttribute('opacity') : -1,
            cool: cs ? +cs.querySelector('.cs-cool').getAttribute('opacity') * +cs.getAttribute('opacity') : -1,
            dull: cs ? +cs.querySelector('.cs-dull').getAttribute('opacity') * +cs.getAttribute('opacity') : -1,
            wet: cs ? +cs.querySelector('.cs-wet').getAttribute('opacity') * +cs.getAttribute('opacity') : -1,
            yuki: cs ? +cs.querySelector('.cs-yuki').getAttribute('opacity') * +cs.getAttribute('opacity') : -1,
            ref: cs ? +cs.querySelector('.cs-yukiref').getAttribute('opacity') * +cs.getAttribute('opacity') : -1,
            shade: +(document.getElementById('shade')?.getAttribute('opacity') || 0), yglow: +(document.getElementById('closeYukiPool')?.getAttribute('opacity') || 0),
            akane: cs && cs.querySelector('.cs-akane') ? +cs.querySelector('.cs-akane').getAttribute('opacity') * +cs.getAttribute('opacity') : -1,
            tooyamaHere: cs && cs.querySelector('.cs-tooyama-' + st.dataset.scene) ? +cs.querySelector('.cs-tooyama-' + st.dataset.scene).getAttribute('opacity') * +cs.getAttribute('opacity')
              * (cs.querySelector('.cs-tooyama-' + st.dataset.scene).style.display === 'none' ? 0 : 1) : -1,
            akaneHere: cs && cs.querySelector('.cs-akane-' + st.dataset.scene) ? +cs.querySelector('.cs-akane-' + st.dataset.scene).getAttribute('opacity') * +cs.getAttribute('opacity')
              * (cs.querySelector('.cs-akane-' + st.dataset.scene).style.display === 'none' ? 0 : 1) : -1,
            tooyama: cs && cs.querySelector('.cs-tooyama') ? +cs.querySelector('.cs-tooyama').getAttribute('opacity') * +cs.getAttribute('opacity') : -1,
            yamagiwa: st.querySelectorAll('#sky stop')[1]?.getAttribute('stop-color'), sunFill: st.querySelector('#sun')?.getAttribute('fill'), sunCy: +st.querySelector('#sun')?.getAttribute('cy'), sunCx: +st.querySelector('#sun')?.getAttribute('cx'),
            bandBox: band && band.style.display !== 'none' && +cs.getAttribute('opacity') > 0 ? (({ y, height }) => [y, y + height])(band.getBBox()) : null }; }'''
        eshots, einfo = [], {}
        for season, start in [('冬至', '2026-12-18'), ('春分', '2027-03-17'), ('夏至', '2027-06-18')]:
            d0 = await pg.evaluate(FIND, [start, 'clear', 0])
            check(d0 is not None, f'找到{season}前后的晴天')
            if d0 is None: continue
            for h in (9, 12, 15):
                r = await pg.evaluate(CLOSE, d0 + h * 3600e3)
                path = os.path.join(OUT, f'engawa-{season}-{h}.png')
                await pg.locator('main > svg').screenshot(path=path)
                src = 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
                lab = f'{season} {h:02d}时'; einfo[lab] = r; eshots.append((lab, r, src))
                print(f'  {lab}: {r["date"]} {r["weather"]} 日{r["sunAlt"]:.0f}°/{r["sunAz"]:.0f}° 场景 {r["scene"]} 日だまり {r["k"]} 照り返し {r["teri"]:.3f} 檐下 {r["cool"]:.3f} {r["bandBox"]}')
        # 入り日の日だまり：冬至前后 15:45，日低，廊下的亮带带上入り日的杏色（正午仍是原来的淡黄）
        d0 = await pg.evaluate(FIND, ['2026-12-18', 'clear', 0])
        if d0 is not None:
            r = await pg.evaluate(CLOSE, d0 + 15.75 * 3600e3)
            path = os.path.join(OUT, 'engawa-irihi.png')
            await pg.locator('main > svg').screenshot(path=path)
            src = 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
            eshots.append(('冬至 15:45 入り日', r, src))
            print(f'  冬至 15:45: 日{r["sunAlt"]:.1f}° 日だまり {r["k"]} 颜色 {r["fill"]}')
            check(r['k'] > .4 and int(r['fill'][5:7], 16) < 0x95, f'冬至 15:45 廊下的日だまり已是入り日色（{r["fill"]}）')
            check(einfo.get('冬至 12时', {}).get('fill') == '#ffe3a3', f'冬至正午仍是原来的淡黄（{einfo.get("冬至 12时", {}).get("fill")}）')
            # 入り日の庭：廊下外的院子也泛起和山居图一样的入り日色；正午、上午没有
            check(r['akane'] > .07, f'冬至 15:45 廊下外的院子泛起入り日色（{r["akane"]}）')
            check(all(einfo[k]['akane'] == 0 for k in ('冬至 09时', '冬至 12时', '春分 12时', '夏至 15时') if k in einfo), '冬至上午、正午，春分正午，夏至 15 时院子没有入り日色')
            # 遠山の暮色：日落后（冬至 16:40）廊下的远山转为暮山的紫，天空近山处是暖的山際；日低时日轮是橙色；正午都不变
            r2 = await pg.evaluate(CLOSE, d0 + (16 + 40 / 60) * 3600e3)
            path = os.path.join(OUT, 'engawa-kure.png')
            await pg.locator('main > svg').screenshot(path=path)
            src = 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
            eshots.append(('冬至 16:40 暮山', r2, src))
            print(f'  冬至 16:40: 日{r2["sunAlt"]:.1f}° 远山 {r2["tooyama"]} 山際 {r2["yamagiwa"]}')
            check(r2['sunAlt'] < 0 and r2['tooyama'] > .3 and r2['yamagiwa'] not in ('#f2dfb6', '#3a4360'), f'冬至 16:40 远山染上暮色、山際是暖色（{r2["tooyama"]}，{r2["yamagiwa"]}）')
            check(r['tooyama'] > .1 and int(r['sunFill'][5:7], 16) < 0xb0, f'冬至 15:45 远山已开始染暖，日轮带橙（{r["tooyama"]}，{r["sunFill"]}）')
            # 山の端：冬至日出时日轮从廊下的远山后升起，07:00（日高约 2°）还藏在山脊后，07:30 已整个离开山脊
            for lab, hh in [('冬至 07:00 山の端', 7), ('冬至 07:20 山の端', 7 + 20 / 60)]:
                rr = await pg.evaluate(CLOSE, d0 + hh * 3600e3)
                path = os.path.join(OUT, f'engawa-hinode-{int(hh * 60)}.png')
                await pg.locator('main > svg').screenshot(path=path)
                src = 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
                eshots.append((lab, rr, src)); einfo[lab] = rr
            ridge = await pg.evaluate('(x) => SanjoMapLight.RIDGE.veranda(x)', einfo['冬至 07:00 山の端']['sunCx'])
            h7, h72 = einfo['冬至 07:00 山の端'], einfo['冬至 07:20 山の端']
            print(f'  冬至 07:00: 日{h7["sunAlt"]:.1f}° 日轮顶 {h7["sunCy"] - 37:.0f} 山脊 {ridge:.0f}；07:20: 日{h72["sunAlt"]:.1f}° 日轮顶 {h72["sunCy"] - 37:.0f}')
            check(h7['sunAlt'] < 2 and h7['sunCy'] - 37 >= ridge - .5, f'冬至 07:00 日轮还藏在廊下的山脊后（日高 {h7["sunAlt"]:.1f}°）')
            check(h72['sunAlt'] > 2 and h72['sunCy'] - 37 < ridge < h72['sunCy'] + 37, f'冬至 07:20 日轮正从山脊后升起（日高 {h72["sunAlt"]:.1f}°）')
            noon = einfo.get('冬至 12时', {})
            check(noon.get('tooyama') == 0 and noon.get('yamagiwa') == '#f2dfb6', f'冬至正午远山、山際不变（{noon.get("tooyama")}，{noon.get("yamagiwa")}）')
        if einfo:
            check(all(r['scene'] == 'veranda' and r['shown'] for r in einfo.values()), '每帧都是廊下近景，日だまり层在场')
            check(all(einfo[f'冬至 {h:02d}时']['k'] > .5 for h in (9, 12, 15)), '冬至前后 9／12／15 时廊下都有阳光')
            check(all(einfo[f'夏至 {h:02d}时']['k'] == 0 for h in (9, 12, 15)), '夏至前后全天廊下在檐影里')
            check(einfo['春分 12时']['k'] > .3, '春分前后正午有阳光')
            # 夏の照り返し：夏至正午院子最亮、廊下最阴；冬至正午院子只是柔和地亮，廊下没有阴影层
            check(einfo['夏至 12时']['teri'] > einfo['春分 12时']['teri'] > einfo['冬至 12时']['teri'] > 0, '院子的照り返し：夏至 > 春分 > 冬至（正午）')
            check(einfo['夏至 12时']['cool'] > .15 and einfo['冬至 12时']['cool'] == 0, '夏至正午廊下有檐下阴凉，冬至正午没有')
            check(all(r['bandBox'] is None or r['bandBox'][0] >= 290 for r in einfo.values()), '亮带只在廊下地板上（不上墙、不上天）')
            check(all(r['dull'] == 0 and r['wet'] == 0 for r in einfo.values()), '晴天没有灰幕、廊下不湿')
            check(all(r['yuki'] == 0 and r['ref'] == 0 for r in einfo.values()), '没下过雪的晴天没有积雪层')
        # 曇り・雨の廊下：夏至前后的阴天、雨天正午，同一张对照表的第四行
        for kind, lab in [('cloudy', '阴天'), ('rain', '雨天')]:
            d0 = await pg.evaluate(FIND, ['2027-06-18', kind, 0])
            check(d0 is not None, f'找到夏至前后的{lab}')
            if d0 is None: continue
            r = await pg.evaluate(CLOSE, d0 + 12 * 3600e3)
            path = os.path.join(OUT, f'engawa-{kind}-12.png')
            await pg.locator('main > svg').screenshot(path=path)
            src = 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
            lab = f'夏・{lab} 12时'; einfo[lab] = r; eshots.append((lab, r, src))
            print(f'  {lab}: {r["date"]} {r["weather"]} 日{r["sunAlt"]:.0f}° 灰幕 {r["dull"]:.3f} 湿 {r["wet"]:.3f} 日だまり {r["k"]} 照り返し {r["teri"]:.3f}')
        if '夏・阴天 12时' in einfo and '夏・雨天 12时' in einfo:
            c, rn = einfo['夏・阴天 12时'], einfo['夏・雨天 12时']
            check(0 < c['dull'] < rn['dull'] and c['wet'] == 0 < rn['wet'], '阴天院子灰一些、雨天更灰且廊下外缘湿')
            check(c['k'] == rn['k'] == 0 and c['teri'] == rn['teri'] == 0, '阴天、雨天没有日だまり和照り返し')
        # 雨の翌日（Claude，2026-12-29）：前日下雨的晴天——廊下的濡れ縁、雨落ち和松径的湿路、水洼慢慢干；同一张对照表里并排看
        AME = """(ms) => { const r = (%s)(ms), cs = document.getElementById('closeSun'), op = s => { const e = cs && cs.querySelector(s);
          return e && e.style.display !== 'none' ? +(+e.getAttribute('opacity') * +cs.getAttribute('opacity')).toFixed(3) : 0 };
          return { ...r, ochi: op('.cs-amaochi'), nure: op('.cs-nure-pines') }; }""" % CLOSE.strip()
        ad = await pg.evaluate(FIND, ['2027-01-05', 'ameake', 0])
        check(ad is not None, '找到雨后放晴的日子')
        if ad is not None:
            ame = {}
            for room, name, hours in [('veranda', '廊下', (8, 15)), ('pines', '松径', (8, 15))]:
                await pg.evaluate(f'SanjoPresentation.openScene("{room}")')
                for h in hours:
                    r = await pg.evaluate(AME, ad + h * 3600e3); ame[(room, h)] = r
                    if h == 8 or room == 'pines':
                        path = os.path.join(OUT, f'ameato-{room}-{h}.png')
                        await pg.locator('main > svg').screenshot(path=path)
                        eshots.append((f'{name} 雨の翌日 {h:02d}时', r, 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()))
                    print(f'  {name} 雨の翌日 {h}时: {r["date"]} {r["weather"]} 湿 {r["wet"]} 雨落ち {r["ochi"]} 湿路 {r["nure"]}')
            v8, v15, p8, p15 = ame[('veranda', 8)], ame[('veranda', 15)], ame[('pines', 8)], ame[('pines', 15)]
            check(all(r['weather'] == 'clear' and r['dull'] == 0 for r in ame.values()), '雨后晴天：没有灰幕')
            check(v8['scene'] == 'veranda' and v8['wet'] > 0 and v8['ochi'] > 0 and v15['wet'] == v15['ochi'] == 0, f'廊下：8 时外缘和雨落ち还湿（{v8["wet"]} / {v8["ochi"]}），15 时已干')
            check(p8['scene'] == 'pines' and p8['nure'] > 0 and p15['nure'] == 0, f'松径：8 时湿路、水洼还在（{p8["nure"]}），15 时已干')
            await pg.evaluate('SanjoPresentation.openScene("veranda")')
        # 雪明かり：雪天正午、雪后放晴的早晨、雪夜，第五行
        sd = await pg.evaluate(FIND, ['2027-01-01', 'snow', 0])
        yd = await pg.evaluate(FIND, ['2027-01-01', 'yukiake', 0])
        check(sd is not None and yd is not None, '找到雪天和雪后放晴的日子')
        if sd is not None and yd is not None:
            for lab, ms in [('雪 12时', sd + 12 * 3600e3), ('雪の翌朝 09时', yd + 9 * 3600e3), ('雪夜 22时', sd + 22 * 3600e3), ('雪の翌日 16:40', yd + 16.67 * 3600e3)]:
                r = await pg.evaluate(CLOSE, ms)
                path = os.path.join(OUT, f'engawa-yuki-{len(eshots)}.png')
                await pg.locator('main > svg').screenshot(path=path)
                src = 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
                einfo[lab] = r; eshots.append((lab, r, src))
                print(f'  {lab}: {r["date"]} {r["weather"]} 日{r["sunAlt"]:.0f}° 积雪 {r["yuki"]:.3f} 雪的反光 {r["ref"]:.3f} 灰幕 {r["dull"]:.3f} 日だまり {r["k"]}')
            sn, ya, yn = einfo['雪 12时'], einfo['雪の翌朝 09时'], einfo['雪夜 22时']
            # 雪の夜の地面（2026-12-17）：积雪层只表示地面有多白，夜里不再另降一次；夜色由 #shade 压，雪光（closeYukiPool）叠在上面
            check(ya['yuki'] > sn['yuki'] == yn['yuki'] > 0, '院子积雪：雪后晴朝最白 > 雪天正午 = 雪夜（地面的白不随天色再降）')
            check(yn['shade'] > .3 and sn['shade'] == 0 and yn['yglow'] > 0, f'雪夜：夜色由 #shade 压（{yn["shade"]}），上面有雪明かり（{yn["yglow"]}）')
            check(ya['ref'] > sn['ref'] > 0 and yn['ref'] == 0, '白天雪把光反到廊下，夜里没有')
            check(sn['dull'] == 0 and ya['dull'] == 0, '积雪的院子不压灰幕')
            y16 = einfo['雪の翌日 16:40']
            print(f'  雪の翌日 16:40: 积雪 {y16["yuki"]:.3f} 入り日 {y16["akane"]:.3f}')
            check(sn['akane'] == 0 and yn['akane'] == 0 and ya['akane'] == 0, '雪天、雪夜、雪后晴朝 9 时院子没有入り日色')
        # 遠山の暮色（溪边、松径）：同一个冬至前后的晴天，16:40 两处近景的远山也转为暮山；正午不变；廊下那层不出现
        d0 = await pg.evaluate(FIND, ['2026-12-18', 'clear', 0])
        if d0 is not None:
            for room, name in [('stream', '溪边'), ('pines', '松径')]:
                await pg.evaluate(f'SanjoPresentation.openScene("{room}")')
                rn = await pg.evaluate(CLOSE, d0 + 12 * 3600e3)
                r = await pg.evaluate(CLOSE, d0 + (16 + 40 / 60) * 3600e3)
                path = os.path.join(OUT, f'{room}-kure.png')
                await pg.locator('main > svg').screenshot(path=path)
                src = 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
                eshots.append((f'{name} 冬至 16:40 暮山', r, src))
                print(f'  {name} 16:40: 场景 {r["scene"]} 日{r["sunAlt"]:.1f}° 远山 {r["tooyamaHere"]} 正午 {rn["tooyamaHere"]} 廊下层 {r["shown"]}')
                check(r['scene'] == room and r['tooyamaHere'] > .3 and not r['shown'], f'{name}近景冬至 16:40 远山染上暮色，廊下的层不出现（{r["tooyamaHere"]}）')
                check(rn['tooyamaHere'] == 0, f'{name}近景冬至正午远山不变（{rn["tooyamaHere"]}）')
                ri = await pg.evaluate(CLOSE, d0 + (15 + 45 / 60) * 3600e3)
                path = os.path.join(OUT, f'{room}-irihi.png')
                await pg.locator('main > svg').screenshot(path=path)
                src = 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
                eshots.append((f'{name} 冬至 15:45 入り日', ri, src))
                print(f'  {name} 15:45: 日{ri["sunAlt"]:.1f}° 地面入り日 {ri["akaneHere"]} 正午 {rn["akaneHere"]} 16:40 {r["akaneHere"]}')
                check(ri['scene'] == room and ri['akaneHere'] > .07 and not ri['shown'], f'{name}近景冬至 15:45 地面泛起入り日色（{ri["akaneHere"]}）')
                check(rn['akaneHere'] == 0, f'{name}近景冬至正午地面不变（{rn["akaneHere"]}）')
        # 雪の水辺・松径と雪明かり（Claude，2026-12-17）：溪边、松径的地面也积雪（水面不白）；雪夜户外近景的积雪叠一层雪光，在夜色之上
        YK = """(ms) => { garden = () => Env.at(ms); paint(); const st = document.querySelector('main > svg'), sh = document.getElementById('shade'), cs = document.getElementById('closeSun'),
          kids = [...st.children], p = document.getElementById('closeYukiPool'), sc = st.dataset.scene, l = cs && cs.querySelector('.cs-yuki-' + sc), m = cs && cs.querySelector('.cs-matsuyuki-' + sc);
          return { scene: sc, ground: l && l.style.display !== 'none' ? +l.getAttribute('opacity') * +cs.getAttribute('opacity') : 0,
            matsu: m && m.style.display !== 'none' ? +m.getAttribute('opacity') * +cs.getAttribute('opacity') : 0, caps: m ? m.children.length : 0, glow: p ? +p.getAttribute('opacity') : -1,
            mask: p && p.getAttribute('mask'), over: !!p && !!sh && kids.indexOf(p) > kids.indexOf(sh), shade: sh ? +sh.getAttribute('opacity') : -1 }; }"""
        sd = await pg.evaluate(FIND, ['2027-01-01', 'snow', 0]); yd = await pg.evaluate(FIND, ['2027-01-01', 'yukiake', 0]); cd = await pg.evaluate(FIND, ['2026-12-18', 'clear', 0])
        if sd is not None and yd is not None and cd is not None:
            await pg.add_style_tag(content='#closeYukiPool{transition:none!important}')
            for room, name in [('stream', '溪边'), ('pines', '松径')]:
                await pg.evaluate(f'SanjoPresentation.openScene("{room}")')
                a = await pg.evaluate(YK, yd + 9 * 3600e3)
                path = os.path.join(OUT, f'{room}-yuki.png'); await pg.locator('main > svg').screenshot(path=path)
                eshots.append((f'{name} 雪の翌朝 09时', {**a, 'date': '', 'sunAlt': 0, 'sunAz': 0, 'k': 0, 'teri': 0, 'cool': 0, 'dull': 0, 'wet': 0, 'yuki': a['ground'], 'ref': 0, 'akane': 0},
                               'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()))
                n = await pg.evaluate(YK, sd + 22 * 3600e3)
                path = os.path.join(OUT, f'{room}-yukiyo.png'); await pg.locator('main > svg').screenshot(path=path)
                eshots.append((f'{name} 雪夜 22时 雪明かり {n["glow"]:.2f}', {**n, 'date': '', 'sunAlt': 0, 'sunAz': 0, 'k': 0, 'teri': 0, 'cool': 0, 'dull': 0, 'wet': 0, 'yuki': n['ground'], 'ref': 0, 'akane': 0},
                               'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()))
                c = await pg.evaluate(YK, cd + 12 * 3600e3)
                print(f'  {name}：雪の翌朝 积雪 {a["ground"]:.3f}；雪夜 积雪 {n["ground"]:.3f} 雪光 {n["glow"]:.3f} {n["mask"]}；晴天正午 {c["ground"]} / {c["glow"]}')
                check(a['scene'] == room and a['ground'] > .5 and a['glow'] == 0, f'{name}：雪后晴朝地面积雪（{a["ground"]:.2f}），白天没有雪光')
                check(n['glow'] > .05 and n['over'] and n['mask'] == f'url(#csYukiNiwa-{room})', f'{name}：雪夜积雪上有雪光，叠在夜色之上（{n["glow"]:.2f}）')
                check(c['ground'] == 0 and c['glow'] == 0, f'{name}：没下雪的晴天没有积雪层')
                # 近景の松の雪（Claude，2026-12-17）：前景的松和山居图的松一样积雪，雪后晴天比地面先化
                check(a['matsu'] > .5 and a['caps'] == {'stream': 1, 'pines': 4}[room], f'{name}：雪后晴朝前景的 {a["caps"]} 棵松上有雪（{a["matsu"]:.2f}）')
                check(n['matsu'] > .5 and c['matsu'] == 0, f'{name}：雪夜松上仍有雪（{n["matsu"]:.2f}），没下雪的晴天没有')
            await pg.evaluate('SanjoPresentation.openScene("veranda")')
            v = await pg.evaluate(YK, sd + 22 * 3600e3)
            check(v['glow'] > .05 and v['mask'] == 'url(#csYukiGarden)' and v['ground'] == 0, f'廊下：雪夜院子上有雪光，只落在庭中（{v["glow"]:.2f}）')
            for room in ['study', 'robata']:
                await pg.evaluate(f'SanjoPresentation.openScene("{room}")')
                r = await pg.evaluate(YK, sd + 22 * 3600e3)
                check(r['glow'] <= 0, f'{room}：屋里没有雪光')
            await pg.evaluate('SanjoPresentation.openScene("veranda")')
        # 窓の山の端（炉端、小佛堂）：十五夜的月从窗里的远山后升起——1° 藏在山后，3° 露顶，12° 整个在山上；日月都剪在山脊上方
        # 窓の方角（2026-12-26）：南窗只看见东南到西南，所以用夏天的十五夜（月从东南偏东升起）；冬天的满月从东北偏东升起，窗里看不到
        full = await pg.evaluate(FIND, ['2027-06-01', 'full', 0])
        if full is not None:
            MOON = '''(ms) => { garden = () => Env.at(ms); paint(); const st = document.querySelector('main > svg'), m = st.querySelector('#moon'), s = st.querySelector('#sun'),
              t = /translate\(\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/.exec(m.getAttribute('transform')), g = garden(), x = 650 + +t[1], y = 70 + +t[2];
              return { scene: st.dataset.scene, alt: g.moon.alt, x, y, ridge: SanjoMapLight.madoY(x), mclip: m.getAttribute('clip-path'), sclip: s.getAttribute('clip-path'),
                date: g.date, sunAlt: g.sun.alt, sunAz: g.sun.az }; }'''
            rise = await pg.evaluate('''(f) => { const o = {}; for (let t = f + 12 * 3600e3; t < f + 22 * 3600e3; t += 60e3) { const a = Env.at(t).moon.alt;
              for (const k of [1, 3, 12]) if (!o[k] && a >= k) o[k] = t; } return o; }''', full)
            for room, name in [('robata', '炉端'), ('shrine', '小佛堂')]:
                await pg.evaluate(f'SanjoPresentation.openScene("{room}")')
                rr = {}
                for k in ['1', '3', '12']:
                    rr[k] = await pg.evaluate(MOON, rise[k])
                    path = os.path.join(OUT, f'{room}-tsukide-{k}.png')
                    await pg.locator('main > svg').screenshot(path=path)
                print(f'  {name} 十五夜月出：' + ' / '.join(f'{v["alt"]:.1f}° 顶 {v["y"] - 30:.0f} 底 {v["y"] + 30:.0f} 山脊 {v["ridge"]:.0f}' for v in rr.values()))
                check(all(v['scene'] == room and v['mclip'] == 'url(#madoSkyMoon)' and v['sclip'] == 'url(#madoSkySun)' for v in rr.values()), f'{name}的日月剪在窗里山脊上方')
                check(rr['1']['y'] - 30 >= rr['1']['ridge'] - .5, f'{name}：月高 1° 时整个在山后')
                check(rr['3']['y'] - 30 < rr['3']['ridge'] < rr['3']['y'] + 30, f'{name}：月高 3° 时刚露出山脊')
                check(rr['12']['y'] + 30 < rr['12']['ridge'] and rr['12']['y'] - 30 > 52, f'{name}：月高 12° 时整个在山上、仍在窗里')
                check(all(60 < v['x'] < 250 for v in rr.values()), f'{name}：夏夜十五夜的月在窗的横向范围里（x ' + ' / '.join(f'{v["x"]:.0f}' for v in rr.values()) + '）')
            await pg.evaluate('SanjoPresentation.openScene("veranda")')
            vv = await pg.evaluate(MOON, rise['12'])
            check(vv['mclip'] is None and vv['sclip'] is None, '回到廊下，日月不再剪裁')
            # 障子越しの日月：十五夜 21 时，书斋、寝所障子上的月是晕开的一团光；回到廊下又是清楚的圆
            OBORO = '''(ms) => { garden = () => Env.at(ms); paint(); const st = document.querySelector('main > svg'), m = st.querySelector('#moon'), s = st.querySelector('#sun');
              return { scene: st.dataset.scene, m: m.getAttribute('filter'), s: s.getAttribute('filter'), op: +m.getAttribute('opacity'), alt: Env.at(ms).moon.alt }; }'''
            for room, name in [('study', '书斋'), ('bedroom', '寝所')]:
                await pg.evaluate(f'SanjoPresentation.openScene("{room}")')
                ob = await pg.evaluate(OBORO, full + 21 * 3600e3)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'{room}-oboro.png'))
                print(f'  {name} 十五夜 21 时：月高 {ob["alt"]:.1f}° 不透明度 {ob["op"]} 滤镜 {ob["m"]}')
                check(ob['scene'] == room and ob['op'] > 0 and ob['m'] == ob['s'] == 'url(#shojiOboro)', f'{name}障子上的日月晕开')
            await pg.evaluate('SanjoPresentation.openScene("veranda")')
            ob = await pg.evaluate(OBORO, full + 21 * 3600e3)
            check(ob['m'] is None and ob['s'] is None, '回到廊下，日月不再柔化')
        if eshots:
            cells = ''.join(f'<figure><img src="{src}"><figcaption><b>{lab}</b> {r["date"]} · 日 {r["sunAlt"]:.0f}° 方位 {r["sunAz"]:.0f}°'
                            f' · 日だまり {r["k"]} · 照り返し {r["teri"]:.2f} · 檐下 {r["cool"]:.2f}'
                            + (f' · 灰幕 {r["dull"]:.2f} · 湿 {r["wet"]:.2f}' if r['dull'] or r['wet'] else '')
                            + (f' · 雨落ち {r["ochi"]:.2f}' if r.get('ochi') else '') + (f' · 湿路 {r["nure"]:.2f}' if r.get('nure') else '')
                            + (f' · 积雪 {r["yuki"]:.2f} · 雪光 {r["ref"]:.2f}' if r['yuki'] or r['ref'] else '')
                            + (f' · 入り日 {r["akane"]:.2f}' if r['akane'] > 0 else '') + '</figcaption></figure>' for lab, r, src in eshots)
            await sheet.set_viewport_size({'width': 1500, 'height': 800})
            await sheet.set_content('<style>body{margin:0;padding:12px;background:#eee9dd;font:13px serif;color:#514b40;display:grid;'
                                    'grid-template-columns:repeat(3,1fr);gap:10px}figure{margin:0}img{width:100%;display:block;border-radius:6px}'
                                    'figcaption{padding:3px 2px}</style>' + cells)
            await sheet.wait_for_timeout(300)
            await sheet.screenshot(path=os.path.join(OUT, 'engawa.jpg'), full_page=True, type='jpeg', quality=72)
            print('对照表：tests/light-review/engawa.jpg')
        # 近景の夜（Claude，2026-12-17）：七个近景 × 冬至前后／夏至前后晴夜 21 时，另存一张 yoru.jpg，改室内灯光时并排对比。
        #   兄弟俩在不在画面里不另行安排；只检查各近景夜里都比同一天正午暗，灯光层（若有）叠在夜色之上，并且背景图仍在。
        print('近景の夜')
        NIGHT = '''(ms) => { garden = () => Env.at(ms); paint(); const st = document.querySelector('main > svg'), sh = document.getElementById('shade'),
          kids = [...st.children], g = garden(), op = id => { const n = document.getElementById(id); return n ? +n.getAttribute('opacity') : -1 },
          over = id => { const n = document.getElementById(id); return !n || !sh || kids.indexOf(n) > kids.indexOf(sh) };
          return { date: g.date, scene: st.dataset.scene, moonAlt: g.moon.alt, illum: g.moon.illum, shade: sh ? +sh.getAttribute('opacity') : -1,
            bg: !!st.querySelector('image[href^="assets/"]'), lamp: op('closeLampPool'), fire: op('closeFirePool'), jomyo: op('closeShrinePool'),
            tsuki: op('closeMoonPool'), over: ['closeLampPool', 'closeFirePool', 'closeShrinePool', 'closeMoonPool'].every(over) }; }'''
        yshots = []
        await pg.add_style_tag(content='#closeLamp,#closeLampPool,#closeFirePool,#closeShrinePool,#closeMoonPool,#shade{transition:none!important}')
        # 近景の月明かり（Claude，2026-12-17）：另加冬季晴天的望夜、朔夜两行，户外近景望夜应比朔夜亮、多一层月白。
        for season, start, kind in [('冬至', '2026-12-18', 'clear'), ('夏至', '2027-06-18', 'clear'), ('冬望', '2026-12-18', 'full'), ('冬朔', '2026-12-18', 'new')]:
            d0 = await pg.evaluate(FIND, [start, kind, 21])
            check(d0 is not None, f'找到{season}前后的晴夜')
            if d0 is None: continue
            for sc in ['veranda', 'study', 'stream', 'pines', 'bedroom', 'robata', 'shrine']:
                await pg.evaluate('(sc)=>SanjoPresentation.openScene(sc)', sc)
                r = await pg.evaluate(NIGHT, d0)
                await pg.wait_for_timeout(60)
                path = os.path.join(OUT, f'yoru-{season}-{sc}.png')
                await pg.locator('main > svg').screenshot(path=path)
                src = 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
                r['luma'] = await pg.evaluate(LUMA, src)
                await pg.evaluate(NIGHT, d0 - 9 * 3600e3); await pg.wait_for_timeout(60)   # 同一天正午，作亮度基准
                noonp = os.path.join(OUT, f'yoru-{season}-{sc}-noon.png')
                await pg.locator('main > svg').screenshot(path=noonp)
                r['noon'] = await pg.evaluate(LUMA, 'data:image/png;base64,' + base64.b64encode(open(noonp, 'rb').read()).decode())
                yshots.append((f'{season} {sc}', r, src))
                print(f'  {season} {sc}：{r["date"]} 夜色 {r["shade"]:.2f} 灯 {r["lamp"]:.2f} 炉 {r["fire"]:.2f} 常灯明 {r["jomyo"]:.2f} 月白 {r["tsuki"]:.2f} 亮度 {r["luma"]:.3f}（正午 {r["noon"]:.3f}）')
                check(r['scene'] == sc and r['bg'], f'{season} {sc}：近景和背景图都在')
                check(r['shade'] > .2 and r['luma'] < r['noon'] * .85, f'{season} {sc}：夜里比正午暗（夜色 {r["shade"]:.2f}，亮度 {r["luma"]:.3f} / 正午 {r["noon"]:.3f}）')
                check(r['over'], f'{season} {sc}：灯光层叠在夜色之上')
            byname = {lab.split(' ')[1]: r for lab, r, _ in yshots if lab.startswith(season)}
            if 'shrine' in byname:
                check(byname['shrine']['jomyo'] > .3, f'{season} 小佛堂的常灯明亮着（{byname["shrine"]["jomyo"]:.2f}）')
            if 'veranda' in byname:
                check(byname['veranda']['lamp'] <= 0 and byname['veranda']['fire'] <= 0, f'{season} 廊下没有室内灯光')
            for sc, r in byname.items():
                if sc not in ('veranda', 'stream', 'pines'): check(r['tsuki'] <= 0, f'{season} {sc}：屋里没有月白')
        rows = {}
        for lab, r, _ in yshots: rows.setdefault(lab.split(' ')[0], {})[lab.split(' ')[1]] = r
        if '冬望' in rows and '冬朔' in rows:
            for sc in ['veranda', 'stream', 'pines']:
                m, n = rows['冬望'].get(sc), rows['冬朔'].get(sc)
                if not (m and n): continue
                check(m['tsuki'] > .3 and n['tsuki'] <= 0, f'{sc}：望夜有月白（{m["tsuki"]:.2f}），朔夜没有')
                check(m['shade'] < n['shade'] and m['luma'] > n['luma'], f'{sc}：望夜比朔夜亮（夜色 {m["shade"]:.2f}/{n["shade"]:.2f}，亮度 {m["luma"]:.3f}/{n["luma"]:.3f}）')
                check(n['shade'] >= .47, f'{sc}：朔夜夜色保持 {n["shade"]:.2f}')
        await pg.evaluate("SanjoPresentation.openScene('veranda')")
        if yshots:
            cells = ''.join(f'<figure><img src="{src}"><figcaption><b>{lab}</b> {r["date"]} · 夜色 {r["shade"]:.2f} · 亮度 {r["luma"]:.3f}'
                            + (f' · 灯 {r["lamp"]:.2f}' if r['lamp'] > 0 else '') + (f' · 炉 {r["fire"]:.2f}' if r['fire'] > 0 else '')
                            + (f' · 常灯明 {r["jomyo"]:.2f}' if r['jomyo'] > 0 else '') + (f' · 月白 {r["tsuki"]:.2f}' if r['tsuki'] > 0 else '') + f' · 正午 {r["noon"]:.3f} · 月 {r["moonAlt"]:.0f}°/{r["illum"]:.2f}'
                            + '</figcaption></figure>' for lab, r, src in yshots)
            await sheet.set_viewport_size({'width': 2100, 'height': 1100})
            await sheet.set_content('<style>body{margin:0;padding:12px;background:#eee9dd;font:13px serif;color:#514b40;display:grid;'
                                    'grid-template-columns:repeat(7,1fr);gap:8px}figure{margin:0}img{width:100%;display:block;border-radius:6px}'
                                    'figcaption{padding:3px 2px}</style>' + cells)
            await sheet.wait_for_timeout(300)
            await sheet.screenshot(path=os.path.join(OUT, 'yoru.jpg'), full_page=True, type='jpeg', quality=72)
            print('对照表：tests/light-review/yoru.jpg')
        check(not errs, f'页面无报错 {errs[:3]}')
        await b.close()

asyncio.run(main())
srv.shutdown()
print('全部通过' if not fails else f'{fails} 项未通过'); sys.exit(1 if fails else 0)

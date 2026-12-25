# 运行：python3 tests/robata-amayo.py [输出目录]   （需要 playwright 和 chromium）
# 雨夜の炉端（Claude，2026-12-25）：#333 的真实浏览器回归。
# #332 查明：雨雪冬夜 19:30 抽到的日常小事若写入 hug / pat，winterEvening() 变假，两人当晚改去下雨的廊下。
# #333（GPT）让雨雪冬夜的 hug/pat/tea 仍投影为围炉坐姿，并把三条户外 ambient 文本在 record 前换成炉边版本。
# 这里在真实 Chromium 里、走过真实的 19:30 slot（advance → choose 整条包装链），两种画风各检查一次：
#   1. 2026-12-24 雨夜 19:29:50 进入炉端；19:30 那次 choose 里令 Math.random 恒为 .1 → 冬季 seasonal 小事，
#      s.pose 写成 hug；走过 19:30 后两人仍是 robata/sit，画出来的位置落在 robata.svg 的円座上，炉端不空；
#   2. 同上，Math.random 恒为 .8 → ambient 池（雨夜第 4 条「廊下听雨」）：字幕与新日志都是炉边版本，不再写廊下和猫；
#   3. 19:30 之后把 s.pose 换成 pat、tea：仍是 robata/sit；
#   4. 20:59:50 起 s.pose 为 hug，走过 21:00：两人都进寝所（21:00 后照旧）；
#   5. 对照：2026-12-23 晴夜同样抽到 hug：winterEvening() 为假，不投影到炉端（晴夜维持旧逻辑）；
#   6. 全程无页面报错。
# 只在那一次 choose 里替换 Math.random，之后立即还原；只读：每次全新的浏览器上下文，不保留存档。
# 负对照（手工）：把 mountain-model.js 的 winterEvening 改回只认 rest/sleep/walk，1、3 会失败。
import asyncio, functools, http.server, os, re, sys, threading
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

art = open(os.path.join(ROOT, 'assets', 'robata.svg'), encoding='utf-8').read()
CUSHIONS = [(float(x), float(y) - 10) for x, y in re.findall(r'<ellipse cx="(\d+)" cy="(\d+)" rx="44" ry="11"', art)]
HEARTH_RAIN = '哥哥和直义坐在炉边听雨，偶尔听见柴火轻响。'

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="robata"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='进入炉端');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
# 只在下一次 choose 里让 Math.random 恒为 v；choose 是全局绑定，advance 每次按名字调用
RIG = '''v=>{const C=choose;choose=function(){const R=Math.random;Math.random=()=>v;try{C()}finally{Math.random=R;choose=C;window.__rigged=(window.__rigged||0)+1}}}'''
STATE = '''()=>{const seat=id=>{const e=document.getElementById(id),f=e&&e.querySelector('.figure-ground');
    const m=f&&/translate\\(([\\d.]+)[ ,]+([\\d.]+)\\)/.exec(f.getAttribute('transform')||'');return m?[+m[1],+m[2]]:null};
  const g=garden();
  return {pose:s.pose,scene:s.scene[1],log:s.log[0]||'',weather:g.weather.kind,minutes:g.minutes,rigged:window.__rigged||0,
    we:SanjoMountainModel.winterEvening(s,g),cast:SanjoMountainModel.cast(s,g).map(p=>p.zone+'/'+p.pose),
    indoor:SanjoMountain.indoor(),bro:seat('bro'),tada:seat('tada'),
    shown:['bro','tada'].filter(id=>{const e=document.getElementById(id);return !!e&&getComputedStyle(e).opacity!=='0'}).length}}'''

def on_cushion(xy):
    return bool(xy) and min(abs(xy[0] - cx) + abs(xy[1] - cy) for cx, cy in CUSHIONS) <= 8

async def open_page(b, at, dango):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=at)
    await pg.goto(URL); await pg.clock.run_for(2000)
    if dango: await pg.evaluate("document.querySelector('.mountain-zoom button').click()")
    entered = await pg.evaluate(ENTER)
    return ctx, pg, errs, entered

async def cross(b, date, v, dango, hh='19:29:50', run=20000, before=None):
    ctx, pg, errs, entered = await open_page(b, f'{date}T{hh}+09:00', dango)
    if before: await pg.evaluate(before)
    if v is not None: await pg.evaluate(RIG, v)
    await pg.clock.run_for(run); await pg.wait_for_timeout(900)
    st = await pg.evaluate(STATE)
    return ctx, pg, errs, entered, st

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        check(len(CUSHIONS) == 3, f'robata.svg 里找到三个円座：{CUSHIONS}')
        for dango in (False, True):
            style = '团子' if dango else '绘卷'
            # 1. 雨夜 19:30 抽到 hug
            ctx, pg, errs, entered, st = await cross(b, '2026-12-24', .1, dango)
            print(f'{style} 12/24 hug：{st}')
            check(entered == 'robata' and st['weather'] == 'rain' and st['rigged'] == 1 and st['minutes'] >= 1170,
                  f'{style}：12/24 雨夜从炉端走过 19:30，那次 choose 已经执行')
            check(st['pose'] == 'hug' and '被子' in st['scene'], f'{style}：19:30 抽到冬季小事，s.pose 写成 hug')
            check(st['we'] and st['cast'] == ['robata/sit', 'robata/sit'], f'{style}：hug 下 winterEvening() 为真，两人仍围炉而坐 {st["cast"]}')
            check(st['indoor'] == 'robata' and st['shown'] == 2 and on_cushion(st['bro']) and on_cushion(st['tada']),
                  f'{style}：炉端不空，两人画在円座上 {st["bro"]} / {st["tada"]}')
            # 3. pat / tea 同样围炉
            for pose in ('pat', 'tea'):
                await pg.evaluate(f"()=>{{s.pose='{pose}';paint()}}"); await pg.clock.run_for(2000); await pg.wait_for_timeout(700)
                q = await pg.evaluate(STATE)
                check(q['we'] and q['cast'] == ['robata/sit', 'robata/sit'] and q['shown'] == 2 and on_cushion(q['bro']) and on_cushion(q['tada']),
                      f'{style}：s.pose={pose} 时仍围炉而坐 {q["cast"]} {q["bro"]} / {q["tada"]}')
            if OUT:
                os.makedirs(OUT, exist_ok=True)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'amayo-{"dango" if dango else "emaki"}.png'))
            check(not errs, f'{style}：无页面报错 {errs[:2]}'); await ctx.close()
            # 2. 雨夜 19:30 抽到 ambient「廊下听雨」→ 炉边版本
            ctx, pg, errs, entered, st = await cross(b, '2026-12-24', .8, dango)
            print(f'{style} 12/24 ambient：{st["scene"]} | {st["log"]}')
            check(st['rigged'] == 1 and st['pose'] == 'rest' and st['scene'] == HEARTH_RAIN and HEARTH_RAIN in st['log'],
                  f'{style}：雨夜 ambient 写入的字幕与日志都是炉边版本')
            check('廊下' not in st['scene'] + st['log'] and '猫' not in st['scene'], f'{style}：不再写廊下，也不声称猫在场')
            check(st['cast'] == ['robata/sit', 'robata/sit'] and not errs, f'{style}：两人围炉，无页面报错 {errs[:2]}'); await ctx.close()
            # 4. 21:00 照旧进寝所
            ctx, pg, errs, entered, st = await cross(b, '2026-12-24', None, dango, hh='20:59:50', run=15000,
                                                      before="()=>{s.pose='hug'}")
            check(st['minutes'] >= 1260 and all(c.startswith('bedroom/') for c in st['cast']) and not errs,
                  f'{style}：雨夜走过 21:00，两人都进寝所 {st["cast"]}'); await ctx.close()
            # 5. 晴夜对照
            ctx, pg, errs, entered, st = await cross(b, '2026-12-23', .1, dango)
            print(f'{style} 12/23 晴夜 hug：{st}')
            check(st['weather'] == 'clear' and st['rigged'] == 1 and st['pose'] == 'hug' and not st['we'],
                  f'{style}：12/23 晴夜抽到 hug 时 winterEvening() 为假（维持旧逻辑）')
            check(st['cast'] != ['robata/sit', 'robata/sit'] and not errs, f'{style}：晴夜 hug 不投影到炉端 {st["cast"]}，无页面报错 {errs[:2]}')
            await ctx.close()
        await b.close()
    print('robata-amayo：' + ('全部通过' if not fails else f'{fails} 项失败'))
    sys.exit(1 if fails else 0)

asyncio.run(main())

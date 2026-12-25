# 运行：python3 tests/ordinary-daylight.py   （需要 playwright 和 chromium）
# 日暮れの小事（Claude，2026-12-25）：#338 的真实浏览器回归。
# #338（GPT）让明确写着晒太阳/午睡的 playful 牌在无日照时退回牌堆底，quiet[3] 夜里改成「坐近」版本。
# 这里在真实 Chromium 里走过真实的 slot（advance → choose 整条包装链），只在那一次 choose 里按顺序固定 Math.random：
#   1. 2026-12-23 晴夜 / 12-24 雨夜 19:30：quiet 分支抽到 quiet[3] → 字幕与日志不写「晒太阳」，是坐近版本；
#   2. 同两夜 19:30：playful 牌堆顶是 10（拉哥哥去晒太阳）→ 不写晒太阳，牌退回牌堆底，没有被消耗；
#   3. 对照：2026-12-23 晴天 14:30（日高为正）：quiet[3] 与 playful[10] 照旧出现原句，牌被消耗。
#      注意：白天 7–19 时 SanjoLife 可见、又不 lifeBlocked 时，旧 choose 不会运行（index.html 的 originalChoose 包装）；
#      所以白天对照只在那一次 choose 里把 SanjoLife.visible 临时置假（模拟节日等 lifeBlocked 的白天），
#      并把 longStories 标成今天已看过，免得长故事抽签消耗随机数；
#      夜里 19:30 的 1、2 不做这些替换。
#   4. 全程无页面报错。
# 只在那一次 choose 里替换 Math.random，之后立即还原；每次全新的浏览器上下文，不保留存档。
# 负对照（手工）：把 index.html 里 ordinaryDayOnly 改成恒 return false，1、2 会失败。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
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

SUN = '晒太阳'
# 下一次 choose 里 Math.random 依次返回 seq（用完后返回 .9），并先把牌堆设成 deck
RIG = '''([seq,deck,day])=>{s.deck=deck.slice();if(day)longStories.forEach(x=>s.storySeen[x.title]=s.day);
  const C=choose;choose=function(){const R=Math.random,V=SanjoLife.visible,q=seq.slice();Math.random=()=>q.length?q.shift():.9;
  if(day)SanjoLife.visible=()=>false;
  try{C()}finally{Math.random=R;SanjoLife.visible=V;choose=C;window.__rigged=(window.__rigged||0)+1}}}'''
STATE = '''()=>{const g=garden();return {scene:s.scene[1],log:s.log[0]||'',deck:s.deck.slice(-3),pose:s.pose,lunar:lunarDay(),
  weather:g.weather.kind,alt:Math.round(g.sun?.alt??-99),period:g.period,minutes:g.minutes,rigged:window.__rigged||0}}'''
QUIET3 = [.35, .8, .8]   # r=.35 → quiet 分支；第二次 ≥.5 → quiet[3]
PLAY = [.6]              # r=.6 → 走到 playful 牌堆

async def slot(b, at, seq, deck, day=False):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=at)
    await pg.goto(URL); await pg.clock.run_for(2000)
    await pg.evaluate(RIG, [seq, deck, day])
    await pg.clock.run_for(20000); await pg.wait_for_timeout(500)
    st = await pg.evaluate(STATE); await ctx.close()
    return st, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for date, kind in (('2026-12-23', '晴夜'), ('2026-12-24', '雨夜')):
            st, errs = await slot(b, f'{date}T19:29:50+09:00', QUIET3, [0, 10])
            print(f'{kind} quiet[3]：{st}')
            check(st['rigged'] == 1 and st['lunar'] != 19 and st['alt'] < 0, f'{kind}：走过 19:30，那次 choose 已执行，日在地平线下')
            check(SUN not in st['scene'] + st['log'] and st['scene'] == '直义放下书，主动拉哥哥到身边坐下。' and st['scene'] in st['log'],
                  f'{kind}：quiet[3] 字幕与日志是坐近版本')
            check(not errs, f'{kind}：无页面报错 {errs[:2]}')
            st, errs = await slot(b, f'{date}T19:29:50+09:00', PLAY, [0, 10])
            print(f'{kind} playful[10]：{st}')
            check(st['rigged'] == 1 and SUN not in st['scene'] + st['log'] and st['pose'] == 'rest', f'{kind}：playful[10] 不写晒太阳，pose=rest')
            check(st['deck'][:2] == [10, 0], f'{kind}：牌 10 退回牌堆底，没有消耗 {st["deck"]}')
            check(not errs, f'{kind}：无页面报错 {errs[:2]}')
        st, errs = await slot(b, '2026-12-23T14:29:50+09:00', QUIET3, [0, 10], True)
        print(f'晴天 quiet[3]：{st}')
        check(st['rigged'] == 1 and st['weather'] == 'clear' and st['alt'] > 0, '晴天 14:30：那次 choose 已执行，晴且日高为正')
        check(st['scene'] == '直义放下书，主动拉哥哥到身边晒太阳。', '晴天 14:30：quiet[3] 保留原句')
        st2, errs2 = await slot(b, '2026-12-23T14:29:50+09:00', PLAY, [0, 10], True)
        print(f'晴天 playful[10]：{st2}')
        check(st2['rigged'] == 1 and SUN in st2['scene'] and st2['deck'] == [0], '晴天 14:30：playful[10] 原句出现，牌被消耗')
        check(not errs and not errs2, f'晴天：无页面报错 {(errs + errs2)[:2]}')
        await b.close()
    print('ordinary-daylight：' + ('全部通过' if not fails else f'{fails} 项失败'))
    sys.exit(1 if fails else 0)

asyncio.run(main())

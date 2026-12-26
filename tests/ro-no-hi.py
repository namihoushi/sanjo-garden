# 运行：python3 tests/ro-no-hi.py   （需要 playwright 和 chromium）
# 炉の火を見る（Claude，2026-12-26，复核 #395）：炉端三条对白（gpt-hearth-embers-color / -warmth / -time）带 needs:'hearth-lit'，
# 要求两人真的被画在炉端、醒着、且 map-light 的 rohi() 有明火。在真实浏览器里按真实时钟打开页面，把尊氏、直义的当前活动都设成
# hearth/active/robata，再用 index 里真正的 SanjoMountainModel.cast、SanjoMapLight.rohi 和 SanjoChat.fits 检查：
#   1. 冬季晴天 10:00、14:00：两人 robata/sit，fire 1，三条都可以开；
#   2. 冬季黄昏 16:50（两个日子）：山居图把两人画在廊下（黄昏赏景），fire 0，三条都不开——活动名义上是 hearth 也不行；
#   3. 冬季 17:10（night）：两人在炉端、有火，但 period 不在 periods 里，不开；
#   4. 春季 4 月（炉塞ぎ之后）：在炉端也没有火，不开；
#   5. 冬季 14:00 直义离开（s.away.tada）：不开。
# 全程无页面报错。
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

SET = '''(away)=>{const L=s.livingHistory;for(const w of ['尊氏','直义'])
  L.actors[w]=Object.assign({},L.actors[w]||{},{id:'hearth',name:'围炉烤火',scene:'robata',status:'active'});
  s.away=away?{tada:true}:{};paint();}'''
LOOK = '''()=>{const c=Object.assign({},SanjoChat.ctx(),{scene:'robata'}),g=c.g,cast=SanjoMountainModel.cast(s,g);
  const T=SanjoChatTopics.filter(t=>t.when?.needs==='hearth-lit');
  return {period:g.period,n:T.length,cast:cast.filter(p=>p.id==='bro'||p.id==='tada').map(p=>p.zone+'/'+p.pose).join(','),
    fire:SanjoMapLight.rohi(g,cast).fire,fit:T.map(t=>SanjoChat.fits(t,c,true))}}'''

async def visit(b, t, away=False):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=t)
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate(SET, away); await pg.clock.run_for(1500)
    info = await pg.evaluate(LOOK)
    await ctx.close()
    print(f'  {t}{" (直义离开)" if away else ""}：', info)
    check(not errs, '无页面报错 ' + str(errs))
    return info

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for t in ['2026-12-28T10:00:00+09:00', '2026-12-28T14:00:00+09:00']:
            i = await visit(b, t)
            check(i['n'] == 3, '三条 hearth-lit 对白都在语料里')
            check(i['cast'] == 'robata/sit,robata/sit' and i['fire'] == 1, f'白天两人在炉端、有明火（{i["cast"]}，fire {i["fire"]}）')
            check(all(i['fit']), f'三条都可以开（{i["fit"]}）')
        for t in ['2026-12-28T16:50:00+09:00', '2027-01-20T16:45:00+09:00']:
            i = await visit(b, t)
            check(i['period'] == 'dusk', f'是黄昏（{i["period"]}）')
            check('robata' not in i['cast'] and i['fire'] == 0, f'黄昏两人被画在炉端以外、无明火（{i["cast"]}）')
            check(not any(i['fit']), f'三条都不开（{i["fit"]}）')
        i = await visit(b, '2026-12-28T17:10:00+09:00')
        check(i['period'] == 'night' and i['fire'] == 1 and not any(i['fit']), f'夜里有火但不在时段内，不开（{i["period"]}，{i["fit"]}）')
        i = await visit(b, '2027-04-10T14:00:00+09:00')
        check(i['fire'] == 0 and not any(i['fit']), f'炉塞ぎ之后无火，不开（fire {i["fire"]}，{i["fit"]}）')
        i = await visit(b, '2026-12-28T14:00:00+09:00', away=True)
        check(not any(i['fit']), f'直义离开时不开（{i["fit"]}）')
        await b.close()
    print('ro-no-hi：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

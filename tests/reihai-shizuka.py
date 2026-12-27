# 运行：python3 tests/reihai-shizuka.py [输出目录]   （需要 playwright 和 chromium）
# 礼毕稍坐（Claude，2026-12-27，复核 #417）：小佛堂行持的最后 30 游戏秒（age 870000–899999），
# 礼毕低首之后放下双手、静坐片刻。真实浏览器正式页，绘卷和团子两种画风各验：
#   · age 800000：低首（data-action 不变，#bro 有合掌 data-gassho，堂内字幕「低首一礼」）；
#   · age 875000 / 895000：没有合掌、不低首，堂内字幕「礼毕，放下双手，静坐片刻。」，人物不跳位；
#   · 这段时间仍是静默：兄弟不会开始闲谈（chat-engine 的 shrineQuiet，点人物也不开口）；
#   · 无页面报错。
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
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="shrine"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='进入小佛堂');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
# 两人在同一格开始各自的行持；格起点由当前 simMs 决定，age = simMs - slot*SLOT
SET = '''()=>{manual=Date.now()+600000;s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;delete h.invitation;
  const slot=Math.floor(simMs()/SanjoLife.SLOT);h.cursor=slot;
  for(const [who,rite] of [['尊氏','lamp'],['直义','bloom']])
    h.actors[who]={status:'active',id:'incense',scene:'shrine',rite,riteSlot:slot,since:slot,until:slot+1};
  paint();return simMs()-slot*SanjoLife.SLOT}'''
INFO = r'''()=>{const o=id=>{const e=document.getElementById(id);if(!e)return null;const r=e.getBoundingClientRect();
    return {gassho:!!e.querySelector('[data-gassho]'),box:[Math.round(r.x),Math.round(r.y+r.height)],
      tf:(e.querySelector('[transform^="rotate"]')||{}).getAttribute?.('transform')||''}};
  return {bro:o('bro'),tada:o('tada'),hall:document.querySelector('#hallPractice')?.textContent||'',
    chat:document.getElementById('dialog')?.nextElementSibling?.textContent||''}}'''

async def run(b, dango):
    tag = '团子' if dango else '绘卷'
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    # 2027-01-10 12:00 JST 是格起点；先在 12:13:00 进堂（age 780000 左右）
    await pg.clock.install(time='2027-01-10T12:12:58+09:00')
    await pg.goto(URL); await pg.clock.run_for(1500)
    check(await pg.evaluate(ENTER) == 'shrine', tag + ' 进入小佛堂')
    res = {}
    for target in (800, 875, 895):
        age = await pg.evaluate(SET)
        await pg.clock.run_for(int(target * 1000 - age))
        age = await pg.evaluate(SET); await pg.clock.run_for(400)
        r = await pg.evaluate(INFO); r['age'] = age; res[target] = r
        if OUT:
            os.makedirs(OUT, exist_ok=True)
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'reihai-{"dango" if dango else "emaki"}-{target}.png'))
    a, q1, q2 = res[800], res[875], res[895]
    print(' ', tag, {k: (v['age'], v['bro'], v['hall'][:30]) for k, v in res.items()})
    check(799000 <= a['age'] < 801000 and 874000 <= q1['age'] < 876000 and 894000 <= q2['age'] < 896000, tag + ' 时刻正确')
    check(a['bro']['gassho'] and '低首' in a['hall'], tag + ' 800：低首合掌')
    for k, q in ((875, q1), (895, q2)):
        check(not q['bro']['gassho'] and not q['tada']['gassho'], f'{tag} {k}：两人放下双手')
        check('静坐片刻' in q['hall'], f'{tag} {k}：堂内字幕')
        # 低首时人偶整体前倾，包围盒左缘会变；只比底边（坐的位置），以及 875/895 两刻完全一致
        check(abs(q['bro']['box'][1] - a['bro']['box'][1]) <= 8 and abs(q['tada']['box'][1] - a['tada']['box'][1]) <= 8, f'{tag} {k}：两人坐处不跳')
    check(q1['bro']['box'] == q2['bro']['box'] and q1['tada']['box'] == q2['tada']['box'], tag + ' 静坐期间人物不动')
    # 静默：闲谈不开始，点人物也不开口
    quiet = await pg.evaluate('''()=>{const c=SanjoChat.ctx();return SanjoChatTopics.filter(t=>SanjoChat.fits(t,c,true)).length}''')
    check(quiet == 0, f'{tag} 礼毕稍坐时没有可开始的闲谈（{quiet}）')
    check(await pg.evaluate("SanjoChat.poke('直義')") is False, tag + ' 点直义不开口')
    check(not errs, tag + ' 无页面报错 ' + ';'.join(errs[:2]))
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for dango in (False, True): await run(b, dango)
        await b.close()
    print('reihai-shizuka', 'OK' if not fails else f'{fails} NG')
    sys.exit(1 if fails else 0)
asyncio.run(main())

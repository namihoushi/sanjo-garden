# 运行：python3 tests/robata-neko.py [输出目录]   （需要 playwright 和 chromium）
# 冬の炉端猫（Claude，2026-12-24）：#318 / #321 的真实浏览器回归。
# #318 的话题要求猫真的画在炉端睡着，但当时夜里猫一律在廊下，单元测试全绿而游戏里放不出来；
# #321 让雨雪冬夜 21:00 前按 JST 日确定性地选择炉边睡眠（阈值 .78），并让实时房间按真实 cat.scene 画猫。
# 天气由日期确定，所以这里固定几个晚上，在真实 Chromium 里从山居图「进入炉端」检查：
#   1. 炉端夜（2026-12-31 雨、2027-01-21 雨、2027-02-11 雪）19:37：garden.cat.scene==='robata'，
#      猫 rig 不透明、画在原锚点 (632,412)，同侧坐席照常（直义第三席 704,350），hearthNeighborCat() 为真，
#      #318 两个话题 SanjoChat.fits 为真；绘卷、团子两种画风都看；
#   2. 对照夜（2026-12-24 雨，当天抽到廊下）：猫不画、hearthNeighborCat() 为假、话题不合资格；
#   3. 资格消失：返回山居全图后、19:45 收席后都为假；21:00 以后猫回廊下，炉端不再画猫；
#   4. 自然抽取：三个炉端夜依次从 19:30 起逐 2 秒走到 19:44:30，有一晚字幕里真的出现「猫はよく眠っておりますね」，
#      出现后立刻返回山居全图，后续句子不再出现（话题被中断）；
#   5. 21:00 切换那一刻猫的 scene 与资格即时改变，画面只在原锚点 (632,412) 停留 0.6 秒淡出，之后不再画；
#   6. 全程无页面报错。
# 负对照：把 life.js 的 warm 判断改回 false（夜里猫一律廊下），1、4 会失败。
# 只读：每次全新的浏览器上下文，不保留存档。给了输出目录就存炉端夜的截图。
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

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="robata"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='进入炉端');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
LEAVE = "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent==='返回山居全图');if(b)b.click();return !!b})()"
STATE = '''()=>{const c=document.getElementById('cat'),fg=c&&c.querySelector('.figure-ground');
  const seat=id=>{const e=document.getElementById(id),f=e&&e.querySelector('.figure-ground');return f?f.getAttribute('transform'):''};
  const topics=SanjoChatTopics.filter(t=>t.when&&t.when.needs==='hearth-neighbor-cat');
  return {scene:s.livingHistory.garden.cat.scene,op:c?getComputedStyle(c).opacity:'',at:fg?fg.getAttribute('transform'):'',
    tada:seat('tada'),nb:SanjoPresentation.hearthNeighborCat(),
    fits:topics.length===2&&topics.every(t=>SanjoChat.fits(t,SanjoChat.ctx(),true)),
    weather:garden().weather.kind}}'''
FADE = '''()=>{const c=document.getElementById('cat'),fg=c&&c.querySelector('.figure-ground');
  return {scene:s.livingHistory.garden.cat.scene,nb:SanjoPresentation.hearthNeighborCat(),op:getComputedStyle(c).opacity,
    pe:c.style.pointerEvents,at:fg?fg.getAttribute('transform'):'',
    anims:c.getAnimations({subtree:false}).filter(a=>a.playState==='running'&&a.effect.getKeyframes().some(k=>'opacity' in k)).map(a=>a.effect.getTiming().duration)}}'''
TXT = "()=>{const d=document.getElementById('dialog');return ((d.nextElementSibling&&d.nextElementSibling.textContent)||d.textContent).trim()}"
HEARTH = ('2026-12-31', '2027-01-21', '2027-02-11')
CONTROL = '2026-12-24'

async def page(b, when, dango):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=when)
    await pg.goto(URL); await pg.clock.run_for(2000)
    if dango: await pg.evaluate("document.querySelector('.mountain-zoom button').click()")
    entered = await pg.evaluate(ENTER)
    await pg.clock.run_for(4000)
    return ctx, pg, errs, entered

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            style = '团子' if dango else '绘卷'
            for date in HEARTH + (CONTROL,):
                ctx, pg, errs, entered = await page(b, f'{date}T19:37:00+09:00', dango)
                st = await pg.evaluate(STATE)
                if date == CONTROL:
                    check(entered == 'robata' and st['scene'] == 'veranda' and st['op'] == '0' and not st['nb'] and not st['fits'],
                          f'{style} {date}（{st["weather"]}，对照夜）：猫在廊下、炉端不画、不合资格 {st}')
                else:
                    check(entered == 'robata' and st['scene'] == 'robata' and st['op'] == '1' and
                          st['at'].startswith('translate(632 412)') and st['tada'].startswith('translate(704 350)'),
                          f'{style} {date}（{st["weather"]}）：猫睡在炉端 (632,412)，直义仍在第三席 {st["at"]} / {st["tada"]}')
                    check(st['nb'] and st['fits'], f'{style} {date}：hearthNeighborCat() 与 #318 两个话题都合资格')
                    if OUT and date == HEARTH[0]:
                        os.makedirs(OUT, exist_ok=True)
                        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'robata-neko-{"dango" if dango else "emaki"}.png'))
                    await pg.evaluate(LEAVE); await pg.clock.run_for(1000)
                    st2 = await pg.evaluate(STATE)
                    check(not st2['nb'] and not st2['fits'], f'{style} {date}：返回山居全图后不合资格')
                check(not errs, f'{style} {date}：无页面报错 {errs}')
                await ctx.close()
            # 19:45 收席、21:00 回廊下
            ctx, pg, errs, _ = await page(b, f'{HEARTH[0]}T19:44:30+09:00', dango)
            await pg.clock.run_for(40000)
            st = await pg.evaluate(STATE)
            check(st['scene'] == 'robata' and not st['nb'] and not st['fits'], f'{style} 19:45 收席后：猫还在炉端，但话题不合资格')
            await pg.clock.fast_forward((21 * 60 - (19 * 60 + 45)) * 60000 + 30000); await pg.clock.run_for(4000)
            st = await pg.evaluate(STATE)
            check(st['scene'] == 'veranda' and st['op'] == '0', f'{style} 21:00 以后：猫回廊下，炉端不再画猫 {st["scene"]}/{st["op"]}')
            check(not errs, f'{style} 收席/就寝：无页面报错 {errs}')
            await ctx.close()
            # 21:00 淡出（Claude，2026-12-25）：猫的 scene 与资格即时切换，只有画面在原锚点停留 0.6 秒淡出
            ctx, pg, errs, _ = await page(b, f'{HEARTH[0]}T20:59:50+09:00', dango)
            fade = None
            for i in range(30):
                await pg.clock.run_for(1000)
                fade = await pg.evaluate(FADE)
                if fade['scene'] == 'veranda': break
            check(fade and fade['scene'] == 'veranda' and not fade['nb'] and fade['anims'] == [600] and
                  fade['at'].startswith('translate(632 412)') and fade['pe'] == 'none',
                  f'{style} 21:00 切换那一刻：猫已回廊下、资格已关，画面在 (632,412) 做 0.6 秒淡出 {fade}')
            await pg.wait_for_timeout(900)
            fade = await pg.evaluate(FADE)
            check(fade['op'] == '0' and fade['anims'] == [], f'{style} 淡出结束：炉端不再画猫 {fade["op"]}')
            check(not errs, f'{style} 21:00 淡出：无页面报错 {errs}')
            await ctx.close()
        # 自然抽取与中断（绘卷）。话题抽签随语料增减而移动（#327 加了两条溪边话题后 12/31 当晚就没抽到），
        # 所以不写死某一晚：依次走三个炉端夜，只要有一晚自然出现即可，出现后立刻离开检查中断。
        heard = None; after = []; errs = []
        for date in HEARTH:
            ctx, pg, e, entered = await page(b, f'{date}T19:30:01+09:00', False)
            for i in range(430):
                await pg.clock.run_for(2000)
                tx = await pg.evaluate(TXT)
                if '猫はよく眠っておりますね' in tx:
                    heard = date + ' ' + await pg.evaluate("()=>new Date(Date.now()+9*3600e3).toISOString().slice(11,19)")
                    await pg.evaluate(LEAVE)
                    for j in range(15):
                        await pg.clock.run_for(2000); after.append(await pg.evaluate(TXT))
                    break
            errs += e
            await ctx.close()
            if heard: break
        check(heard is not None, f'自然抽取：炉端夜里字幕真的出现 #318 的话题（{heard} JST）')
        rest = ('わしらも、もう少し静かに', '子守唄', '答えてはくれますまい', 'ええ。 /', 'そうじゃな')
        check(heard is not None and not any(k in t for t in after for k in rest), '返回山居全图后，#318 后续句子不再出现')
        check(not errs, f'自然抽取：无页面报错 {errs}')
        await b.close()
    print('robata-neko：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

# 运行：python3 tests/study-paint-hand.py [输出目录]   （需要 playwright 和 chromium）
# 地藏的手（Claude，2026-12-31）：gpt-study-jizo-hand-now 第三句，尊氏举起的画纸上画的是托宝珠的手，
# 不是 gpt-study-paint-question-now 那张脸。绘卷、团子两种画风都测：
#   1. 书斋 4/10 10:00，只设定两人的活动（尊氏 jizo、直义 reading）并把话题池临时限为这一支，自然进入书斋；
#   2. 第三句时画纸在页面上，画的是 SanjoStudySheets.hand；第四句开始后收起；
#   3. 对照：gpt-study-paint-question-now 仍然画脸；
#   4. 全程无页面报错。只读：全新浏览器上下文，阻止 Service Worker，不保留存档。给了输出目录就存截图。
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

SETUP = '''(id)=>{const h=s.livingHistory,slot=Math.floor(simMs()/SanjoLife.SLOT);
  h.actors['尊氏']={...h.actors['尊氏'],id:'jizo',scene:'study',status:'active',intent:'project',since:slot,until:slot+4};
  h.actors['直义']={...h.actors['直义'],id:'reading',scene:'study',status:'active',intent:'project',since:slot,until:slot+4};
  const t=SanjoChatTopics.find(x=>x.id===id);SanjoChatTopics.length=0;SanjoChatTopics.push(t);paint();return !!t}'''
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="study"]');if(!r)return false;
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);if(!b)return false;b.click();return true})()'''
SAMPLE = '''()=>{const el=document.querySelector('#bro [data-study-paint-show]'),line=document.getElementById('dialog').nextElementSibling.textContent;
  const paths=el?[...el.querySelectorAll('path')].map(p=>p.getAttribute('d')):[];
  return {line,scene:document.querySelector('main > svg').dataset.scene,cue:SanjoChat.studyPaintShow(),shown:!!el,
    paths,hand:paths.includes(SanjoStudySheets.hand),face:paths.some(d=>/^M-10 -2Q-13 -15|^M32 -50Q30 -62/.test(d||''))}}'''

async def run(b, dango, tid, after):
  # 书斋里还有别的对话来源（生活对白等）会先开口；等不到这一支就换一个全新上下文再试，最多 4 次
  for attempt in range(4):
      ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
      if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
      pg = await ctx.new_page(); errs = []
      pg.on('pageerror', lambda e: errs.append(str(e)))
      await pg.clock.install(time='2027-04-10T10:00:00+09:00')
      await pg.goto(URL); await pg.clock.run_for(3000)
      ok = await pg.evaluate(SETUP, tid) and await pg.evaluate(ENTER)  # 从山居图点书斋进去（和玩家一样，跟随实况）
      await pg.clock.run_for(2500); await pg.wait_for_timeout(2200); await pg.evaluate('paint()')
      # 不调 SanjoChat.force()：话题池只剩这一支，等 tick 自己开口（进门时的场景对白先播完）。
      # force 会把 talking 置为 false，和已经排好的计时器、进门对白抢同一个字幕框，结果不稳定。
      rows, shot = [], False
      for i in range(700):
          await pg.evaluate('paint()')
          r = await pg.evaluate(SAMPLE)
          if r['line'] and (not rows or rows[-1]['line'] != r['line'] or rows[-1]['shown'] != r['shown']): rows.append(r)
          if r['shown'] and OUT and not shot:
              os.makedirs(OUT, exist_ok=True); shot = True
              await pg.wait_for_timeout(300)
              await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'{tid}-{"dango" if dango else "emaki"}.png'))
          if after in r['line']: break
          await pg.clock.run_for(200)
      await ctx.close()
      if any(after in x['line'] for x in rows): break
  return ok, rows, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        errors = []
        for dango in (False, True):
            style = '团子' if dango else '绘卷'
            ok, rows, errs = await run(b, dango, 'gpt-study-jizo-hand-now', '手だけでも'); errors += errs
            if os.environ.get('DBG'): print(rows)
            shown = [r for r in rows if r['shown']]
            check(ok and any('地蔵の手の描きよう' in r['line'] and r['scene'] == 'study' for r in rows), f'{style}：书斋里开始了地藏之手')
            check(shown and all(r['hand'] and not r['face'] and r['cue'] == 'hand' for r in shown) and all('指を少し曲げる' in r['line'] for r in shown),
                  f'{style}：第三句「指を少し曲げる…」时画纸上是托宝珠的手，不是脸')
            check(any('手だけでも' in r['line'] and not r['shown'] for r in rows), f'{style}：第四句开始后画纸收起')
            ok, rows, errs = await run(b, dango, 'gpt-study-paint-question-now', 'まぶたばかりでなく'); errors += errs
            if os.environ.get('DBG'): print([r for r in rows if r['shown']][:1])
            shown = [r for r in rows if r['shown']]
            check(shown and all('目を伏せて' in r['line'] for r in shown) and all(r['face'] and not r['hand'] and r['cue'] is True for r in shown), f'{style}：对照 paint-question 仍然画脸')
        check(not errors, f'全程无页面报错 {errors[:2]}')
        await b.close()
    print('NG' if fails else 'OK', f'({fails} 项失败)' if fails else '')
    sys.exit(1 if fails else 0)
asyncio.run(main())

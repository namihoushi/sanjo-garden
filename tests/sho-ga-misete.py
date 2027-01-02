# 运行：python3 tests/sho-ga-misete.py [截图目录]   （需要 playwright 和 chromium）
# 复核 #608「絵を見せてください」/ #610「書を見せてくれ」（Claude，2027-01-02）：书斋里尊氏画地藏、直义读书时，
# 由开口的人轻触发起对话，绘卷、团子两种画风各跑一遍，逐 250 ms 记录：
#   1. 字幕依次是该话题的三句（日文 / 中文），没有串到别的话题；
#   2. 「接受」分支（-now）：第二句开始后画面上出现已有的举画（尊氏，[data-study-paint-show]）或
#      举书（直义，[data-study-book-show]），至少 1 s，只出现在第二句及其后 1.25 s 以内（画面约每秒刷新一次）；
#      举起的是正确的人，另一人不举；
#   3. 「暂缓」分支（-later）：全程不举画、不举书；
#   4. 绘卷「接受」举书时，书伸出去、转向尊氏（书心离直义身体中心 ≥34，转角 20–32°；负对照：本次改动前书平举在胸前，29.9 / 无转角，不通过）；
#   5. 全程无页面报错。
# 只看显示，不存档（每次全新浏览器上下文）。随机数用固定种子。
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

SEEDED = '''(()=>{let a=13579;Math.random=function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);
  t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};})()'''
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="study"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>/进入|近看/.test(x.textContent));
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
PUT = '''()=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);
  s.away={};s.story=null;s.storyCaption='';delete h.invitation;s.chatSeen={};
  h.actors['尊氏']={id:'jizo',name:'画地藏',scene:'study',status:'active',since:now,until:now+99,intent:'project'};
  h.actors['直义']={id:'reading',name:'读书',scene:'study',status:'active',since:now,until:now+99,intent:'project'};
  h.garden.cat={action:'sleep',scene:'veranda',changed:now};delete h.quiet?.cat;
  SanjoPresentation.openScene('study',{follow:true});paint();}'''
# 举书的朝向（Claude，2027-01-02）：书伸向尊氏、书页转向他。量书（不含手臂）的中心相对直义身体中心往尊氏那边的距离（舞台坐标），
# 和绘卷里书的转角（data-study-book-turn，正 = 顺时针，书页转向右边的人）。
BOOK_FN = '''const book=()=>{const g=document.querySelector('#tada [data-study-book-show]'),t=document.getElementById('tada'),b=document.getElementById('bro');
  if(!g||!t||!b)return null;const m=document.querySelector('main > svg').getScreenCTM().inverse();
  const cx=n=>{const r=n.getBoundingClientRect();return new DOMPoint(r.x+r.width/2,r.y+r.height/2).matrixTransform(m)};
  const books=[...g.querySelectorAll('path')].filter(p=>(p.getAttribute('d')||'').startsWith('M-27 -8'));
  const body=t.querySelector('.figure-ground')||t,bro=b.querySelector('.figure-ground')||b;
  const dir=Math.sign(cx(bro).x-cx(body).x),bk=books[0]?cx(books[0]):null;
  return {toward:bk?+((bk.x-cx(body).x)*dir).toFixed(1):null,turn:g.hasAttribute('data-study-book-turn')?+g.getAttribute('data-study-book-turn')*dir:null}};'''
LOOK = '''()=>{'''+BOOK_FN+'''const d=document.getElementById('dialog'),box=d?.nextElementSibling;
  const has=(id,sel)=>!!document.getElementById(id)?.querySelector(sel);
  return {line:box?.textContent||'',
    broPaint:has('bro','[data-study-paint-show]'),tadaPaint:has('tada','[data-study-paint-show]'),
    broBook:has('bro','[data-study-book-show]'),tadaBook:has('tada','[data-study-book-show]'),book:book()}}'''

CASES = [
    ('gpt-study-paint-request-now', '直義', 'broPaint'),
    ('gpt-study-paint-request-later', '直義', None),
    ('gpt-study-book-request-now', '尊氏', 'tadaBook'),
    ('gpt-study-book-request-later', '尊氏', None),
]
SHOWS = ('broPaint', 'tadaPaint', 'broBook', 'tadaBook')

async def run(b, dango, topic_id, opener, show):
    tag = ('团子' if dango else '绘卷') + '·' + topic_id
    ctx = await b.new_context(viewport={'width': 950, 'height': 1040}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    await ctx.add_init_script(SEEDED)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-03-13T10:02:20+09:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.evaluate(f"()=>{{window.SanjoChatTopics.splice(0,1e9,...window.SanjoChatTopics.filter(t=>t.id==='{topic_id}'))}}")
    entered = await pg.evaluate(ENTER)
    for _ in range(120):
        await pg.clock.run_for(500)
        if not await pg.evaluate("()=>document.getElementById('dialog')?.nextElementSibling?.textContent||''"): break
    await pg.evaluate(PUT); await pg.clock.run_for(1500)
    beats = await pg.evaluate(f"()=>SanjoChatTopics.find(t=>t.id==='{topic_id}').beats")
    other = '直義' if opener == '尊氏' else '尊氏'
    lines = [f"{opener if bt['who'] == 'A' else other} · {bt['ja']} / {bt['zh']}" for bt in beats]
    fits = await pg.evaluate(f"()=>{{const t=SanjoChatTopics.find(t=>t.id==='{topic_id}');return SanjoChat.fits(t,SanjoChat.ctx())}}")
    check(entered == 'study' and fits, f'{tag} 进入书斋（{entered}），话题此刻合门禁')
    poked = await pg.evaluate(f"()=>SanjoChat.poke('{opener}')")
    check(poked, f'{tag} 轻触{opener}发起对话')
    seen, rows, shot = [], [], False
    for i in range(160):
        q = await pg.evaluate(LOOK)
        if q['line'] and (not seen or seen[-1] != q['line']): seen.append(q['line'])
        rows.append(q)
        if OUT and show and not shot and q[show]:
            await pg.clock.run_for(500)
            os.makedirs(OUT, exist_ok=True)
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'sho-ga-misete-{"dango" if dango else "emaki"}-{show}.png'))
            shot = True
        await pg.clock.run_for(250)
    check(seen == lines, f'{tag} 字幕依次是三句：{len(seen)} 段' + ('' if seen == lines else f' {seen}'))
    if show:
        shown = [i for i, q in enumerate(rows) if q[show]]
        second = [i for i, q in enumerate(rows) if q['line'] == lines[1]]
        inside = bool(second) and all(second[0] <= i <= second[-1] + 5 for i in shown)
        check(len(shown) >= 4 and inside, f'{tag} {show} 出现 {len(shown)} 格，都在第二句期间或刚结束后')
        check(not any(q[k] for q in rows for k in SHOWS if k != show), f'{tag} 只有该举的人举起，另一人不举')
        if show == 'tadaBook':
            books = [q['book'] for q in rows if q[show] and q['book']]
            print('    书的位置', books[:1])
            if not dango:
                check(books and all(x["toward"] >= 34 and x['turn'] is not None and 20 <= x['turn'] <= 32 for x in books),
                      f'{tag} 绘卷：书伸向尊氏（书心离直义身体中心 ≥34，往尊氏一侧）并转向他（转角 20–32°）')
    else:
        check(not any(q[k] for q in rows for k in SHOWS), f'{tag} 暂缓：全程不举画、不举书')
    check(not errs, f'{tag} 无页面报错 {errs[:2]}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            for case in CASES:
                await run(b, dango, *case)
        await b.close()
    print('sho-ga-misete：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

# 运行：python3 tests/neko-chawan.py [截图目录]   （需要 playwright 和 chromium）
# 复核 #597 茶と猫の遊び / #605 茶碗と猫（Claude，2027-01-01）：廊下里一人喝茶、一人歇息，猫真实在扑跃时，
# 由喝茶的人轻触发起对话（尊氏喝茶 → gpt-tea-pounce-bro；直义喝茶 → gpt-tea-pounce-tada），
# 绘卷、团子两种画风各跑一遍，逐 250 ms 记录：
#   1. 字幕依次是该话题的三句（日文 / 中文），没有串到别的话题；
#   2. 第三句开始后 SanjoChat.spokenSmile() 指向说话的人，约 2.2 s 后结束；
#   3. 画面上说话的人露出已有的笑脸（绘卷 = 笑口 path 显示；团子 = 笑眼弧），至少 0.75 s，
#      只在 cue 期间或结束后 1.25 s 以内（画面约每秒刷新一次）；另一人始终不笑；
#   4. 喝茶的人一直是 tea 姿势（茶碗不离手），茶盆上只剩歇息那人的碗（#604）；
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

SEEDED = '''(()=>{let a=24680;Math.random=function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);
  t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};})()'''
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''
PUT = '''([bro,tada])=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);
  s.away={};s.story=null;s.storyCaption='';delete h.invitation;s.chatSeen={};
  const name={tea:'饮茶',rest:'歇息'};
  h.actors['尊氏']={id:bro,name:name[bro],scene:'veranda',status:'active',since:now,until:now+99,intent:'rest'};
  h.actors['直义']={id:tada,name:name[tada],scene:'veranda',status:'active',since:now+1,until:now+99,intent:'rest'};
  delete h.quiet?.cat;h.garden.cat={action:'pounce',scene:'veranda',changed:now};
  SanjoPresentation.openScene('veranda',{follow:true});paint();}'''
# 猫在这段时间里保持扑跃（不让作息把它换成别的动作，只为看显示）
HOLD = '''()=>{const c=s.livingHistory.garden.cat;c.action='pounce';c.scene='veranda';}'''
LOOK = '''(dango)=>{const d=document.getElementById('dialog'),box=d?.nextElementSibling;
  const out={line:box?.textContent||'',smile:SanjoChat.spokenSmile(),
    bowls:[...document.querySelectorAll('#stageFurniture [data-tray-bowl]')].map(n=>n.dataset.trayBowl).sort().join(',')};
  for(const id of ['bro','tada']){const g=document.getElementById(id);
    out[id+'Pose']=SanjoStageModel.layout('veranda',s,{browse:false}).people?.find(p=>p.id===id)?.pose||'';
    if(dango)out[id+'Smile']=!!g&&g.innerHTML.includes(id==='bro'?'M399 161q14 15 30 0':'M267 182q17 13 35 0');
    else{const sm=g?.querySelector(id==='bro'?'path[d^="M451 267"]':'path[d^="M342 267"]');
      out[id+'Smile']=!!sm&&getComputedStyle(sm).display!=='none';}}
  return out}'''

async def run(b, dango, drinker):
    tag = ('团子' if dango else '绘卷') + '·' + ('尊氏' if drinker == 'bro' else '直义') + '喝茶'
    topic_id = 'gpt-tea-pounce-bro' if drinker == 'bro' else 'gpt-tea-pounce-tada'
    who = '尊氏' if drinker == 'bro' else '直義'
    rester = 'tada' if drinker == 'bro' else 'bro'
    ctx = await b.new_context(viewport={'width': 950, 'height': 1040}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    await ctx.add_init_script(SEEDED)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-05-10T10:02:20+09:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    # 只留这一个话题，保证轻触拿到的就是它（话题的门禁照常由 fits 判断）；先等已经在说的话说完
    await pg.evaluate(f"()=>{{window.SanjoChatTopics.splice(0,1e9,...window.SanjoChatTopics.filter(t=>t.id==='{topic_id}'))}}")
    await pg.evaluate(ENTER)
    for _ in range(120):
        await pg.clock.run_for(500)
        if not await pg.evaluate("()=>document.getElementById('dialog')?.nextElementSibling?.textContent||''"): break
    acts = ['tea', 'rest'] if drinker == 'bro' else ['rest', 'tea']
    await pg.evaluate(PUT, acts); await pg.clock.run_for(300)
    beats = await pg.evaluate(f"()=>SanjoChatTopics.find(t=>t.id==='{topic_id}').beats")
    names = [who if bt['who'] == 'A' else ('直義' if who == '尊氏' else '尊氏') for bt in beats]
    lines = [f"{n} · {bt['ja']} / {bt['zh']}" for n, bt in zip(names, beats)]
    fits = await pg.evaluate(f"()=>{{const t=SanjoChatTopics.find(t=>t.id==='{topic_id}');return SanjoChat.fits(t,SanjoChat.ctx())}}")
    check(fits, f'{tag} {topic_id} 在此刻合门禁')
    poked = await pg.evaluate(f"()=>SanjoChat.poke('{who}')")
    check(poked, f'{tag} 轻触发起对话')
    seen, smiles, shot = [], [], False
    for i in range(120):
        await pg.evaluate(HOLD)
        q = await pg.evaluate(LOOK, bool(dango))
        if q['line'] and (not seen or seen[-1] != q['line']): seen.append(q['line'])
        smiles.append(q)
        if OUT and not shot and q['smile'] and q[q['smile'] + 'Smile']:
            os.makedirs(OUT, exist_ok=True)
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'neko-chawan-{"dango" if dango else "emaki"}-{drinker}.png'))
            shot = True
        await pg.clock.run_for(250)
    check(seen == lines, f'{tag} 字幕依次是三句：{len(seen)} 段' + ('' if seen == lines else f' {seen}'))
    sp = [q for q in smiles if q['smile']]
    speaker = drinker if beats[2]['who'] == 'A' else rester
    check(sp and all(q['smile'] == speaker for q in sp) and all(q['line'] == lines[2] for q in sp),
          f'{tag} spokenSmile 只在第三句、指向说话的人（{speaker}），{len(sp)} 格')
    check(1500 <= len(sp) * 250 <= 2500, f'{tag} spokenSmile 持续约 2.2 s（{len(sp) * 250} ms）')
    # 画面按自己的节拍（约 1 s）刷新，所以笑脸比 cue 晚一点出现、晚一点收起：
    # 要求画面上至少有 3 格（0.75 s）笑脸，且都落在 cue 开始之后、结束后 1.25 s 以内。
    idx = [i for i, q in enumerate(smiles) if q['smile']]
    shown = [i for i, q in enumerate(smiles) if q[speaker + 'Smile']]
    inside = bool(idx) and all(idx[0] <= i <= idx[-1] + 5 for i in shown)
    check(len(shown) >= 3 and inside, f'{tag} 画面上说话的人露出笑脸 {len(shown)} 格，都在 cue 期间或刚结束后')
    other = rester if speaker == drinker else drinker
    check(not any(q[other + 'Smile'] for q in smiles), f'{tag} 另一人不跟着笑')
    check(all(q[drinker + 'Pose'] == 'tea' for q in smiles), f'{tag} 喝茶的人茶碗不离手（tea 姿势）')
    check(all(q['bowls'] == rester for q in smiles), f'{tag} 茶盆上只剩歇息那人的碗（{rester}）')
    check(not errs, f'{tag} 无页面报错 {errs[:2]}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            for drinker in ('bro', 'tada'):
                await run(b, dango, drinker)
        await b.close()
    print('neko-chawan：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

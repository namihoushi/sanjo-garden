# 运行：python3 tests/sode-hohoemi.py [输出目录]   （需要 playwright 和 chromium）
# 袖の微笑（#342 / #345）的画面回归（Claude，2026-12-25）。不替换 SanjoCompanionship，用真实的 current / quietSleeveSmile：
# 两人都在廊下 rest（独立歇息），在页面里换 livingHistory.seed，分别找到
#   A「12:00 有人拉袖子、12:01 接收者会微笑」的种子，B「12:00 拉袖子、12:01 不回应」的种子；
# 用和「到廊下近看」相同的跟随近景（openScene(…,{follow:true})），不是静态浏览。然后检查真实时钟下：
#   12:00:05  data-moment=sleeve，伸手的人加画大袖（added 不空），两人都不笑；
#   12:01:02  袖触已结束（#342 只占第 0 分钟）：两人回到各自坐姿（pose=sit、无 company、added 空、原袖在），位置和
#             袖触前独立歇息时相同；还没到 65 秒，没有人笑；
#   12:01:10  A：只有接收者笑（绘卷看 [data-play-smile]，团子看尊氏眼弧），伸手的人不笑；B：没人笑；姿势和位置不变；
#   12:01:30  83 秒以后笑容收起。
# 另外专门找一个「直义拉袖、尊氏微笑」的种子，团子画风也能看到尊氏的笑眼弧。
# 猫在场（garden.cat 在廊下 near，current 给 nearby）时，A 的结果相同，人仍不被猫挪位。
# 说话时笑容让位给口型，这里把对话框文字固定为空。存档里不出现 amused，无页面报错。给了输出目录就存 12:01:10 的截图。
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

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''
MUTE = '''()=>{const d=document.getElementById('dialog');
  for(const n of [d,d.nextElementSibling])Object.defineProperty(n,'textContent',{get:()=>'',set:()=>{},configurable:true})}'''
# want: true = 接收者微笑的种子，false = 不回应的种子；cat: 猫在廊下 near
SET = '''([want,cat,need])=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;
  const actor=id=>({id,scene:'veranda',status:'active',since:h.cursor,until:h.cursor+20});
  h.actors={'尊氏':actor('rest'),'直义':actor('rest')};delete h.invitation;
  h.garden.cat=cat?{scene:'veranda',action:'near',changed:h.cursor}:{scene:'x',action:'sleep'};
  const g=garden(),start={...g,minutes:g.minutes-g.minutes%15},next={...start,minutes:start.minutes+1};
  const slotMs=h.cursor*900000;let found=null,by=null,who=null;
  for(let i=0;i<6000&&!found;i++){h.seed='sode-hohoemi-'+i;
    const a=SanjoCompanionship.current(s,start);if(a?.kind!=='sleeve')continue;
    const w=SanjoCompanionship.quietSleeveSmile(s,next,slotMs+70000);
    if(!!w===want&&(!need||w===need)){found=h.seed;by=a.by;who=w}}
  SanjoPresentation.openScene('veranda',{follow:true});return {found,by,who,min:g.minutes,cursor:h.cursor===Math.floor(simMs()/900000)}}'''
LOOK = r'''()=>{const g=garden(),o={min:g.minutes,sec:Math.floor(simMs()/1000)%60,keys:!JSON.stringify(s).includes('amused')};
  const shown=(n,top)=>{for(;n&&n!==top;n=n.parentElement)if(getComputedStyle(n).display==='none')return false;return !!n};
  o.browsing=SanjoPresentation.browsing();o.moment=document.getElementById('companionshipLayer').dataset.moment||null;
  for(const id of ['bro','tada']){const a=document.getElementById(id),sm=a.querySelector('[data-play-smile]');
    const body=a.querySelector('.figure-ground').children[1],added=body.children[2];
    o[id]={smile:shown(sm,a),action:a.dataset.action,added:!!added.childNodes.length,
      company:added.dataset.company||null,
      ground:(a.querySelector('.figure-ground').getAttribute('transform')||'').match(/translate\(([-\d.]+) ([-\d.]+)\)/)?.slice(1).map(Number),
      eyes:a.innerHTML.includes(id==='bro'?'M399 161q14 15 30 0':'M267 182q17 13 35 0')}}
  return o}'''

def smiling(p, id, dango):
    # 团子画风只有尊氏有专门的笑眼弧；直义在团子里由团子自己画，这里只看绘卷笑口不叠上去
    if dango: return p['eyes'] if id == 'bro' else None
    return p['smile']

async def run(b, dango, want, cat, need=None):
    tag = ('团子' if dango else '绘卷') + ('·微笑' if want else '·不回应') + ('·猫在' if cat else '') + (f'·{need}笑' if need else '')
    ctx = await b.new_context(viewport={'width': 950, 'height': 1040}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-05-10T11:58:50+09:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('.mountain-roof[data-cover="veranda"]', state='attached'); await pg.evaluate(ENTER); await pg.evaluate(MUTE)
    await pg.clock.run_for(57000)          # → 约 11:59:49，在袖触 slot 前看独立歇息的位置
    await pg.evaluate('''()=>{const h=s.livingHistory;h.actors={'尊氏':{id:'rest',scene:'veranda',status:'active',since:h.cursor,until:h.cursor+20},
      '直义':{id:'rest',scene:'veranda',status:'active',since:h.cursor,until:h.cursor+20}};s.away={};paint()}''')
    await pg.wait_for_timeout(100)
    before = await pg.evaluate(LOOK)
    await pg.clock.run_for(16000)          # → 12:00:05
    r = await pg.evaluate(SET, [want, cat, need])
    check(r['found'] is not None and r['min'] == 720 and r['cursor'], f'{tag} 找到种子 {r}')
    if r['found'] is None:
        await ctx.close(); return
    by = r['by']; rec = 'tada' if by == 'bro' else 'bro'
    if want: check(r['who'] == rec, f'{tag} 微笑的是接收者 {rec}')
    seats = {id: before[id]['ground'] for id in ('bro', 'tada')}
    plan = [(0, 720, 'touch'), (57000, 721, 'settle'), (8000, 721, 'reply'), (20000, 721, 'after')]
    for step, m, phase in plan:
        await pg.clock.run_for(step); await pg.evaluate('paint()'); await pg.wait_for_timeout(150)
        i = await pg.evaluate(LOOK)
        check(i['min'] == m, f'{tag} {phase} 时刻 {i["min"]}:{i["sec"]:02d}')
        if phase == 'touch':
            check(i['moment'] == 'sleeve' and i[by]['added'], f'{tag} 12:00 袖触：moment={i["moment"]}，{by} 伸手')
        else:
            check(i['moment'] != 'sleeve', f'{tag} {phase} 袖触已结束 moment={i["moment"]}')
            for id in ('bro', 'tada'):
                p = i[id]
                check(p['action'] == before[id]['action'] and not p['added'] and not p['company'] and p['ground'] == seats[id],
                      f'{tag} {phase} {id} 回到独立坐姿 {p["action"]} {p["ground"]}（袖触前 {before[id]["action"]} {seats[id]}）')
        for id in ('bro', 'tada'):
            expect = want and phase == 'reply' and id == rec
            got = smiling(i[id], id, dango)
            if got is None:
                check(not i[id]['smile'], f'{tag} {phase} {id} 团子画风不叠绘卷笑口')
            else:
                check(got == expect, f'{tag} {phase} {id} {"笑" if expect else "不笑"}')
        check(i['keys'], f'{tag} {phase} 存档里没有笑容状态')
        if OUT and phase == 'reply':
            os.makedirs(OUT, exist_ok=True)
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'sode-hohoemi-{"dango" if dango else "emaki"}-{"smile" if want else "quiet"}{"-cat" if cat else ""}{"-"+need if need else ""}.png'))
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            await run(b, dango, True, False)
            await run(b, dango, False, False)
            await run(b, dango, True, True)
            await run(b, dango, True, False, 'bro')
        await b.close()
    print('sode-hohoemi: ' + ('全部通过' if not fails else f'{fails} 项失败'))
    sys.exit(1 if fails else 0)
asyncio.run(main())

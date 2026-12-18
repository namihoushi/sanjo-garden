# 运行：python3 tests/play-smile.py [输出目录]   （需要 playwright 和 chromium）
# 袖の笑み（#140）的画面回归（Claude，2026-12-18）。不替换 SanjoCompanionship，用真实的 current / afterPlay：
# 在页面里换 livingHistory.seed，找到一个「12:00 有人逗弄、12:01 另一人回敬」的种子，然后逐分钟检查
#   12:00 发起：两人都不笑；12:01 回敬、12:02 余韵：两人都笑；12:03、12:04：笑容收起，原来的嘴回来。
# 绘卷画风看 [data-play-smile] 和原嘴（circle #b5453a）是否显示（逐级看祖先的 display）；团子画风看绘卷的笑口不显示（团子自己画）
# 且尊氏脸上有 amused 时的眼弧。说话时（talker）笑容让位给口型，这里把对话框的文字固定为空，免得随机台词打断判断。
# 12:00、12:01 两人都坐在廊下的并坐位置（尊氏的活动是 look，平时站在庭中看花，2026-12-18 以前逗弄时会站到慧源身前）。
# 存档（s）里不出现 amused，无页面报错。给了输出目录就存 12:01 / 12:03 的近景截图。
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
SET = '''()=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;
  const actor=id=>({id,scene:'veranda',status:'active',since:h.cursor,until:h.cursor+20});
  h.actors={'尊氏':actor('look'),'直义':actor('rest')};h.garden.cat={scene:'x',action:'sleep'};delete h.invitation;
  const g=garden(),start={...g,minutes:g.minutes-g.minutes%15};let found=null;
  for(let i=0;i<4000&&!found;i++){h.seed='play-smile-'+i;
    const a=SanjoCompanionship.current(s,start),b=SanjoCompanionship.current(s,{...start,minutes:start.minutes+1});
    if(a?.kind==='play'&&b?.kind==='play'&&a.by!==b.by)found=h.seed}
  SanjoPresentation.openScene('veranda');paint();return [found,g.minutes]}'''
LOOK = r'''()=>{const g=garden(),o={min:g.minutes,keys:!JSON.stringify(s).includes('amused')};
  const shown=(n,top)=>{for(;n&&n!==top;n=n.parentElement)if(getComputedStyle(n).display==='none')return false;return !!n};
  for(const id of ['bro','tada']){const a=document.getElementById(id),sm=a.querySelector('[data-play-smile]');
    const mouth=a.querySelector('circle[fill="#b5453a"]');
    o[id]={smile:shown(sm,a),mouth:shown(mouth,a),
      dango:a.querySelectorAll('.dango').length,action:a.dataset.action,
      ground:(a.querySelector('.figure-ground').getAttribute('transform')||'').match(/translate\(([-\d.]+) ([-\d.]+)\)/)?.slice(1).map(Number),
      eyes:a.innerHTML.includes(id==='bro'?'M399 161q14 15 30 0':'M267 182q17 13 35 0')}}
  return o}'''

async def run(b, dango):
    tag = '团子' if dango else '绘卷'
    ctx = await b.new_context(viewport={'width': 950, 'height': 1040}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-05-10T11:59:20+09:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.evaluate(ENTER); await pg.evaluate(MUTE)
    await pg.clock.run_for(40000)   # → 12:00:02，对话框静音已超过 6.5 秒
    seed, minute = await pg.evaluate(SET)
    check(seed is not None and minute == 720, f'{tag} 找到 12:00 逗弄、12:01 回敬的种子 {seed}')
    want = {720: False, 721: True, 722: True, 723: False, 724: False}
    for m, smiling in want.items():
        await pg.evaluate('paint()'); await pg.wait_for_timeout(150)
        i = await pg.evaluate(LOOK)
        check(i['min'] == m, f'{tag} 时刻 {i["min"]}')
        for id in ('bro', 'tada'):
            p = i[id]
            if m in (720, 721):
                # 尊氏的活动是 look（平时画成下到庭中看花、站着）；逗弄和回敬时要坐回廊下，不站在慧源身前
                seat = {'bro': (438, 376), 'tada': (353, 375)}[id]
                check(p['action'] == 'turn' and p['ground'] == list(seat), f'{tag} {m} {id} 坐在廊下 {p["action"]} {p["ground"]}')
            if dango:
                check(p['dango'] == 1 and not p['smile'], f'{tag} {m} {id} 团子画风，不叠绘卷的笑口')
                if id == 'bro': check(p['eyes'] == smiling, f'{tag} {m} 尊氏眼弧 {"笑" if smiling else "平常"}')
            else:
                check(p['smile'] == smiling and p['mouth'] == (not smiling),
                      f'{tag} {m} {id} {"笑口显示、原嘴隐藏" if smiling else "无笑口、原嘴在"}')
        check(i['keys'], f'{tag} {m} 存档里没有笑容状态')
        if OUT and m in (721, 723):
            os.makedirs(OUT, exist_ok=True)
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'play-smile-{"dango" if dango else "emaki"}-{m}.png'))
        await pg.clock.run_for(60000)
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        await run(b, False); await run(b, True)
        await b.close()
    print('play-smile: ' + ('全部通过' if not fails else f'{fails} 项失败'))
    sys.exit(1 if fails else 0)
asyncio.run(main())

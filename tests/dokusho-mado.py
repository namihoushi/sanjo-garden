# 运行：python3 tests/dokusho-mado.py [输出目录]   （需要 playwright 和 chromium）
# 読書の合間（Claude，2026-12-27，复核 #411）：直义在书斋独立 reading（project），since 个位为 1 时，
# 读书休息（phase 84–89）里的 phase 85–86 这两秒往开着的书斋窗（画面左方）看，之后回到整书、再读。
# 真实浏览器正式页，绘卷和团子两种画风各验：
#   · 窗开着：85/86 秒有 data-study-window-look 标记（团子）或头翻向左（绘卷），头往左看；83 秒（休息前）、88 秒（整书）没有；
#   · 书本连续：休息中（85–88）直义手里的书一直在，人物左缘和底边不动（团子放下书时上缘会变，不算跳）；
#   · 窗关着（阴雨）同一相位不看窗；无页面报错。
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

PICK = '''(id)=>{const c=[...document.querySelectorAll('#mountainTargets .mountain-target')].find(x=>x.getAttribute('aria-label')===id);
  c.dispatchEvent(new MouseEvent('click',{bubbles:true}));}'''
GO = '''()=>{[...document.querySelectorAll('.mountain-context button')].find(b=>/近看|进入/.test(b.textContent)).click();}'''
# 直义独自在书斋读书；尊氏在地蔵堂。since 取 ≤ 当前格、个位为 1 的格号（token%5==1 且 floor(token/5) 为偶数）。
SET = '''(kind)=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;delete h.invitation;
  const cur=Math.floor(simMs()/900000);h.cursor=cur;const since=cur-((cur%10)+9)%10;
  h.actors={'直义':{id:'reading',scene:'study',status:'active',intent:'project',since,until:cur+2},
            '尊氏':{id:'jizo',scene:'shrine',status:'active',intent:'rest',since:cur,until:cur+2}};
  window.__kind=kind;if(!Env.__k){const f=Env.at;Env.at=(...x)=>{const g=f(...x);return window.__kind?{...g,weather:{...g.weather,kind:window.__kind}}:g};Env.__k=1;gardenCache={}}
  paint();return since}'''
# 距离下一个 phase==target 还有几秒
WAIT = '''([since,target])=>{const sec=Math.floor(simMs()/1000);const ph=(sec+since%31)%127;return ((target-ph)%127+127)%127}'''
INFO = r'''()=>{const e=document.getElementById('tada');const bay=document.querySelector('#studyBay');
  if(!e)return null;const r=e.getBoundingClientRect();
  const mark=!!e.querySelector('[data-study-window-look]');
  const h=[...e.querySelectorAll('[transform]')].find(n=>/^translate\(0 -80\)/.test(n.getAttribute('transform'))||/translate\(-?[0-9.]+ 0\) scale\(-1 1\)/.test(n.getAttribute('transform')||''));
  const m=h?h.getScreenCTM():null;
  return {mark,flip:m?Math.sign(m.a):0,pause:!!e.querySelector('[data-study-reading-pause]'),
    book:e.innerHTML.length,box:[r.x,r.y,r.width,r.height],open:!!(window.__bay&&window.__bay.open),
    look:window.__look||0}}'''
HOOK = '''()=>{if(!SanjoQuiet.__rw){const f=SanjoQuiet.studyReadingWindowLook;
  SanjoQuiet.studyReadingWindowLook=(...x)=>{window.__bay=x[3];const r=f(...x);window.__look=r;return r};SanjoQuiet.__rw=1}}'''

async def run(b, dango, start, kind):
    tag = ('团子' if dango else '绘卷') + ('·' + kind if kind else '')
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=start)
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    await pg.evaluate(PICK, '书斋'); await pg.evaluate(GO); await pg.evaluate(HOOK)
    since = await pg.evaluate(SET, kind)
    wait = await pg.evaluate(WAIT, [since, 83])
    if wait > 100: wait -= 127 if wait >= 127 else 0
    res = {}
    await pg.clock.run_for(wait * 1000 + 300)
    for ph in (83, 85, 86, 88, 91):
        since = await pg.evaluate(SET, kind)
        w = await pg.evaluate(WAIT, [since, ph]); await pg.clock.run_for(w * 1000 + 300)
        await pg.evaluate('window.__look=0;paint()'); await pg.wait_for_timeout(120)
        res[ph] = await pg.evaluate(INFO)
        if OUT and ph in (83, 85) and res[ph]:
            os.makedirs(OUT, exist_ok=True); bx = res[ph]['box']
            await pg.screenshot(path=os.path.join(OUT, f'dokusho-mado-{"dango" if dango else "emaki"}{"-"+kind if kind else ""}-{ph}.png'),
                                clip={'x': max(0, bx[0] - 220), 'y': bx[1] - 60, 'width': bx[2] + 280, 'height': bx[3] + 80})
    await ctx.close()
    return res, errs, tag

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            for k in range(3):   # 闲聊、问候等按设计会压掉这一眼；没拿到 cue 就换一个开始时刻
                res, errs, tag = await run(b, dango, f'2027-04-12T14:{5 + 17 * k:02d}:00+09:00', 'clear')
                if all(res.values()) and (res[85]['look'] or res[86]['look']): break
                print(f'  -- {tag} 这次 85/86 秒没拿到 cue（闲聊或问候优先），换一格')
            if not all(res.values()):
                check(False, f'{tag} 找到直义'); continue
            check(res[85]['open'], f'{tag} 书斋窗开着')
            check(res[85]['look'] == -1 and res[86]['look'] == -1, f'{tag} 85/86 秒拿到看窗 cue（-1，画面左方）')
            check(res[83]['look'] == 0 and res[88]['look'] == 0 and res[91]['look'] == 0, f'{tag} 83/88/91 秒不看窗')
            if dango:
                check(res[85]['mark'] and res[86]['mark'], f'{tag} 85/86 秒有 data-study-window-look')
                check(not res[83]['mark'] and not res[88]['mark'], f'{tag} 83/88 秒没有看窗标记')
            check(res[85]['flip'] == -1 or res[85]['mark'], f'{tag} 85 秒头朝左（窗那边）')
            check(all(res[k]['pause'] for k in (85, 86, 88)), f'{tag} 休息中书一直在手（reading-pause 85–88）')
            bx = [res[k]['box'] for k in (83, 85, 88, 91)]
            check(max(abs(a[0] - bx[0][0]) for a in bx) < 6 and max(abs(a[1] + a[3] - bx[0][1] - bx[0][3]) for a in bx) < 6, f'{tag} 人物位置不跳（左缘、底边）{[(round(a[0]),round(a[1]+a[3])) for a in bx]}')
            check(not errs, f'{tag} 无页面报错 {errs}')
            res, errs, tag = await run(b, dango, '2027-04-12T14:05:00+09:00', 'rain')
            if all(res.values()):
                check(not res[85]['open'] and res[85]['look'] == 0 and not res[85]['mark'], f'{tag} 窗关着时 85 秒不看窗')
            check(not errs, f'{tag} 无页面报错 {errs}')
        await b.close()
    print('dokusho-mado:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

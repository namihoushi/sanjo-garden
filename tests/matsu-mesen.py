# 运行：python3 tests/matsu-mesen.py [输出目录]   （需要 playwright 和 chromium）
# 松径の目線（Claude，2026-12-26，复核 #374）：两人在松径独立散步（pine-watch，intent rest）时，本格第 273–280 秒
# 停步的那人抬头或低头。直义（偶数格）低头看脚边，尊氏（奇数格）抬头看枝上。两人在松径近景里脸都朝画面右方，
# 所以「低头」= 头顶往右倒（屏幕上顺时针），「抬头」= 头顶往左倒（逆时针）。
# 这里量屏幕上的实际倾向（头部元素 getScreenCTM 后「上」方向的偏角），绘卷和团子两种画风必须一致；
# 266 s（还在走）和 281 s（已恢复站姿）头是正的。随机闲聊会按设计压掉停步（voice gate），所以包一层 SanjoStageModel.pathPause，
# 只在这一帧真的拿到停步 cue 时才判方向；闲聊挡住时跳过这一格，换下一对时间格再试（最多 4 对）。无页面报错。给了输出目录就存裁切截图。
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
SET = '''()=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;delete h.invitation;
  const a=()=>({id:'pine-watch',scene:'pines',status:'active',since:h.cursor,until:h.cursor+20,attention:'bird',intent:'rest'});
  h.actors={'尊氏':a(),'直义':a()};
  if(!SanjoStageModel.__wrapped){const f=SanjoStageModel.pathPause;SanjoStageModel.pathPause=(...x)=>{const r=f(...x);window.__cue=r||{};return r};SanjoStageModel.__wrapped=1}
  window.__cue=null;paint();return h.cursor}'''
# 屏幕上的头部倾角：正 = 头顶往右倒（顺时针）。绘卷头部是 rotate(θ x 274)，团子是带 data-path-look 或 translate(0 -80) 的脸组。
TILT = r'''()=>Object.fromEntries(['bro','tada'].map(id=>{const e=document.getElementById(id);
  const h=e.querySelector('[data-path-look]')||[...e.querySelectorAll('[transform]')].find(n=>/^rotate\([-0-9.]+ [0-9.]+ 274\)/.test(n.getAttribute('transform'))||/^translate\(0 -80\) rotate/.test(n.getAttribute('transform')));
  if(!h)return [id,null];const m=h.getScreenCTM(),r=e.getBoundingClientRect();
  return [id,{cue:window.__cue,tilt:Math.atan2(-m.c,m.d)*180/Math.PI,look:!!e.querySelector('[data-path-look]'),box:[r.x,r.y,r.width,r.height]}]}))'''

async def run(b, dango, start, who):
    """返回 True = 这一格真的看到了停步并做了判定；False = 被闲聊等挡住，跳过。"""
    tag = ('团子' if dango else '绘卷') + '·' + who + start[11:16]
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=start)
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    await pg.evaluate(PICK, '松径'); await pg.evaluate(GO)
    cursor = await pg.evaluate(SET)
    pid, other = ('tada', 'bro') if who == '直义' else ('bro', 'tada')
    check((cursor % 2 == 0) == (who == '直义'), f'{tag} 本格 {cursor} 轮到{who}停步')
    t = 2500; seen = False
    for el in (266, 274, 276, 278, 281):
        await pg.clock.run_for(el * 1000 - t); t = el * 1000
        await pg.evaluate(SET); await pg.clock.run_for(600); t += 600; await pg.wait_for_timeout(150)
        i = await pg.evaluate(TILT)
        me, you = i[pid], i[other]
        if not me or not you:
            check(False, f'{tag} {el}s 找到两人的头'); continue
        cue = (me['cue'] or {}).get(pid)
        if el in (266, 281):
            if me['cue'] is not None:   # 停步判定被调用过（没有闲聊）
                check(not cue or 'pathLook' not in cue, f'{tag} {el}s 不在目線时段')
                check(abs(me['tilt']) < 1, f'{tag} {el}s {who}头是正的：{me["tilt"]:.1f}°')
            continue
        if not cue or 'pathLook' not in cue:
            print(f'  -- {tag} {el}s 本帧没有停步 cue（闲聊/问候优先），跳过'); continue
        seen = True
        want = 1 if who == '直义' else -1
        check((me['look'] or not dango) and me['tilt'] * want >= 8, f'{tag} {el}s {who}{"低头" if want > 0 else "抬头"}：屏幕倾角 {me["tilt"]:.1f}°')
        check(abs(you['tilt']) < 1, f'{tag} {el}s 另一人不受影响：{you["tilt"]:.1f}°')
        if OUT:
            os.makedirs(OUT, exist_ok=True)
            bx = [me['box'], you['box']]
            x0 = min(q[0] for q in bx) - 30; y0 = min(q[1] for q in bx) - 30
            x1 = max(q[0] + q[2] for q in bx) + 30; y1 = max(q[1] + q[3] for q in bx) + 20
            await pg.screenshot(path=os.path.join(OUT, f'matsu-mesen-{"dango" if dango else "emaki"}-{pid}.png'),
                                clip={'x': x0, 'y': y0, 'width': x1 - x0, 'height': y1 - y0})
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()
    return seen

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            for who, minute in (('直义', 0), ('尊氏', 15)):
                seen = False
                for k in range(4):   # 10:00/10:30/11:00/11:30 是偶数格（直义），+15 分是奇数格（尊氏）
                    hh, mm = 10 + k // 2, (k % 2) * 30 + minute
                    if await run(b, dango, f'2027-01-12T{hh}:{mm:02d}:00+09:00', who): seen = True; break
                check(seen, f'{"团子" if dango else "绘卷"}·{who} 至少一格真的看到了停步目線')
        await b.close()
    print('matsu-mesen:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

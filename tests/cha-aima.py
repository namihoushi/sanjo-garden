# 运行：python3 tests/cha-aima.py [输出目录]   （需要 playwright 和 chromium）
# 茶の合間（Claude，2026-12-27，复核 #401）：尊氏在廊下独立 tea/rest 一格开始后第 180–188 秒稍微抬头。
# 廊下茶事时尊氏坐在右边、脸朝画面左方（toward −1），所以「抬头」= 脸那一侧（左）往上 = 屏幕顺时针，头部元素的屏幕倾角为正。
# 量头部元素 getScreenCTM 的屏幕倾角，绘卷和团子两种画风必须同向：176 s 和 192 s 是平常喝茶的头（不带目線），
# 184 s 比平常顺时针多转至少 4°（抬头，不是低头）；直义（同坐，自己的 90–98 秒才低头）这时不受影响；无页面报错。
# 随机的小动作和闲聊按设计会压掉这一眼，所以包一层 SanjoStageModel.teaBowlLook，只在那一帧真的拿到 cue 时判定；被挡住就换下一格（最多 4 格）。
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
  h.actors={'直义':{id:'tea',scene:'veranda',status:'active',intent:'rest',since:h.cursor,until:h.cursor+2},
            '尊氏':{id:'tea',scene:'veranda',status:'active',intent:'rest',since:h.cursor,until:h.cursor+2}};
  if(!SanjoStageModel.__tw){const f=SanjoStageModel.teaBowlLook;SanjoStageModel.teaBowlLook=(...x)=>{const r=f(...x);if(r&&x[4])(window.__cue=window.__cue||{})[x[4].id]=r;return r};SanjoStageModel.__tw=1}
  window.__cue=null;paint();return h.cursor}'''
TILT = r'''()=>Object.fromEntries(['bro','tada'].map(id=>{const e=document.getElementById(id);if(!e)return [id,null];
  const h=e.querySelector('[data-path-look]')||[...e.querySelectorAll('[transform]')].find(n=>/^rotate\([-0-9.]+ [0-9.]+ 274\)/.test(n.getAttribute('transform'))||/^translate\(0 -80\) rotate/.test(n.getAttribute('transform')));
  if(!h)return [id,null];const m=h.getScreenCTM(),r=e.getBoundingClientRect();
  return [id,{tilt:Math.atan2(-m.c,m.d)*180/Math.PI,look:!!e.querySelector('[data-path-look]'),box:[r.x,r.y,r.width,r.height]}]}))'''

async def run(b, dango, start):
    tag = ('团子' if dango else '绘卷') + start[11:16]
    ctx = await b.new_context(viewport={'width': 1200, 'height': 1000}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=start)
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.wait_for_selector('#mountainTargets .mountain-target', state='attached')
    await pg.evaluate(PICK, '廊下'); await pg.evaluate(GO)
    await pg.evaluate(SET)
    t = 2500; res = {}; cueSeen = False
    for el in (120, 176, 184, 192):
        await pg.clock.run_for(el * 1000 - t); t = el * 1000
        await pg.evaluate(SET); await pg.clock.run_for(400); t += 400; await pg.wait_for_timeout(150)
        cue = await pg.evaluate('window.__cue')
        i = await pg.evaluate(TILT); res[el] = (cue, i)
        if el == 184 and cue and 'bro' in cue: cueSeen = True
        if OUT and el in (176, 184) and i.get('bro'):
            os.makedirs(OUT, exist_ok=True); bx = i['bro']['box']
            await pg.screenshot(path=os.path.join(OUT, f'cha-aima-{"dango" if dango else "emaki"}-{el}.png'),
                                clip={'x': bx[0] - 40, 'y': bx[1] - 40, 'width': bx[2] + 80, 'height': bx[3] + 60})
    if not cueSeen or res[176][0]:
        print(f'  -- {tag} 184s 没拿到 cue（小动作或闲聊优先），换一格'); await ctx.close(); return False
    a, m, z = (res[k][1] for k in (176, 184, 192))
    if not (a['bro'] and m['bro'] and z['bro']):
        check(False, f'{tag} 找到尊氏的头'); await ctx.close(); return True
    check(not a['bro']['look'] and not z['bro']['look'], f'{tag} 176s/192s 不带目線')
    check(m['bro']['look'] or not dango, f'{tag} 184s 目線标记（团子要有 data-path-look）')
    d = m['bro']['tilt'] - a['bro']['tilt']
    check(d >= 4, f'{tag} 184s 尊氏抬头（屏幕顺时针，脸朝左往上）：{a["bro"]["tilt"]:.1f}° → {m["bro"]["tilt"]:.1f}°')
    check(abs(z['bro']['tilt'] - a['bro']['tilt']) < 0.5, f'{tag} 192s 恢复：{z["bro"]["tilt"]:.1f}°')
    if a['tada'] and m['tada']:
        check(abs(m['tada']['tilt'] - a['tada']['tilt']) < 0.5, f'{tag} 直义不受影响：{a["tada"]["tilt"]:.1f}° / {m["tada"]["tilt"]:.1f}°')
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close(); return True

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            seen = False
            for k in range(4):
                hh, mm = 13 + k // 4, (k % 4) * 15
                if await run(b, dango, f'2027-04-12T{hh}:{mm:02d}:00+09:00'): seen = True; break
            check(seen, f'{"团子" if dango else "绘卷"} 至少一格真的看到了茶の合間')
        await b.close()
    print('cha-aima:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

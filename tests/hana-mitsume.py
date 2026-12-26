# 运行：python3 tests/hana-mitsume.py [输出目录]   （需要 playwright 和 chromium）
# 花を見つめる（Claude，2026-12-26，复核 #387）：直义在廊下独立赏花（flowers，intent project）第二格的第 330–338 秒
# 低头 12° 再看一眼花。廊下赏花时直义站在庭里、脸朝画面右方（toward 1），所以「低头」= 头顶往右倒（屏幕顺时针）。
# 量头部元素 getScreenCTM 的屏幕倾角，绘卷和团子两种画风必须同向：329 s 和 339 s 是平常赏花的头（不带目線），
# 334 s 比平常更低头至少 8°（平常赏花绘卷/团子都是 −8° 微仰，这一眼换成 +12°）；尊氏（廊下茶事）不受影响；无页面报错。随机闲聊按设计会压掉这一眼，
# 一次快进几百秒时帧可能晚到，所以先走到 200 s、320 s 再细看。所以包一层 SanjoStageModel.flowerLook，只在那一帧真的拿到 cue 时判定；被挡住就换下一格（最多 4 格）。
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
  h.actors={'直义':{id:'flowers',scene:'veranda',status:'active',intent:'project',since:h.cursor-1,until:h.cursor+2},
            '尊氏':{id:'tea',scene:'veranda',status:'active',intent:'rest',since:h.cursor,until:h.cursor+2}};
  if(!SanjoStageModel.__fw){const f=SanjoStageModel.flowerLook;SanjoStageModel.flowerLook=(...x)=>{const r=f(...x);window.__cue=r||{};return r};SanjoStageModel.__fw=1}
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
    for el in (200, 320, 329, 334, 339):
        await pg.clock.run_for(el * 1000 - t); t = el * 1000
        await pg.evaluate(SET); await pg.clock.run_for(400); t += 400; await pg.wait_for_timeout(150)
        cue = await pg.evaluate('window.__cue')
        i = await pg.evaluate(TILT); res[el] = (cue, i)
        if el == 334 and cue and 'tada' in cue: cueSeen = True
        if OUT and el == 334 and cueSeen:
            os.makedirs(OUT, exist_ok=True); bx = i['tada']['box']
            await pg.screenshot(path=os.path.join(OUT, f'hana-mitsume-{"dango" if dango else "emaki"}.png'),
                                clip={'x': bx[0] - 60, 'y': bx[1] - 40, 'width': bx[2] + 120, 'height': bx[3] + 60})
    if not cueSeen or not res[329][1].get('tada') or res[329][0] is None:
        print(f'  -- {tag} 334s 没拿到 cue（闲聊等优先），换一格'); await ctx.close(); return False
    a, m, z = (res[k][1] for k in (329, 334, 339))
    if not (a['tada'] and m['tada'] and z['tada']):
        check(False, f'{tag} 找到直义的头'); await ctx.close(); return True
    check(not a['tada']['look'] and not z['tada']['look'], f'{tag} 329s/339s 不带目線')
    check(m['tada']['look'] or not dango, f'{tag} 334s 目線标记（团子要有 data-path-look）')
    d = m['tada']['tilt'] - a['tada']['tilt']
    check(m['tada']['tilt'] >= 8 and d >= 8, f'{tag} 334s 直义低头：{a["tada"]["tilt"]:.1f}° → {m["tada"]["tilt"]:.1f}°')
    check(abs(z['tada']['tilt'] - a['tada']['tilt']) < 0.5, f'{tag} 339s 恢复：{z["tada"]["tilt"]:.1f}°')
    if a['bro'] and m['bro']:
        check(abs(m['bro']['tilt'] - a['bro']['tilt']) < 0.5, f'{tag} 尊氏不受影响：{a["bro"]["tilt"]:.1f}° / {m["bro"]["tilt"]:.1f}°')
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
            check(seen, f'{"团子" if dango else "绘卷"} 至少一格真的看到了花を見つめる')
        await b.close()
    print('hana-mitsume:', 'OK' if not fails else f'{fails} failed')
    sys.exit(1 if fails else 0)
asyncio.run(main())

# 运行：python3 tests/robata-te.py [输出目录]   （需要 playwright 和 chromium）
# 炉端の手と目（Claude，2026-12-24）：#298 炉火を見る、#301 炉端の手 的真实浏览器回归。
# 2026-12-24（雨夜）19:14:30 起，从山居图「进入炉端」（自主生活的固定镜头），逐秒走 150 秒：
#   1. 两种画风里，尊氏在 19:15:45 起伸手取暖（[data-hearth-warm]）约 6 秒，之后收回；
#   2. 团子画风里，直义在 19:16:15 起低头看火（[data-hearth-look]）约 7 秒；
#   3. 同一个人不会同一秒既看火又伸手；两人不同时伸手；
#   4. 对照：同样进入炉端后，再用旧的「观看场所」接口 openScene('robata') 指定炉端（静态浏览）：两人仍在画面里，
#      但 150 秒里一次都不伸手、不看火；
#   5. 全程无页面报错。
# 有人说话（及其后约 7 秒）或猫在场时，这两个小动作按设计让开；只在安静的那几秒检查，整段都被占就记一笔跳过。
# 为了只看这两个小动作，每秒把旧作息的 s.pose 拉回 'rest'（冬宵围炉的普通情形）：choose() 每 15 分钟会随机换成
# 散步、相拥等，那时两人本来就不在炉端。只读：每次全新的浏览器上下文，不保留存档。给了输出目录就存首次出现时的截图。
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
STATE = r'''(dango)=>{const who=n=>n.closest('#bro,#tada')?.id;
  const sel=dango?'.dango [data-hearth-warm]':'[data-hearth-warm]';
  const warm=[...document.querySelectorAll(sel)].filter(n=>dango||!n.closest('.dango')).map(who);
  const look=[...document.querySelectorAll('.dango [data-hearth-look]')].map(who);
  return {warm:[...new Set(warm)],look:[...new Set(look)],scene:document.querySelector('main > svg').dataset.scene,
    noisy:(()=>{const d=document.getElementById('dialog'),tx=((d.nextElementSibling&&d.nextElementSibling.textContent)||d.textContent).trim(),
      c=document.getElementById('cat'),k=SanjoCompanionship.current(s,garden())?.kind;
      return (/^(尊氏|直義|直义)\s*·/.test(tx)?'talk ':'')+(c&&getComputedStyle(c).opacity!=='0'?'cat ':'')+(k&&k!=='nearby'?'company:'+k:'')})(),
    people:['bro','tada'].filter(id=>{const e=document.getElementById(id);return !!e&&getComputedStyle(e).opacity!=='0'}).length,
    cast:SanjoMountainModel.cast(s,garden()).map(p=>p.zone+'/'+p.pose).join(',')}}'''

async def visit(b, dango, live):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2026-12-24T19:14:30+09:00')
    await pg.goto(URL); await pg.clock.run_for(2000)
    if dango: await pg.evaluate("document.querySelector('.mountain-zoom button').click()")
    if live: entered = await pg.evaluate(ENTER)
    else:   # 已在山居图房间里，再用旧的「观看场所」接口指定炉端：镜头不变，但算作静态浏览
        entered = await pg.evaluate(ENTER)
        await pg.evaluate("()=>{SanjoPresentation.openScene('robata');paint()}")
    sec = {'warm': {'bro': [], 'tada': []}, 'look': {'bro': [], 'tada': []}}
    both = clash = 0; casts = set(); noisy = set(); people = set()
    for i in range(150):
        await pg.clock.run_for(1000)
        await pg.evaluate("()=>{if(s.pose!=='rest'){s.pose='rest';paint()}}")
        st = await pg.evaluate(STATE, dango)
        casts.add(st['cast']); people.add(st['people'])
        if st['noisy']: noisy.update(range(i, i + 8))
        for k in ('warm', 'look'):
            for w in st[k]:
                if w in sec[k]:
                    if OUT and not sec[k][w]:
                        os.makedirs(OUT, exist_ok=True); await pg.wait_for_timeout(300)
                        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'te-{k}-{w}-{"dango" if dango else "emaki"}.png'))
                    sec[k][w].append(i)
        both += len(st['warm']) > 1
        clash += bool(set(st['warm']) & set(st['look']))
    await ctx.close()
    return entered, sec, both, clash, casts, errs, noisy, people

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            style = '团子' if dango else '绘卷'
            e, sec, both, clash, casts, errs, noisy, people = await visit(b, dango, True)
            print(f'  {style}·山居图进入：', {k: {w: (v[0], len(v)) if v else None for w, v in d.items()} for k, d in sec.items()}, casts)
            check(e == 'robata' and casts == {'robata/sit,robata/sit'}, f'{style}：从山居图进入炉端，两人一直围炉（{casts}）')
            # 起点 19:14:32 之后第 i 秒；19:15:45 ≈ i 73，19:16:15 ≈ i 103
            # 有人说话时（及其后约 7 秒）这两个小动作按设计让开，只在安静的那几秒检查；边界各留 1 秒
            def window(got, lo, hi, what):
                inner = set(range(lo + 1, hi - 1)) - noisy
                if not inner: print(f'  -- {style}：{what}的那几秒正好有人说话，跳过'); return
                check(inner <= set(got) and set(got) <= set(range(lo - 1, hi + 1)),
                      f'{style}：{what}（期望第 {lo}–{hi - 1} 秒，实际 {got[:1]}…共 {len(got)} 秒）')
            window(sec['warm']['bro'], 73, 79, '尊氏 19:15:45 起伸手取暖约 6 秒后收回')
            check(not sec['warm']['tada'], f'{style}：这一刻直义不伸手')
            if dango:
                window(sec['look']['tada'], 103, 110, '直义 19:16:15 起低头看火约 7 秒')
            check(both == 0 and clash == 0, f'{style}：不同时伸手，也不同一秒既看火又伸手（{both}，{clash}）')
            check(not errs, f'{style}：无页面报错 {errs}')
            e, sec, both, clash, casts, errs, noisy, people = await visit(b, dango, False)
            n = sum(len(v) for d in sec.values() for v in d.values())
            check(e == 'robata' and people == {2}, f'{style}·静态浏览：仍在炉端近景，两人一直在画面里（{people}）')
            check(n == 0, f'{style}·静态浏览（openScene）：150 秒里不伸手也不看火（{n}）')
            check(not errs, f'{style}·静态浏览：无页面报错 {errs}')
        await b.close()
    print('robata-te：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

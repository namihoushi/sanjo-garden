# 运行：python3 tests/robata-seki.py [输出目录]   （需要 playwright 和 chromium）
# 炉端の座（Claude，2026-12-24）：炉端坐席与地炉框的真实浏览器边界检查，为 GPT 计划的「炉端同侧坐席」留一道护栏。
# 2026-12-24（雨夜）19:14:30 起，从山居图「进入炉端」（自主生活的固定镜头），两种画风各检查一次：
#   1. 人物（#bro、#tada）实际涂色的形状不落在地炉框里：assets/robata.svg 的炉框梯形
#      (294,336)(506,336)(522,398)(278,398)，图层在舞台上 y −10，向内收 3 个单位，按 4 单位网格做 SVG 命中测试；
#      伸手取暖的手臂（[data-hearth-warm]，#301）本来就伸向火，不算；
#   2. 坐席锚点（stage-model.js 的 robata.bro / robata.tada）与画里的円座中心相差不超过 8 个单位：
#      改坐席时请同时改 assets/robata.svg 的円座（第 30–32 行），或在 Issue #1 请 Claude 改图；
#   3. 负对照：把直义的锚点临时移到 x 300（坐进炉框），检查 1 必须报出重叠，证明这个测试抓得到问题；
#   4. 全程无页面报错；
#   5. 第三の円座（2026-12-24，#309 炉端の隣座）：19:31 雨夜直义坐到右侧第三席 hearthOuterSeat，两种画风下
#      仍不落在炉框里，与尊氏的涂色范围不重叠，锚点坐在画里的第三个円座上（円座画在 robata.svg，不再动态重复绘制）。
#   6. 席替えの淡入淡出（2026-12-24）：19:29:50 进入炉端、走过 19:30，直义换到第三席时只有一段 0.6 秒的淡出淡入，
#      关键帧只出现两个座位（先在原座淡出、再在新座淡入），中途透明度为 0，没有任何一帧落在炉子上方；第三席缩放 .72。
# 只读：每次全新的浏览器上下文，不保留存档。给了输出目录就存截图，并打印每人与炉框的最小水平间隙。
import asyncio, functools, http.server, json, os, re, sys, threading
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

# 画里的円座中心（舞台坐标 = 图层坐标 + (0, −10)）
art = open(os.path.join(ROOT, 'assets', 'robata.svg'), encoding='utf-8').read()
CUSHIONS = [(float(x), float(y) - 10) for x, y in re.findall(r'<ellipse cx="(\d+)" cy="(\d+)" rx="44" ry="11"', art)]

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="robata"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='进入炉端');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
# 只让人物可被命中，然后在炉框梯形里按网格取点
PROBE = r'''()=>{const sv=document.querySelector('main > svg'),r=sv.getBoundingClientRect(),vb=sv.viewBox.baseVal,k=r.width/vb.width;
  let st=document.getElementById('seki-probe');if(!st){st=document.createElement('style');st.id='seki-probe';document.head.appendChild(st)}
  st.textContent='main > svg, main > svg *{pointer-events:none!important} #bro *, #tada *{pointer-events:visiblePainted!important}';
  const inset=3,y0=326+inset,y1=388-inset,hits={bro:0,tada:0},gap={};
  for(let y=y0;y<=y1;y+=4){const t=(y-326)/62,xl=294-16*t+inset,xr=506+16*t-inset;
    for(let x=xl;x<=xr;x+=4){const n=document.elementFromPoint(r.left+(x-vb.x)*k,r.top+(y-vb.y)*k);
      const who=n&&n.closest&&n.closest('#bro,#tada');if(who&&!n.closest('[data-hearth-warm]'))hits[who.id]++}}
  for(const id of ['bro','tada']){const e=document.getElementById(id);if(!e)continue;const b=e.getBoundingClientRect();
    const L=(b.left-r.left)/k+vb.x,R=(b.right-r.left)/k+vb.x;gap[id]=id==='tada'&&R<400?Math.round(278-R):Math.round(L-522);gap[id+'Box']=[Math.round(L),Math.round(R)]}
  st.textContent='';
  const sp=SanjoStageModel.spaces.robata;
  return {outer:SanjoStageModel.hearthOuterSeat,seats:document.querySelectorAll('[data-hearth-outer-seat]').length,hits,gap,scene:sv.dataset.scene,bro:sp.bro,tada:sp.tada,
    cast:SanjoMountainModel.cast(s,garden()).map(p=>p.zone+'/'+p.pose).join(','),
    shown:['bro','tada'].filter(id=>{const e=document.getElementById(id);return !!e&&getComputedStyle(e).opacity!=='0'}).length}}'''

async def visit(b, dango, nudge=None, at='2026-12-24T19:14:30+09:00', tag=''):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=at)
    await pg.goto(URL); await pg.clock.run_for(2000)
    if dango: await pg.evaluate("document.querySelector('.mountain-zoom button').click()")
    entered = await pg.evaluate(ENTER)
    await pg.evaluate("()=>{if(s.pose!=='rest'){s.pose='rest'}}")
    if nudge: await pg.evaluate(f"()=>{{Object.assign(SanjoStageModel.spaces.robata,{json.dumps(nudge)})}}")
    await pg.evaluate("()=>paint()")
    await pg.clock.run_for(2500); await pg.wait_for_timeout(1300)   # 等透明度、位移过渡走完
    st = await pg.evaluate(PROBE)
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'seki-{"dango" if dango else "emaki"}{"-nudge" if nudge else ""}{tag}.png'))
    await ctx.close()
    return entered, st, errs

async def crossing(b, dango):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2026-12-24T19:29:50+09:00')
    await pg.goto(URL); await pg.clock.run_for(2000)
    if dango: await pg.evaluate("document.querySelector('.mountain-zoom button').click()")
    # 19:30 这一刻常会抽到一条日常小事（index.html 的 record(row,pose)），其中 hug / pat 会把 s.pose 改掉，
    # winterEvening() 随之为假，两人当晚改到廊下、炉端空了，换席就不会发生（2026-12-25 查明的偶发失败原因）。
    # 这里只检查换席的画法，所以把 s.pose 固定为 rest；那条作息问题另在 Issue #1 提给 GPT。
    await pg.evaluate("()=>Object.defineProperty(s,'pose',{get:()=>'rest',set:()=>{},configurable:true,enumerable:true})")
    await pg.evaluate(ENTER); await pg.clock.run_for(2000)
    before = await pg.evaluate("document.querySelector('#tada .figure-ground').getAttribute('transform')")
    # 换席的那一刻（g.minutes 跨过 1170）取第一次位置变化时的动画；最多等 40 秒
    for _ in range(46):
        await pg.clock.run_for(1000)
        if await pg.evaluate("document.querySelector('#tada .figure-ground').getAttribute('transform')") != before: break
    st = await pg.evaluate('''()=>{const g=document.querySelector('#tada .figure-ground');
      return {t:g.getAttribute('transform'),frames:g.getAnimations().map(a=>({d:a.effect.getTiming().duration,
        k:a.effect.getKeyframes().map(k=>[k.transform,k.opacity])}))}}''')
    # 偶尔会碰上随机的故事画面把两人整体隐去（与换席无关），这时换一个全新的上下文重试
    shown = await pg.evaluate("['bro','tada'].every(id=>getComputedStyle(document.getElementById(id)).opacity!=='0')")
    await ctx.close()
    return before, st, errs, shown

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        check(len(CUSHIONS) == 3, f'robata.svg 里找到三个円座（含 #309 的第三席）：{CUSHIONS}')
        for dango in (False, True):
            style = '团子' if dango else '绘卷'
            entered, st, errs = await visit(b, dango)
            print(f'{style}：{st["cast"]}，与炉框的水平间隙 {st["gap"]}，命中 {st["hits"]}')
            check(entered == 'robata' and st['scene'] == 'robata' and st['shown'] == 2, f'{style}：进入炉端，两人都在画面里')
            check(st['hits'] == {'bro': 0, 'tada': 0}, f'{style}：人物形状不落在地炉框里')
            check(not errs, f'{style}：无页面报错 {errs[:2]}')
            if not dango:
                for id in ('bro', 'tada'):
                    x, y = st[id][0], st[id][1]
                    near = min(((abs(x - cx) + abs(y - cy)), (cx, cy)) for cx, cy in CUSHIONS) if CUSHIONS else (999, None)
                    check(near[0] <= 8, f'{id} 锚点 ({x},{y}) 坐在画里的円座 {near[1]} 上（差 {near[0]:.0f}）')
            entered, st, errs = await visit(b, dango, at='2026-12-24T19:31:00+09:00', tag='-daisan')
            tb, bb = st['gap']['tadaBox'], st['gap']['broBox']
            print(f'{style} 19:31 第三席：直义 x {tb}，尊氏 x {bb}，命中 {st["hits"]}')
            check(tb[0] > 522 and tb[0] >= bb[1], f'{style}：19:31 雨夜直义坐到右侧第三席，在尊氏外侧，涂色不重叠')
            check(st['hits'] == {'bro': 0, 'tada': 0} and not errs, f'{style}：第三席也不压炉框，无页面报错 {errs[:2]}')
            check(st['seats'] == 0, f'{style}：第三个円座只画在 robata.svg 里，不再动态重复绘制')
            if not dango:
                x, y = st['outer'][0], st['outer'][1]
                near = min(((abs(x - cx) + abs(y - cy)), (cx, cy)) for cx, cy in CUSHIONS)
                check(near[0] <= 8, f'第三席锚点 ({x},{y}) 坐在画里的円座 {near[1]} 上（差 {near[0]:.0f}）')
            for _ in range(3):
                before, st, errs, shown = await crossing(b, dango)
                if shown: break
            fr = st['frames'][-1] if st['frames'] else {'d': 0, 'k': []}
            xs = sorted({float(re.match(r'translate\(([\d.]+)px', t).group(1)) for t, o in fr['k'] if t})
            print(f'{style} 换席：{before} → {st["t"]}，关键帧 {fr["k"]}')
            check(before.startswith('translate(222 ') and st['t'] == 'translate(704 350) scale(0.72)', f'{style}：19:30 直义从原座换到第三席，缩放 .72')
            check(fr['d'] == 600 and xs == [222.0, 704.0] and ['0'] == sorted({o for t, o in fr['k'][1:3]}) and not errs,
                  f'{style}：换席是 0.6 秒淡出淡入，只在两个座位上，中途全透明，无页面报错 {errs[:2]}')
            entered, st, errs = await visit(b, dango, {'tada': [300, 376, .75]})
            check(st['hits']['tada'] > 0, f'{style} 负对照：直义锚点移到 x 300 时报出重叠（命中 {st["hits"]["tada"]}）')
        await b.close()
    print('robata-seki：' + ('全部通过' if not fails else f'{fails} 项失败'))
    sys.exit(1 if fails else 0)

asyncio.run(main())

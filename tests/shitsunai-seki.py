# 运行：python3 tests/shitsunai-seki.py [输出目录]   （需要 playwright 和 chromium）
# 書斎・寝所の座（Claude，2026-12-25）：继 robata-seki.py（炉端）之后，书斋和寝所两个室内近景的真实浏览器边界检查。
# 2026-12-25 巡检时两处都没有发现穿插；这里把检查固定下来，给以后改坐席、改图、加动作留一道护栏。
# 两种画风（绘卷、团子）都测，判定用 SVG 命中测试：每次只让一个对象可被命中，按 3 单位网格取它实际涂色的点。
#   书斋（白天 10:00 自主生活：尊氏 jizo、直义 reading；夜里 20:00 自主生活已收工，用手动「书斋」姿势：读、写）
#     1. 两人的涂色互不重叠；
#     2. 两人都不碰灯台（assets/study.svg 的 #todai：x 570–608，图层 y 278–344，舞台 y −10）；
#     3. 白天猫的五种动作（sleep / watch / near / pounce / stretch）、夜里的睡姿，都不压到两人，也不碰灯台；
#     4. 坐席锚点仍是 stage-model.js 的 study.bro / study.tada（改坐席时请一起看这张图）；
#   寝所（12/18 21:40 寝物語、12/19 01:00 熟睡，真实作息，不注入）
#     5. 两人都画成衾（companyLayer 的 [data-layer="fusuma"]），寝物語时睁眼、熟睡时闭眼（团子比较两次的脸），
#        各自的头落在 assets/bedroom.svg 画好的括り枕上
#        （枕中心与衾的锚点相差不超过 4）；两床衾互不重叠；
#     6. 熟睡时如有蜷着的猫，它不压在衾上；
#   7. 负对照：书斋直义锚点移到 x 560（坐到灯台上）、移到猫的位置 (530,395)，尊氏锚点移到 x 330（贴到直义身上），
#      1–3 必须分别报出问题（猫的位置会被 presentation.js 的书斋规则改写，所以移人不移猫）；
#   8. 全程无页面报错。
# 只读：每次全新的浏览器上下文，不保留存档。给了输出目录就存截图。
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

study_art = open(os.path.join(ROOT, 'assets', 'study.svg'), encoding='utf-8').read()
bed_art = open(os.path.join(ROOT, 'assets', 'bedroom.svg'), encoding='utf-8').read()
LAMP = (570, 268, 608, 334)   # 灯台的舞台坐标范围（图层 y 278–344，向上 −10）
# 括り枕：bedroom.svg 第 48 行两段 path 的起点 M235 348 / m249 0，枕宽约 70，中心 = 起点 x + 30
m = re.search(r'<path d="M(\d+) 348h61q9 4 4 14h-70q-3-9 5-14m(\d+) 0h62', bed_art)
PILLOWS = [int(m.group(1)) + 30, int(m.group(1)) + int(m.group(2)) + 31] if m else []

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');if(!r)return false;
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);if(!b)return false;b.click();return true})()'''
# 某个选择器的涂色点集合（舞台坐标，3 单位网格）
POINTS = r'''(sel)=>{const sv=document.querySelector('main > svg'),r=sv.getBoundingClientRect(),vb=sv.viewBox.baseVal,k=r.width/vb.width;
  let st=document.getElementById('seki-probe');if(!st){st=document.createElement('style');st.id='seki-probe';document.head.appendChild(st)}
  st.textContent='main > svg, main > svg *{pointer-events:none!important} '+sel.split(',').map(x=>x+', '+x+' *').join(', ')+'{pointer-events:visiblePainted!important}';
  const els=[...document.querySelectorAll(sel)].filter(e=>getComputedStyle(e).opacity!=='0'&&getComputedStyle(e).display!=='none');
  const out=[];
  for(const e of els){const b=e.getBoundingClientRect();if(!b.width)continue;
    const L=Math.floor((b.left-r.left)/k+vb.x),R=Math.ceil((b.right-r.left)/k+vb.x),T=Math.floor((b.top-r.top)/k+vb.y),B=Math.ceil((b.bottom-r.top)/k+vb.y);
    for(let y=T-(T%3);y<=B;y+=3)for(let x=L-(L%3);x<=R;x+=3){const n=document.elementFromPoint(r.left+(x-vb.x)*k,r.top+(y-vb.y)*k);
      if(n&&n.closest&&n.closest(sel))out.push(x+','+y)}}
  st.textContent='';return [...new Set(out)]}'''

def inlamp(pts):
    return [p for p in pts if LAMP[0] <= int(p.split(',')[0]) <= LAMP[2] and LAMP[1] <= int(p.split(',')[1]) <= LAMP[3]]

async def page(b, at, dango):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=at)
    await pg.goto(URL); await pg.clock.run_for(3000)
    if dango: await pg.evaluate("document.querySelector('.mountain-zoom button').click()")
    entered = await pg.evaluate(ENTER)
    return ctx, pg, errs, entered

async def settle(pg):
    await pg.evaluate('paint()'); await pg.clock.run_for(2500); await pg.wait_for_timeout(1300)

async def study(b, dango, at, cat, nudge=None, tag=''):
    ctx, pg, errs, entered = await page(b, at, dango)
    await pg.evaluate('''([cat,nudge])=>{const h=s.livingHistory;h.garden=h.garden||{};h.garden.cat=Object.assign(h.garden.cat||{},{scene:'study',action:cat});
      // 夜里自主生活已收工（actors 为空）：按 shosai-todai.py 的做法用手动的「书斋」姿势，猫在手动模式下一律是睡姿
      if(!h.actors||!h.actors['尊氏']){s.pose='study';h.actors={};}
      else for(const [w,id] of [['尊氏','jizo'],['直义','reading']])Object.assign(h.actors[w],{scene:'study',id,status:'active'});
      if(nudge)Object.assign(SanjoStageModel.spaces.study,nudge);SanjoPresentation.openScene('study')}''', [cat, nudge])
    await settle(pg)
    info = await pg.evaluate('''()=>({scene:document.querySelector('main > svg').dataset.scene,sp:SanjoStageModel.spaces.study,
      cast:SanjoMountainModel.cast(s,garden()).map(c=>c.zone+'/'+c.pose).join(',')})''')
    bro, tada, kat = [set(await pg.evaluate(POINTS, sel)) for sel in ('#bro', '#tada', '#cat')]
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'shosai-{"dango" if dango else "emaki"}-{at[11:13]}-{cat}{tag}.png'))
    await ctx.close()
    return info, bro, tada, kat, errs, entered

async def bedroom(b, dango, at, tag):
    ctx, pg, errs, entered = await page(b, at, dango)
    await pg.evaluate("SanjoPresentation.openScene('bedroom')")
    await settle(pg)
    info = await pg.evaluate('''()=>({scene:document.querySelector('main > svg').dataset.scene,
      cast:SanjoMountainModel.cast(s,garden()).map(c=>c.zone+'/'+c.pose).join(','),
      beds:[...document.querySelectorAll('#companionshipLayer [data-layer="fusuma"]')].map(g=>({who:g.dataset.who,
        t:g.getAttribute('transform'),open:!!g.querySelector('[data-open]'),face:g.querySelector('g').innerHTML})),
      cat:!!document.querySelector('#companionshipLayer > g:not([data-layer])')})''')
    beds = {w: set(await pg.evaluate(POINTS, f'#companionshipLayer [data-who="{w}"]')) for w in ('bro', 'tada')}
    kat = set(await pg.evaluate(POINTS, '#companionshipLayer > g:not([data-layer])'))
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'shinjo-{"dango" if dango else "emaki"}-{tag}.png'))
    await ctx.close()
    return info, beds, kat, errs, entered

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        check(len(PILLOWS) == 2, f'bedroom.svg 里找到两个括り枕，中心 x {PILLOWS}')
        check('id="todai"' in study_art and 'M589 339v-60' in study_art, 'study.svg 里的灯台还在 x 589（LAMP 范围据此而定）')
        for dango in (False, True):
            style = '团子' if dango else '绘卷'
            for at in ('2026-12-18T10:00:00+09:00', '2026-12-18T20:00:00+09:00'):
                hh = at[11:13]
                for cat in (('sleep', 'watch', 'near', 'pounce', 'stretch') if hh == '10' else ('sleep',)):
                    info, bro, tada, kat, errs, entered = await study(b, dango, at, cat)
                    if cat == 'sleep':
                        print(f'{style} 书斋 {hh} 时：{info["cast"]}，尊氏 {len(bro)} 点、直义 {len(tada)} 点')
                        check(entered and info['scene'] == 'study' and bro and tada, f'{style} {hh} 时：进入书斋，两人都画出来了')
                        check(not (bro & tada), f'{style} {hh} 时：两人的涂色互不重叠（{len(bro & tada)}）')
                        check(not inlamp(bro) and not inlamp(tada), f'{style} {hh} 时：两人都不碰灯台')
                        check(info['sp']['bro'][:2] == [437, 348] and info['sp']['tada'][:2] == [281, 353],
                              f'{style}：书斋坐席仍是 尊氏 {info["sp"]["bro"]}、直义 {info["sp"]["tada"]}')
                    if hh == '20' and not kat:
                        print(f'  -- {style} 20 时：手动模式下这晚猫不在书斋，跳过猫的检查'); continue
                    check(kat and not (kat & (bro | tada)) and not inlamp(kat),
                          f'{style} {hh} 时：猫（{cat}）画出来了，不压两人（{len(kat & (bro | tada))}）、不碰灯台（{len(inlamp(kat))}）')
                    check(not errs, f'{style} {hh} 时 {cat}：无页面报错 {errs[:2]}')
            for at, tag, awake in (('2026-12-18T21:40:00+09:00', 'nemonogatari', True), ('2026-12-19T01:00:00+09:00', 'jukusui', False)):
                info, beds, kat, errs, entered = await bedroom(b, dango, at, tag)
                print(f'{style} 寝所 {tag}：{info["cast"]}，衾 {[(x["who"], x["t"], x["open"]) for x in info["beds"]]}，猫 {info["cat"]}')
                check(entered and info['scene'] == 'bedroom' and sorted(x['who'] for x in info['beds']) == ['bro', 'tada'],
                      f'{style} {tag}：两人都在寝所，各自画成衾')
                if not dango:
                    check(all(x['open'] == awake for x in info['beds']), f'{style} {tag}：{"醒着，引目点睛" if awake else "睡着，闭眼"}')
                elif awake: faces = {x['who']: x['face'] for x in info['beds']}
                else:   # 团子把衾上的脸换成 D.head(…, 闭眼=!醒着)，没有 data-open；醒着和睡着时脸必须不同
                    check(all(faces.get(x['who']) not in (None, x['face']) for x in info['beds']), f'{style}：寝物語时睁眼，熟睡时闭眼（两种脸不同）')
                xs = {x['who']: float(re.match(r'translate\(([\d.]+) ', x['t']).group(1)) for x in info['beds']}
                if len(PILLOWS) == 2 and len(xs) == 2:
                    check(abs(xs['tada'] - PILLOWS[0]) <= 4 and abs(xs['bro'] - PILLOWS[1]) <= 4,
                          f'{style} {tag}：头落在画里的括り枕上（直义 {xs["tada"]} / 枕 {PILLOWS[0]}，尊氏 {xs["bro"]} / 枕 {PILLOWS[1]}）')
                check(beds['bro'] and beds['tada'] and not (beds['bro'] & beds['tada']), f'{style} {tag}：两床衾互不重叠')
                if info['cat']:
                    check(kat and not (kat & (beds['bro'] | beds['tada'])), f'{style} {tag}：蜷着的猫不压在衾上（{len(kat & (beds["bro"] | beds["tada"]))}）')
                check(not errs, f'{style} {tag}：无页面报错 {errs[:2]}')
            # 负对照
            info, bro, tada, kat, errs, entered = await study(b, dango, '2026-12-18T10:00:00+09:00', 'sleep', {'tada': [560, 353, .77]}, '-nudge')
            check(len(inlamp(tada)) > 0, f'{style} 负对照：直义锚点移到 x 560 时报出碰灯台（{len(inlamp(tada))} 点）')
            info, bro, tada, kat, errs, entered = await study(b, dango, '2026-12-18T10:00:00+09:00', 'sleep', {'tada': [530, 395, .77]}, '-nudge2')
            check(len(kat & tada) > 0, f'{style} 负对照：直义锚点移到猫的位置时报出与猫重叠（{len(kat & tada)} 点）')
            info, bro, tada, kat, errs, entered = await study(b, dango, '2026-12-18T10:00:00+09:00', 'sleep', {'bro': [330, 350, .74]}, '-nudge3')
            check(len(bro & tada) > 0, f'{style} 负对照：尊氏锚点移到 x 330 时报出两人重叠（{len(bro & tada)} 点）')
        await b.close()
    print('shitsunai-seki：' + ('全部通过' if not fails else f'{fails} 项失败'))
    sys.exit(1 if fails else 0)

asyncio.run(main())

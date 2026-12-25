# 运行：python3 tests/matsu-michi.py [输出目录]   （需要 playwright 和 chromium）
# 松径の往来・实机字幕（Claude，2026-12-25，验收 GPT #344）：
#   在正式页里按真实作息往后走（Math.random 固定种子，只在测试页里），找到一个两人都真的在松径 pine-watch、
#   白天、晴或阴的时刻（不摆放人物）。在这个真实时刻：
#   1. 山居图上两人都画在松径（落脚点在松径附近、可见）；
#   2. 「同じ道でも」的 near / far 两个分支都 fits；
#   3. 像玩家那样点山居图上的尊氏（真实 poke），只在这次点击里把话题池临时换成其中一个分支，
#      之后每一句台词都出现在 #sanjoLiveSubtitle（或原对话框）里，在视口内、没被挡住；
#   4. 讲完一个分支后，另一个分支因 cooldownWith 不再 fits；
#   5. 下雨时（同一时刻把天气换成雨，只在页面变量里）两个分支都不 fits；
#   6. 手机（iPhone 12）和桌面两种视口都测，全程无页面报错。
# 只读：每次全新的浏览器上下文，阻止 Service Worker，不保留存档。给了输出目录就存下字幕截图（看图检查用）。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
SEEDED = '''(seed => { let a = seed >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })'''
DAYS = ['2026-10-10', '2026-10-11', '2026-10-13', '2026-10-14', '2026-10-16']
IDS = ['gpt-pines-path-view-near', 'gpt-pines-path-view-far']
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

NOW = '''(()=>{const a=s.livingHistory?.actors||{},g=garden(),A=a['尊氏'],B=a['直义'];
  return {ok:!!(A&&B&&[A,B].every(x=>x.id==='pine-watch'&&x.scene==='pines'&&x.status==='active')&&
    ['morning','noon','afternoon'].includes(g.period)&&['clear','cloudy'].includes(g.weather.kind)&&
    !s.story&&!Object.keys(s.away||{}).length&&SanjoChat.ctx().scene==='pines'),
    when:new Date(Date.now()+9*3600e3).toISOString().slice(0,16)+' JST',period:g.period,weather:g.weather.kind}})()'''
# 两人在山居图上的位置（地图坐标）和是否可见
DRAWN = '''(()=>{const at=SanjoMountainModel.sites.pines.at,o={};
  for(const id of ['bro','tada']){const n=document.querySelector('[data-resident="'+id+'"]');
    const p=SanjoMountainModel.cast(s,garden()).find(x=>x.id===id);const r=n?.getBoundingClientRect();
    o[id]={zone:p?.zone,dist:p?Math.hypot(p.foot[0]-at[0],p.foot[1]-at[1]):1e9,
      visible:!!(n&&r.width>3&&r.height>3&&getComputedStyle(n).display!=='none'&&+getComputedStyle(n).opacity>.3)}}
  return o})()'''
FITS = '''ids=>ids.map(id=>SanjoChat.fits(SanjoChatTopics.find(t=>t.id===id),SanjoChat.ctx()))'''
RAIN = '''ids=>{const g0=window.garden;window.garden=()=>{const g=g0();return {...g,weather:{...g.weather,kind:'rain'}}};
  try{return ids.map(id=>SanjoChat.fits(SanjoChatTopics.find(t=>t.id===id),SanjoChat.ctx()))}finally{window.garden=g0}}'''
# 真实点击山居图上的尊氏；只在这一次 poke 里把话题池换成指定分支
TAP = '''id=>{const all=window.SanjoChatTopics,t=all.find(x=>x.id===id);window.SanjoChatTopics=[t];
  try{const c=[...document.querySelectorAll('.mountain-target')].find(x=>/尊氏/.test(x.getAttribute('aria-label')||''));
    c.dispatchEvent(new MouseEvent('click',{bubbles:true}));}finally{window.SanjoChatTopics=all}
  return document.getElementById('dialog').nextElementSibling.textContent}'''
# 当前台词是否真的看得到（与 chat-subtitle.py 相同的判断）
SEEN = '''()=>{const b=document.getElementById('dialog').nextElementSibling,el=document.getElementById('sanjoLiveSubtitle');
  const inView=(n)=>{const r=n.getBoundingClientRect(),cs=getComputedStyle(n);
    return r.width>10&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=-1&&r.right<=innerWidth+1&&cs.display!=='none'&&cs.visibility!=='hidden'&&+cs.opacity>=.5};
  const covered=(n)=>{const r=n.getBoundingClientRect(),z=+getComputedStyle(n).zIndex||0,cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2;
    for(const o of document.querySelectorAll('body *')){if(o===n||n.contains(o))continue;const st=getComputedStyle(o);
      if(st.position!=='fixed'||st.display==='none'||st.visibility==='hidden'||(+st.zIndex||0)<=z)continue;
      const q=o.getBoundingClientRect();if(q.left<cx&&cx<q.right&&q.top<cy&&cy<q.bottom)return o.id||o.className}return ''};
  if(el&&!el.hidden&&el.textContent.trim())return {text:el.textContent,where:'subtitle',ok:inView(el)&&!covered(el),cover:covered(el)};
  return {text:b.textContent,where:'box',ok:!!b.textContent.trim()&&inView(b),cover:''}}'''

async def find_slot(p, device, branch):
    # 从清晨开始按真实作息走，每次 15 分钟（一个 SLOT）
    for day in DAYS:
        b = await p.chromium.launch()
        ctx = await b.new_context(**device, service_workers='block')
        await ctx.add_init_script(f'{SEEDED}({sum(map(ord, day)) * 7919})')
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.clock.install(time=f'{day}T06:00:00+09:00')
        await pg.goto(URL); await pg.clock.run_for(3000)
        for _ in range(44):
            now = await pg.evaluate(NOW)
            if now['ok']: return b, pg, errs, now
            await pg.clock.fast_forward(900000); await pg.clock.run_for(6000)
        await b.close()
    return None, None, None, None

async def case(p, device, label, branch):
    b, pg, errs, now = await find_slot(p, device, branch)
    check(now is not None, f'{label}：找到两人都在松径看鸟的真实时刻（{now and now["when"]} {now and now["period"]} {now and now["weather"]}）')
    if not now: return
    # 正在说别的话就等它说完（最多 2 分钟），再像玩家那样点人
    for _ in range(24):
        if not await pg.evaluate("document.getElementById('dialog').nextElementSibling.textContent.trim()"): break
        await pg.clock.run_for(5000)
    drawn = await pg.evaluate(DRAWN)
    for id, name in [('bro', '尊氏'), ('tada', '直义')]:
        d = drawn[id]
        check(d['zone'] == 'pines' and d['dist'] < 60 and d['visible'], f'{label}：山居图上{name}画在松径（zone {d["zone"]}，离松径 {d["dist"]:.0f}，可见 {d["visible"]}）')
    fits = await pg.evaluate(FITS, IDS)
    check(fits == [True, True], f'{label}：near / far 两个分支此刻都 fits {fits}')
    rain = await pg.evaluate(RAIN, IDS)
    check(rain == [False, False], f'{label}：同一时刻换成雨天，两个分支都不 fits {rain}')
    topic = await pg.evaluate("id=>SanjoChatTopics.find(t=>t.id===id)", branch)
    first = await pg.evaluate(TAP, branch)
    check(topic['beats'][0]['ja'] in first, f'{label}：点山居图上的尊氏，开口就是「{topic["beats"][0]["ja"][:14]}…」')
    shot = 0
    for i, beat in enumerate(topic['beats']):
        seen = None
        for _ in range(16):
            v = await pg.evaluate(SEEN)
            if beat['ja'] in v['text']: seen = v; break
            await pg.clock.run_for(500)
        check(seen is not None and seen['ok'], f'{label}：第 {i + 1} 句「{beat["ja"][:16]}…」看得到（{seen and seen["where"]}{" 被挡:" + seen["cover"] if seen and seen["cover"] else ""}）')
        if OUT and seen and not shot:
            os.makedirs(OUT, exist_ok=True); shot = 1
            await pg.screenshot(path=os.path.join(OUT, f'matsu-michi-{label}-{branch[-4:]}.png'))
        await pg.clock.run_for(4000)
    for _ in range(20):
        if not await pg.evaluate("document.getElementById('dialog').nextElementSibling.textContent.trim()"): break
        await pg.clock.run_for(1000)
    other = [x for x in IDS if x != branch][0]
    after = await pg.evaluate(FITS, [branch, other])
    check(after == [False, False], f'{label}：讲完后，本分支和另一分支都在冷却中 {after}')
    check(not errs, f'{label}：无页面报错 {errs[:2]}')
    await b.close()

async def main():
    async with async_playwright() as p:
        desk = {'viewport': {'width': 900, 'height': 1000}}
        for device, label in [(p.devices['iPhone 12'], 'iPhone'), (desk, '桌面')]:
            for branch in IDS:
                await case(p, device, label, branch)
    print('matsu-michi: 全部通过' if not fails else f'matsu-michi: {fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())
srv.shutdown()

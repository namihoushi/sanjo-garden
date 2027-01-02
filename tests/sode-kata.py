# 运行：python3 tests/sode-kata.py [截图目录]   （需要 playwright 和 chromium）
# 袖のあと（GPT #614）的实拍验收（Claude，2027-01-02）：廊下两人都在歇息（rest），第 0 分钟一人轻触对方的袖子，
# 空一分钟，第 2 分钟被触碰的人靠到对方肩上一分钟，第 3 分钟恢复日常；也可能不回应。
# 不替换 SanjoCompanionship.current，走真实的 companionship 判定；只在页面里把存档的 seed 换成事先算好的值，
# 让 2027-04-10 10:30 这个 15 分钟桶正好抽到「拉袖」（不写存档，每次全新浏览器上下文）：
#   sode-kata-9   尊氏拉袖 → 直义靠肩
#   sode-kata-72  直义拉袖 → 尊氏靠肩
#   sode-kata-104 尊氏拉袖 → 不回应
# 绘卷、团子两种画风各跑一遍，检查
#   1. 第 0 分钟：companionship 是 sleeve，by 是拉袖的人；没有人斜切身体；
#   2. 第 1 分钟：没有 company，两人都是坐姿，无变形；
#   3. 第 2 分钟：回应时是 lean，by = 被触碰的人；靠的人衣（robe）斜切（skewX）、头朝对方侧，另一人的衣不变形；
#      不回应时没有 company、无变形；
#   4. 第 3 分钟：没有 company，两人坐姿、无变形；
#   5. 两人的活动始终是 rest（不改作息）；全程无页面报错。
import asyncio, functools, http.server, os, re, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
START = '2027-04-10T10:29:40+09:00'
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

SEEDED = '''(()=>{let a=12345;Math.random=function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);
  t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};})()'''
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''
# after the 10:30 slot tick: both rest on the veranda for this slot and the next; seed fixed for this page only
SET = '''(seed)=>{const L=s.livingHistory,now=L.cursor;s.away={};s.story=null;s.storyCaption='';L.seed=seed;L.invitation=null;
  [['尊氏',0],['直义',0]].forEach(([w])=>L.actors[w]=Object.assign({},L.actors[w]||{},
    {id:'rest',name:'歇息',intent:'rest',scene:'veranda',status:'active',since:now,until:now+2}));
  L.garden.cat={action:'sleep',scene:'study',changed:now};
  L.recent=(L.recent||[]).filter(e=>e.id!=='winter-sun');paint();return now}'''
READ = '''()=>{const c=SanjoCompanionship.current(s,garden()),o={company:c?c.kind:null,by:c?.by||null,
    minute:garden().minutes%15,scene:SanjoChat.ctx().scene,dango:SanjoDango.on,
    acts:[s.livingHistory.actors['尊氏'].id,s.livingHistory.actors['直义'].id]};
  for(const id of ['bro','tada']){const a=document.getElementById(id),native=a.querySelector('.figure-ground').children[1].children[1].firstChild;
    const robe=native.querySelector(':scope > [data-layer="robe"]'),head=native.querySelector(':scope > [data-layer="head"]');
    o[id]={pose:a.dataset.action,robeT:robe?.getAttribute('transform')||'',headT:head?.getAttribute('transform')||''}}
  return o}'''

def rot(t):
    m = re.search(r'rotate\((-?[\d.]+)', t)
    return float(m.group(1)) if m else 0.0

async def run(b, dango, seed, first, answer):
    label = ('团子' if dango else '绘卷') + f' {seed}'
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.add_init_script(SEEDED)
    if dango: await pg.add_init_script("try{localStorage.setItem('sanjo-dango','1')}catch{}")
    await pg.clock.install(time=START)
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate(ENTER); await pg.clock.run_for(20000)   # → 10:30:03, past the slot tick
    await pg.evaluate(SET, seed)
    other = 'tada' if first == 'bro' else 'bro'
    steps = [(0, 10000), (1, 60000), (2, 60000), (3, 60000)]
    for minute, adv in steps:
        await pg.clock.run_for(adv); await pg.evaluate('paint()'); await pg.wait_for_timeout(900)
        st = await pg.evaluate(READ)
        print(f'  [{label}] 第 {minute} 分钟：', st)
        check(st['minute'] == minute and st['scene'] == 'veranda' and st['dango'] == dango, f'[{label}] 第 {minute} 分钟、在廊下')
        check(st['acts'] == ['rest', 'rest'], f'[{label}] 第 {minute} 分钟：两人的活动仍是 rest（{st["acts"]}）')
        skew = {k: 'skewX' in st[k]['robeT'] for k in ('bro', 'tada')}
        if minute == 0:
            check(st['company'] == 'sleeve' and st['by'] == first, f'[{label}] 第 0 分钟：{first} 拉袖（{st["company"]}，{st["by"]}）')
            check(not any(skew.values()), f'[{label}] 第 0 分钟：没有人斜切身体')
        elif minute == 2 and answer:
            check(st['company'] == 'lean' and st['by'] == other, f'[{label}] 第 2 分钟：{other} 靠肩回应（{st["company"]}，{st["by"]}）')
            check(skew[other] and not skew[first], f'[{label}] 第 2 分钟：靠的人衣斜切，另一人不变形（{skew}）')
            toward = -1 if other == 'bro' else 1
            check(rot(st[other]['headT']) == toward * 22 and st[other]['pose'] == 'sit' and st[first]['pose'] == 'sit',
                  f'[{label}] 第 2 分钟：靠的人头朝对方侧 22°，两人坐姿（{st[other]["headT"]}）')
            if OUT:
                os.makedirs(OUT, exist_ok=True)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'{"dango" if dango else "emaki"}-{seed}-lean.png'))
        else:
            check(st['company'] is None, f'[{label}] 第 {minute} 分钟：没有 company（{st["company"]}）')
            check(not any(skew.values()) and st['bro']['pose'] == 'sit' and st['tada']['pose'] == 'sit',
                  f'[{label}] 第 {minute} 分钟：两人坐姿、无变形（{st["bro"]["pose"]}，{st["tada"]["pose"]}，{skew}）')
        if OUT and minute == 0:
            os.makedirs(OUT, exist_ok=True)
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'{"dango" if dango else "emaki"}-{seed}-sleeve.png'))
    check(not errs, f'[{label}] 无页面报错 {errs[:2]}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            await run(b, dango, 'sode-kata-9', 'bro', True)
            await run(b, dango, 'sode-kata-72', 'tada', True)
            await run(b, dango, 'sode-kata-104', 'bro', False)
        await b.close()
    print('sode-kata：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

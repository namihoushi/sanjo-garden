# 运行：python3 tests/kata-no-ato.py [截图目录]   （需要 playwright 和 chromium）
# 肩のあと（GPT #617）与 袖のあとに猫の手（GPT #619）的实拍验收（Claude，2027-01-02）。
# 和 tests/sode-kata.py 同样的做法：不替换 SanjoCompanionship，走真实判定；只在页面里把存档的 seed 换成事先算好的值，
# 让 2027-04-10 10:30 这个 15 分钟桶抽到想看的情形（不写存档，每次全新浏览器上下文）。绘卷、团子两种画风各跑一遍。
# A. 肩のあと：普通靠肩（第 0–5 分钟）结束，第 6 分钟空着，第 7 分钟另一人回靠一分钟，第 8 分钟恢复。
#   kata-no-ato-116  尊氏先靠 → 第 7 分钟直义回靠
#   kata-no-ato-286  直义先靠 → 第 7 分钟尊氏回靠
#   检查：靠的人衣斜切（skewX）、头朝对方侧 22°，另一人不变形；空着的分钟没有靠肩、无变形（坐姿，或普通闲聊字幕的 talk/turn）；活动始终 rest。
# B. 袖のあとに猫の手：真实近坐的猫（near，坐在直义身旁），第 0 分钟拉袖，第 3 分钟猫伸爪（#cat 的 pose 是 paw）。
#   kata-no-ato-98   直义拉袖 → 第 2 分钟尊氏靠肩 → 第 3 分钟猫伸爪
#   kata-no-ato-144  尊氏拉袖 → 不回应 → 第 3 分钟猫伸爪
#   kata-no-ato-28   尊氏拉袖 → 这一桶猫不伸爪（负对照）
#   检查：只有第 3 分钟是 paw，第 2、4 分钟恢复 near；第 3 分钟两人坐姿、无变形；活动始终 rest；全程无页面报错。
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
SET = '''([seed,catNear])=>{const L=s.livingHistory,now=L.cursor;s.away={};s.story=null;s.storyCaption='';L.seed=seed;L.invitation=null;
  [['尊氏',0],['直义',0]].forEach(([w])=>L.actors[w]=Object.assign({},L.actors[w]||{},
    {id:'rest',name:'歇息',intent:'rest',scene:'veranda',status:'active',since:now,until:now+2}));
  L.garden.cat=catNear?{action:'near',scene:'veranda',changed:now}:{action:'sleep',scene:'study',changed:now};
  if(catNear)L.quiet=Object.assign({},L.quiet||{},{cat:{id:'tada',scene:'veranda',changed:now}});
  L.recent=(L.recent||[]).filter(e=>e.id!=='winter-sun');paint();return now}'''
READ = '''()=>{const c=SanjoCompanionship.current(s,garden()),o={company:c?c.kind:null,by:c?.by||null,
    minute:garden().minutes%15,scene:SanjoChat.ctx().scene,dango:SanjoDango.on,
    acts:[s.livingHistory.actors['尊氏'].id,s.livingHistory.actors['直义'].id],
    cat:document.getElementById('cat').dataset.action||'',catVisible:getComputedStyle(document.getElementById('cat')).opacity!=='0',
    say:(document.getElementById('dialog').nextElementSibling.textContent||'').trim().slice(0,50)};
  for(const id of ['bro','tada']){const a=document.getElementById(id),native=a.querySelector('.figure-ground').children[1].children[1].firstChild;
    const robe=native.querySelector(':scope > [data-layer="robe"]'),head=native.querySelector(':scope > [data-layer="head"]');
    o[id]={pose:a.dataset.action,robeT:robe?.getAttribute('transform')||'',headT:head?.getAttribute('transform')||''}}
  return o}'''

def rot(t):
    m = re.search(r'rotate\((-?[\d.]+)', t)
    return float(m.group(1)) if m else 0.0

def skews(st): return {k: 'skewX' in st[k]['robeT'] for k in ('bro', 'tada')}

async def page(b, dango, seed, cat_near):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.add_init_script(SEEDED)
    if dango: await pg.add_init_script("try{localStorage.setItem('sanjo-dango','1')}catch{}")
    await pg.clock.install(time=START)
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate(ENTER); await pg.clock.run_for(20000)   # → 10:30:03, past the slot tick
    await pg.evaluate(SET, [seed, cat_near])
    return ctx, pg, errs

async def at(pg, adv):
    await pg.clock.run_for(adv); await pg.evaluate('paint()'); await pg.wait_for_timeout(900)
    return await pg.evaluate(READ)

async def shot(pg, name):
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, name))

def sitting_plain(st, label):
    # 普通闲聊的字幕说话时，说话的人是 talk、另一人是 turn（stage-model 的既有规则），这不算靠肩或变形
    sk = skews(st); poses = {st['bro']['pose'], st['tada']['pose']}
    talking = poses == {'talk', 'turn'} and re.match(r'^(尊氏|直義|直义)\s*·', st['say'] or '')
    check(st['company'] in (None, 'nearby') and not any(sk.values()) and (poses == {'sit'} or talking),
          f'{label}：两人坐姿、无变形（{st["company"]}，{st["bro"]["pose"]}，{st["tada"]["pose"]}，{sk}）')

def leaning(st, who, label):
    other = 'tada' if who == 'bro' else 'bro'
    sk = skews(st); toward = -1 if who == 'bro' else 1
    check(st['company'] == 'lean' and st['by'] == who, f'{label}：{who} 靠肩（{st["company"]}，{st["by"]}）')
    check(sk[who] and not sk[other], f'{label}：靠的人衣斜切，另一人不变形（{sk}）')
    check(rot(st[who]['headT']) == toward * 22 and st['bro']['pose'] == 'sit' and st['tada']['pose'] == 'sit',
          f'{label}：靠的人头朝对方侧 22°，两人坐姿（{st[who]["headT"]}）')

def base(st, minute, dango, label):
    check(st['minute'] == minute and st['scene'] == 'veranda' and st['dango'] == dango, f'{label}：第 {minute} 分钟、在廊下')
    check(st['acts'] == ['rest', 'rest'], f'{label}：两人的活动仍是 rest（{st["acts"]}）')

async def shoulder_return(b, dango, seed, first):
    style = 'dango' if dango else 'emaki'; other = 'tada' if first == 'bro' else 'bro'
    ctx, pg, errs = await page(b, dango, seed, False)
    plan = [(0, 10000), (5, 300000), (6, 60000), (7, 60000), (8, 60000)]
    for minute, adv in plan:
        st = await at(pg, adv); label = f'[{"团子" if dango else "绘卷"} {seed}] 第 {minute} 分钟'
        print(f'  {label}：', st)
        base(st, minute, dango, label)
        if minute in (0, 5): leaning(st, first, label)
        elif minute == 7: leaning(st, other, label); await shot(pg, f'{style}-{seed}-return.png')
        else: sitting_plain(st, label)
    check(not errs, f'[{seed}] 无页面报错 {errs[:2]}')
    await ctx.close()

async def sleeve_paw(b, dango, seed, first, reply, paw):
    style = 'dango' if dango else 'emaki'; other = 'tada' if first == 'bro' else 'bro'
    ctx, pg, errs = await page(b, dango, seed, True)
    plan = [(0, 10000), (2, 120000), (3, 60000), (4, 60000)]
    for minute, adv in plan:
        st = await at(pg, adv); label = f'[{"团子" if dango else "绘卷"} {seed}] 第 {minute} 分钟'
        print(f'  {label}：', st)
        base(st, minute, dango, label)
        check(st['catVisible'], f'{label}：猫在画面里')
        if minute == 0:
            check(st['company'] == 'sleeve' and st['by'] == first, f'{label}：{first} 拉袖（{st["company"]}，{st["by"]}）')
        elif minute == 2:
            if reply: leaning(st, other, label)
            else: sitting_plain(st, label)
        elif minute == 3:
            sitting_plain(st, label)
            check(st['cat'] == ('paw' if paw else 'near'), f'{label}：猫{"伸爪" if paw else "不伸爪"}（{st["cat"]}）')
            await shot(pg, f'{style}-{seed}-paw.png')
        if minute != 3:
            check(st['cat'] == 'near', f'{label}：猫仍是 near（{st["cat"]}）')
    check(not errs, f'[{seed}] 无页面报错 {errs[:2]}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (False, True):
            await shoulder_return(b, dango, 'kata-no-ato-116', 'bro')
            await shoulder_return(b, dango, 'kata-no-ato-286', 'tada')
            await sleeve_paw(b, dango, 'kata-no-ato-98', 'tada', True, True)
            await sleeve_paw(b, dango, 'kata-no-ato-144', 'bro', False, True)
            await sleeve_paw(b, dango, 'kata-no-ato-28', 'bro', False, False)
        await b.close()
    print('kata-no-ato：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

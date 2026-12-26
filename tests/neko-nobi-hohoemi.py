# 运行：python3 tests/neko-nobi-hohoemi.py [输出目录]   （需要 playwright 和 chromium）
# 复核 #380 猫の伸びに一瞥 / #381 猫の伸びに微笑み（Claude，2026-12-26）：两人在廊下独立休息、猫真实伸腰时，
# 一人先看猫（catWatch），最后几秒放松视线、露出已有的 amused 笑脸，然后恢复。另一人始终不跟随。
# 这里只看显示：把 sharedCatAttention / stretchSmile 两个 cue 固定成某一阶段（概率与门槛由
# veranda-stretch-attention / veranda-stretch-smile 的 Node 测试负责），量两种画风的头部：
# 绘卷 = .sanjo-ink 眼睛 / 笑口 path 是否显示、颈部倾角；团子 = data-cat-watch、笑眼弧。无页面报错。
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

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''
MUTE = '''()=>{const d=document.getElementById('dialog');
  for(const n of [d,d.nextElementSibling])Object.defineProperty(n,'textContent',{get:()=>'',set:()=>{},configurable:true})}'''
# phase: glance = 一瞥（observers=[who]，无笑）；smile = 微笑（cue 尾段 + stretchSmile=who）；after = 两个 cue 都结束。
PUT = '''([who,phase])=>{const h=s.livingHistory,now=Math.floor(Date.now()/SanjoLife.SLOT);
  s.away={};s.story=null;s.storyCaption='';delete h.invitation;
  h.actors['尊氏']={id:'rest',scene:'veranda',status:'active',since:now,until:now+99,intent:'rest'};
  h.actors['直义']={id:'rest',scene:'veranda',status:'active',since:now,until:now+99,intent:'rest'};
  delete h.quiet?.cat;h.garden.cat={action:'stretch',scene:'veranda',changed:now};
  const C=SanjoCompanionship;
  C.current=()=>null;C.catPaw=()=>null;C.catObserver=()=>null;C.soloCatCue=()=>null;
  C.sharedCatAttention=()=>phase==='after'?null:{first:who,observers:[who]};
  C.stretchSmile=()=>phase==='smile'?who:null;
  SanjoPresentation.openScene('veranda',{follow:true});paint();}'''
LOOK = '''(dango)=>{const out={};
  for(const id of ['bro','tada']){const g=document.getElementById(id);if(!g){out[id]=null;continue}
    if(dango){const html=g.innerHTML;
      out[id]={watch:!!g.querySelector('[data-cat-watch]'),
        smileEyes:id==='bro'?html.includes('M399 161q14 15 30 0'):html.includes('M267 182q17 13 35 0')};}
    else{const ink=g.querySelector('.sanjo-ink'),sm=g.querySelector(id==='bro'?'path[d^="M451 267"]':'path[d^="M342 267"]');
      const neck=ink?.parentElement;
      out[id]={ink:!!ink&&getComputedStyle(ink).display!=='none',smile:!!sm&&getComputedStyle(sm).display!=='none',
        rot:(ink?.closest('[style*="rotate"]')?.style.rotate)||'',inkT:ink?.style.transform||''};}}
  return out}'''

async def run(b, dango, who):
    tag = ('团子' if dango else '绘卷') + '·' + ('尊氏' if who == 'bro' else '直义')
    other = 'tada' if who == 'bro' else 'bro'
    ctx = await b.new_context(viewport={'width': 950, 'height': 1040}, service_workers='block')
    if dango: await ctx.add_init_script("localStorage.setItem('sanjo-dango','1')")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time='2027-05-10T12:02:20+09:00')
    await pg.goto(URL); await pg.clock.run_for(2500)
    await pg.evaluate(ENTER); await pg.evaluate(MUTE)
    await pg.clock.run_for(40000)
    seen = {}
    for phase in ('glance', 'smile', 'after'):
        await pg.evaluate(PUT, [who, phase]); await pg.wait_for_timeout(900)
        seen[phase] = await pg.evaluate(LOOK, bool(dango))
        print(f'  {tag} {phase}:', seen[phase])
        if OUT:
            os.makedirs(OUT, exist_ok=True)
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'nobi-hohoemi-{"dango" if dango else "emaki"}-{who}-{phase}.png'))
    g, sm, af = seen['glance'], seen['smile'], seen['after']
    if dango:
        check(g[who]['watch'] and not g[who]['smileEyes'], f'{tag} 一瞥：看猫，不笑')
        check(not sm[who]['watch'] and sm[who]['smileEyes'], f'{tag} 微笑：视线放松，笑眼弧')
        check(not af[who]['watch'] and not af[who]['smileEyes'], f'{tag} 结束：恢复')
        check(not any(x[other]['watch'] or x[other]['smileEyes'] for x in seen.values()), f'{tag} 另一人不跟随')
    else:
        check(g[who]['ink'] and not g[who]['smile'], f'{tag} 一瞥：眼睛在，不笑')
        check(not sm[who]['ink'] and sm[who]['smile'], f'{tag} 微笑：笑口显示、眼墨收起')
        check(af[who]['ink'] and not af[who]['smile'], f'{tag} 结束：恢复')
        check(g[who]['inkT'] != af[who]['inkT'] or g[who]['rot'] != af[who]['rot'], f'{tag} 一瞥时视线确实偏向猫（{g[who]["inkT"]} / {af[who]["inkT"]}）')
        check(not any(x[other]['smile'] for x in seen.values()) and len({x[other]['inkT'] for x in seen.values()}) == 1, f'{tag} 另一人不跟随')
    check(not errs, f'{tag} 无页面报错 {errs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for dango in (0, 1):
            for who in ('bro', 'tada'): await run(b, dango, who)
        await b.close()
    print('neko-nobi-hohoemi：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)
asyncio.run(main())

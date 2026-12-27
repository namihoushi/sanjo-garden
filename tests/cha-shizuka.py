# 运行：python3 tests/cha-shizuka.py   （需要 playwright 和 chromium）
# 茶の静けさ（Claude，2026-12-27，复核 #398）：「今日は黙って飲む」那一支（gpt-tea-quiet-choice）在真实浏览器里播完以后，
# 同一次廊下茶事里两人真的不再说话。按真实时钟打开正式页（春季午后，冬季要围炉，廊下茶事不开），近看廊下，
# 把尊氏、直义的当前活动设成 tea/active/veranda，再只让这一支可选、点尊氏开话：
#   1. 三句都按顺序显示，最后一句是哥哥的「うむ。では、そうしよう。」；
#   2. 之后快进 10 分钟：没有任何兄弟台词，两人的活动没被这件事改动；
#   3. 这时点哥哥：反馈「两人想静静喝完这盏茶。」，不开话；
#   4. 直义换了一次茶事（since 变了，相当于下一段活动）：force 之后又能说话；
#   5. 对照：同样流程换成「talk」那一支（gpt-tea-talk-choice），播完后 force 立刻能接话。
# 全程无页面报错。随机数用固定种子；不保留存档（每次全新浏览器上下文）。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
START = '2027-04-10T14:00:00+09:00'
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

SEEDED = '''(()=>{let a=12345;Math.random=function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);
  t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};})()'''
WATCH = '''()=>{window.__lines=[];const b=document.getElementById('dialog').nextElementSibling;
  new MutationObserver(()=>{const t=b.textContent.trim();if(/^(尊氏|直義|直义) ·/.test(t)&&__lines.at(-1)!==t)__lines.push(t);})
  .observe(b,{childList:true,subtree:true,characterData:true});}'''
SET = '''()=>{const L=s.livingHistory;s.away={};
  ['尊氏','直义'].forEach((w,i)=>L.actors[w]=Object.assign({},L.actors[w]||{},{id:'tea',name:'饮茶',scene:'veranda',status:'active',since:Date.now()+i}));
  paint();return Object.values(L.actors).map(a=>a.id+'/'+a.scene+'/'+a.status);}'''
POKE_ONLY = '''(id)=>{s.chatSeen={};const all=SanjoChatTopics.splice(0);SanjoChatTopics.push(...all.filter(t=>t.id===id));
  let r;try{r=SanjoChat.poke('尊氏');}finally{SanjoChatTopics.splice(0,SanjoChatTopics.length,...all);}return r;}'''
STATE = '''()=>({scene:SanjoChat.ctx().scene,period:SanjoChat.ctx().g.period,weather:SanjoChat.ctx().g.weather?.kind,
  actors:Object.values(s.livingHistory.actors).map(a=>a.id+'/'+a.scene+'/'+a.status+'/'+a.since).join(' ')})'''

async def session(b, topic):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.add_init_script(SEEDED)
    await pg.clock.install(time=START)
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate("SanjoPresentation.openScene('veranda')"); await pg.clock.run_for(1500)
    await pg.evaluate(SET); await pg.clock.run_for(500)
    await pg.evaluate("()=>{const b=document.getElementById('dialog').nextElementSibling;b.textContent='';}")
    await pg.evaluate(WATCH)
    before = await pg.evaluate(STATE)
    print(f'  [{topic}] 开始：', before)
    ok = await pg.evaluate(POKE_ONLY, topic)
    for _ in range(12): await pg.clock.run_for(5000)
    spoken = await pg.evaluate('__lines.slice()')
    return pg, ctx, errs, ok, spoken, before

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        pg, ctx, errs, ok, spoken, before = await session(b, 'gpt-tea-quiet-choice')
        check(before['scene'] == 'veranda' and before['period'] in ('noon', 'afternoon'), f'近看廊下、白天（{before["scene"]}，{before["period"]}）')
        check(ok is not False, f'点哥哥开了「黙って飲む」（poke → {ok}）')
        check(len(spoken) == 3 and 'そうしよう' in spoken[-1] and spoken[-1].startswith('尊氏'), f'三句按顺序显示，最后是哥哥的同意（{len(spoken)} 句）')
        for l in spoken: print('       ', l)
        for _ in range(120): await pg.clock.run_for(5000)
        after = await pg.evaluate('__lines.slice()')
        now = await pg.evaluate(STATE)
        check(now['actors'] == before['actors'], f'10 分钟后两人仍在同一次茶事（{now["actors"]}）')
        check(after == spoken, f'这 10 分钟里没有新台词（多了 {len(after) - len(spoken)} 句）')
        fb = await pg.evaluate("()=>{const r=SanjoChat.poke('尊氏');return {r,text:document.getElementById('sanjoPokeFeedback')?.textContent||''};}")
        check(fb['r'] is False and '静静喝完' in fb['text'], f'点哥哥：不开话，反馈「两人想静静喝完这盏茶。」（{fb}）')
        await pg.evaluate("()=>{s.livingHistory.actors['直义'].since+=1;SanjoChat.force();}")
        await pg.clock.run_for(8000)
        resumed = await pg.evaluate('__lines.slice()')
        check(len(resumed) > len(spoken), f'换了一段茶事后又能说话（新增 {len(resumed) - len(spoken)} 句：{resumed[len(spoken):len(spoken)+1]}）')
        check(not errs, f'无页面报错 {errs[:2]}')
        await ctx.close()

        pg, ctx, errs, ok, spoken, before = await session(b, 'gpt-tea-talk-choice')
        check(len(spoken) == 4, f'对照：「話を聞きながら」四句显示完（{len(spoken)} 句）')
        await pg.evaluate('SanjoChat.force()'); await pg.clock.run_for(8000)
        more = await pg.evaluate('__lines.slice()')
        check(len(more) > len(spoken), f'对照：播完后 force 立刻能接话（新增 {len(more) - len(spoken)} 句）')
        check(not errs, f'对照无页面报错 {errs[:2]}')
        await ctx.close(); await b.close()
    print('cha-shizuka：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())

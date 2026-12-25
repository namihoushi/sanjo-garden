# Browser fixture for the real shrine and private letter form.
# 运行：python3 tests/quiet-hall.py [输出目录]
# Claude 2026-12-25：原来写死的两个时刻（slot 2000084 / 2009849）随作息调整失效（moment 变成 None）。
# 现在先在正式页里按真实作息从 2027-01-01 逐格往后走，找出直义静坐时真的发生「袖」（sleeve）
# 和「膝上猫」（lap）的时刻，再在全新页面里把时钟放到那个时刻，像玩家一样进入小佛堂验收。
# 不摆放人物，不改作息，只读，不保留存档。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="shrine"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='进入小佛堂');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
# 真实作息里，某一格刚好记下 sleeve / lap 的时刻（每种最多取 4 个候选）
FIND = '''([days])=>{const SL=900000,start=Date.parse('2027-01-01T00:00:00+09:00'),c={},found={sleeve:[],lap:[]};
  const first=Math.floor(start/SL)+1;
  for(let slot=first;slot<first+days*96;slot++){SanjoLife.advance(c,start,slot*SL+300000,Env.at);
    const r=c.livingHistory?.practice?.notes?.at(-1);
    if(r&&r.slot===slot&&found[r.id]&&found[r.id].length<4)found[r.id].push(slot);
    if(found.sleeve.length>=4&&found.lap.length>=4)break}
  return found}'''
from datetime import datetime, timezone

async def at_slot(browser, kind, slot):
    pg=await browser.new_page(viewport={'width':900,'height':1000},service_workers='block')
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    await pg.clock.install(time=datetime.fromtimestamp(slot*900+300,timezone.utc))
    await pg.goto(URL)
    await pg.evaluate("""()=>{manual=Date.now()+90000;s.away={};s.story=null;s.storyCaption='';
      const copy={};SanjoLife.advance(copy,Date.parse('2027-01-01T00:00:00+09:00'),Date.now(),Env.at)
      s.livingHistory=copy.livingHistory;paint()}""")
    entered=await pg.evaluate(ENTER)
    await pg.clock.run_for(2300)
    got=await pg.evaluate("()=>[SanjoLife.moment(s,simMs())?.id,document.querySelector('#hallPractice')?.textContent]")
    print(kind,slot,entered,errors,got)
    if entered!='shrine' or got[0]!=kind:
        await pg.close();return False
    if OUT:await pg.locator('main > svg').screenshot(path=OUT+'/'+kind+'.png')
    if kind=='sleeve':
        assert await pg.locator('[data-doorway]').count()
    else:
        assert await pg.locator('#cat').evaluate("n=>n.style.opacity==='1'")
    await pg.clock.run_for(11800)
    msg=await pg.locator('#hallPractice').text_content()
    print(msg)
    assert ('三次' if kind=='sleeve' else '尚未醒') in msg
    if OUT:await pg.locator('main > svg').screenshot(path=OUT+'/'+kind+'-answer.png')
    assert not errors,errors
    await pg.close()
    return True

async def main():
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        pg=await browser.new_page(service_workers='block')
        await pg.goto(URL)
        found=await pg.evaluate(FIND,[800])
        await pg.close()
        print('candidates',found)
        for kind in ['sleeve','lap']:
            assert found[kind],'no real '+kind+' moment in 800 days'
            ok=False
            for slot in found[kind]:
                if await at_slot(browser,kind,slot):ok=True;break
            assert ok,kind+': no candidate showed the moment in the shrine'
        await browser.close()
    print('quiet-hall: ok')
asyncio.run(main())

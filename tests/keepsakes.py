import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''

async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        pg=await b.new_page(viewport={'width':950,'height':1050},service_workers='block')
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        await pg.clock.install(time='2027-01-13T13:05:00+09:00')
        await pg.goto(URL)
        await pg.clock.run_for(2400)
        await pg.evaluate(ENTER)
        await pg.evaluate("""()=>{
          s.away={};s.story=null;s.storyCaption='';
          const h=s.livingHistory;
          h.actors={'尊氏':{id:'jizo',scene:'study',status:'active'},'直义':{id:'reading',scene:'study',status:'active'}};
          h.quiet={seats:{},visits:{},papers:{bro:{kind:'jizo',step:3},tada:{kind:'reading',step:2}},margin:'bro'};
          h.garden.cat={scene:'study',action:'near'};
          h.depth.items.stone={place:'study',date:garden().date,author:'尊氏',source:'stream'};
          SanjoPresentation.openScene('study');paint()
        }""")
        if OUT: os.makedirs(OUT,exist_ok=True)
        pg.set_default_timeout(10000)
        for phase,pos in [('floor','238 390'),('brush','443 356'),('paper','367 353')]:
            await pg.evaluate("""phase=>{
              const h=s.livingHistory;
              h.depth.items.stone.position=phase;
              h.keepsakes={slide:phase==='paper'?h.cursor:null};
              if(phase==='floor')h.keepsakes.paw=h.cursor;
              h.garden.cat.action=phase==='floor'?'pounce':'watch';
              paint()
            }""",phase)
            assert await pg.locator('#quietDeskFront [data-paperweight]').get_attribute('transform')=='translate('+pos+')'
            await pg.wait_for_timeout(1900)
            if OUT: await pg.locator('main > svg').screenshot(path=os.path.join(OUT,phase+'.png'))
        assert await pg.locator('#bro [data-company="pass-stone"]').count()==1
        await pg.evaluate("document.querySelector('.mountain-return button:last-child').click()")
        assert await pg.locator('#bro .dg-paw').count()==1
        if OUT: await pg.locator('main > svg').screenshot(path=os.path.join(OUT,'dango.png'))
        await pg.evaluate("""()=>{
          const t=Date.parse('2027-01-01T00:00+09:00'),state={};
          SanjoDaybook.enable(state,t,Env.at);
          // Allow both independent drawings to emerge from the actual schedule.
          SanjoLife.advance(state,t,t+90*864e5,Env.at);
          for(const d of document.querySelectorAll('details'))if(d.contains(document.querySelector('#daybook')))d.open=true;
          s.daybook=state.daybook;renderDaybook(s)
        }""")
        await pg.set_viewport_size({'width':390,'height':844})
        for title,n in [('余纸小像',2),('一字三记',3)]:
            folder=pg.locator('#daybook details').filter(has_text=title)
            await folder.locator('summary').click()
            assert await folder.locator('option').count()==n,(title,await folder.inner_text(),errors)
            await folder.locator('select').select_option(str(n-1))
            if n==2:assert await folder.locator('svg').is_visible()
            if OUT:await folder.screenshot(path=os.path.join(OUT,str(n)+'.png'))
            await folder.locator('button').click()
        assert not errors,errors
        await b.close()
        print('PASS stone positions, two styles, dated sketches and notes')
asyncio.run(main())

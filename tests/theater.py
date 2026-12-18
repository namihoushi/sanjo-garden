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
        browser=await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        pg=await browser.new_page(viewport={'width':950,'height':1040},service_workers='block')
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        await pg.clock.install(time='2027-09-17T15:45:00+09:00')
        await pg.goto(URL)
        await pg.clock.run_for(1600)
        assert not errors,errors
        await pg.evaluate("document.querySelector('.mountain-zoom button').click()")
        assert await pg.locator('[data-resident] .dango').count()==2
        await pg.evaluate(ENTER)
        await pg.evaluate("""()=>{
          s.away={};s.story=null;s.storyCaption='';
          const h=s.livingHistory;
          const actor=()=>({id:'rest',scene:'veranda',status:'active',since:h.cursor,until:h.cursor+2});
          h.actors={'尊氏':actor(),'直义':actor()};delete h.invitation;
          h.garden.cat={scene:'veranda',action:'sleep'};
          SanjoPresentation.openScene('veranda');paint()
        }""")
        await pg.clock.run_for(2800)
        assert await pg.locator('#dangoAside[data-act]').count()==1, errors[:2]
        if OUT: await pg.locator('main > svg').screenshot(path=OUT+'/live.png',timeout=5000)
        await pg.evaluate("s.livingHistory.actors['尊氏'].id='tea';paint()")
        assert not await pg.locator('#dangoAside > g').count()
        await pg.evaluate("""()=>{const h=s.livingHistory;h.actors['尊氏'].id='rest';h.actors['尊氏'].since++;h.banter={act:8,slot:h.cursor,date:garden().date};paint()}""")
        assert await pg.locator('#dangoAside[data-act]').count()==1
        assert await pg.locator('#dangoAside').get_attribute('data-act')=='8'
        await pg.clock.run_for(3200)
        if OUT: await pg.locator('main > svg').screenshot(path=OUT+'/return.png',timeout=5000)
        await pg.evaluate("SanjoPresentation.openScene('study');paint()")
        assert not await pg.locator('#dangoAside > g').count()
        m=await browser.new_page(viewport={'width':390,'height':844},service_workers='block')
        m.on('pageerror',lambda e:errors.append(str(e)))
        await m.goto(URL)
        await m.evaluate("()=>{for(const id of ['gardenCollection','dangoTheater'])document.getElementById(id).open=true}")
        fr=m.frame_locator('#dangoTheater iframe')
        for i in range(17):
            await fr.locator('nav button').nth(i).evaluate('(b)=>b.click()',timeout=5000)
            await fr.locator('#seek').evaluate("(e)=>{e.value=3;e.dispatchEvent(new Event('input'))}")
            assert await fr.locator('#line').inner_text()
            print(await fr.locator('#count').inner_text(),await fr.locator('#line').inner_text())
            if i==0:
                await fr.locator('#color').select_option(index=2)
                assert '#41685c' in await fr.locator('#big').inner_html()
                await fr.locator('#color').select_option(index=0)
            if i==8 and OUT: await fr.locator('main').screenshot(path=OUT+'/reply.png',timeout=5000)
        await m.evaluate("document.getElementById('gardenCollection').open=false")
        await m.locator('#dangoTheater iframe').wait_for(state='detached')
        assert not errors,errors[:3]
        await browser.close()
asyncio.run(main())
